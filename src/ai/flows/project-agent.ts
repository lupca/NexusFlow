'use server';
/**
 * @fileOverview A comprehensive AI agent for project management tasks.
 *
 * - projectAgentFlow - The main flow that routes user input to the appropriate tool.
 * - ProjectAgentInput - The input type for the projectAgentFlow function.
 * - ProjectAgentOutput - The return type for the projectAgentFlow function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  addDoc,
  collection,
  getDocs,
  query,
  updateDoc,
  where,
  doc,
} from 'firebase/firestore';
import { getFirebase } from '@/firebase/server-init';
import { defineFirestoreRetriever } from '@genkit-ai/firebase';
import {
  devLocalVectorStore,
  gemini15Flash,
  gemini15Pro,
} from '@genkit-ai/google-genai';
import { retrieve } from 'genkit';
import { Document } from 'genkit/document';

// //////////////////////////////////////////////////////////////////
// Input and Output Schemas
// //////////////////////////////////////////////////////////////////

export const ProjectAgentInputSchema = z.object({
  userInput: z
    .string()
    .describe('The natural language input from the user.'),
  projectId: z.string().describe('The ID of the current project.'),
  workspaceId: z.string().describe('The ID of the current workspace.'),
});
export type ProjectAgentInput = z.infer<typeof ProjectAgentInputSchema>;

export const ProjectAgentOutputSchema = z.object({
  output: z.string().describe('The result of the agent\'s action.'),
  taskId: z.string().optional().describe('The ID of any task that was created or modified.'),
});
export type ProjectAgentOutput = z.infer<typeof ProjectAgentOutputSchema>;

// //////////////////////////////////////////////////////////////////
// RAG Retriever Setup
// //////////////////////////////////////////////////////////////////

// This retriever will fetch task descriptions from Firestore to provide context to the LLM.
// NOTE: This requires the Firestore Vector Search extension to be configured.
const tasksRetriever = defineFirestoreRetriever({
  name: 'tasksRetriever',
  collection: 'workspaces/{workspaceId}/projects/{projectId}/tasks',
  contentField: 'description',
  vectorField: 'vectorEmbedding',
});

// //////////////////////////////////////////////////////////////////
// Tool Definitions
// //////////////////////////////////////////////////////////////////

const CreateTaskSchema = z.object({
  title: z.string().describe('The title of the task.'),
  dueDate: z.string().describe('The due date in YYYY-MM-DD format.'),
  priority: z.enum(['Low', 'Medium', 'High']).describe('The task priority.'),
  description: z.string().optional().describe('A detailed description of the task.'),
});

const createTaskTool = ai.defineTool(
  {
    name: 'createTask',
    description: 'Create a new task in the project.',
    inputSchema: CreateTaskSchema,
    outputSchema: z.object({
      taskId: z.string(),
      result: z.string(),
    }),
  },
  async (input, context) => {
    const { firestore } = getFirebase();
    const { projectId, workspaceId } = context.auth; // Passed from the flow

    const tasksRef = collection(
      firestore,
      `workspaces/${workspaceId}/projects/${projectId}/tasks`
    );
    const docRef = await addDoc(tasksRef, {
      ...input,
      projectId,
      status: 'Todo',
      startDate: new Date().toISOString(),
      dependencies: [],
      assigneeId: null,
    });

    return {
      taskId: docRef.id,
      result: `Successfully created task "${input.title}" with ID ${docRef.id}.`,
    };
  }
);

const QueryTasksSchema = z.object({
  status: z.enum(['Backlog', 'Todo', 'In Progress', 'Done']).optional().describe('Filter tasks by status.'),
  assignee: z.string().optional().describe('Filter tasks by the name of the assignee.'),
  priority: z.enum(['Low', 'Medium', 'High']).optional().describe('Filter tasks by priority.'),
});

const queryTasksTool = ai.defineTool(
  {
    name: 'queryTasks',
    description: 'Query for existing tasks based on status, assignee, or priority.',
    inputSchema: QueryTasksSchema,
    outputSchema: z.string(),
  },
  async (input, context) => {
    const { firestore } = getFirebase();
    const { projectId, workspaceId } = context.auth;

    const constraints = [];
    if (input.status) {
      constraints.push(where('status', '==', input.status));
    }
    if (input.priority) {
        constraints.push(where('priority', '==', input.priority));
    }
    
    // Note: Querying by assignee name requires a separate lookup or denormalization.
    // This is a simplified example.
    if (input.assignee) {
        console.log(`Querying for assignee: ${input.assignee} (not implemented)`);
    }

    const tasksRef = collection(firestore, `workspaces/${workspaceId}/projects/${projectId}/tasks`);
    const q = query(tasksRef, ...constraints);
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return 'No tasks found matching the criteria.';
    }

    const tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return `Found ${tasks.length} tasks: ${JSON.stringify(tasks, null, 2)}`;
  }
);


const UpdateResourceSchema = z.object({
    taskId: z.string().describe("The ID of the task to update."),
    updates: z.object({
        assigneeId: z.string().optional().describe("The new assignee's user ID."),
        status: z.string().optional().describe("The new status."),
        priority: z.string().optional().describe("The new priority."),
    }).describe("The fields to update.")
});

const updateResourceTool = ai.defineTool(
    {
        name: 'updateResource',
        description: 'Update a task\'s details like assignee, status, or priority.',
        inputSchema: UpdateResourceSchema,
        outputSchema: z.string(),
    },
    async (input, context) => {
        const { firestore } = getFirebase();
        const { projectId, workspaceId } = context.auth;

        const taskRef = doc(firestore, `workspaces/${workspaceId}/projects/${projectId}/tasks`, input.taskId);
        await updateDoc(taskRef, input.updates);

        return `Successfully updated task ${input.taskId}.`;
    }
);


// //////////////////////////////////////////////////////////////////
// Main Agent Flow
// //////////////////////////////////////////////////////////////////

export async function projectAgentFlow(input: ProjectAgentInput): Promise<ProjectAgentOutput> {
  // 1. Retrieve relevant documents for RAG
  const contextDocs = await retrieve({
    retriever: tasksRetriever,
    query: input.userInput,
    options: {
      k: 3,
      where: {
        projectId: { '==': input.projectId },
        workspaceId: { '==': input.workspaceId },
      },
    },
  });

  // 2. Define the main prompt with tools and context.
  // We use gemini-1.5-flash for fast routing to the correct tool.
  const agentPrompt = ai.definePrompt({
    name: 'projectAgentPrompt',
    models: [gemini15Flash],
    tools: [createTaskTool, queryTasksTool, updateResourceTool],
    system: `You are an AI project management assistant.
      Your role is to help users manage their projects by creating, querying, and updating tasks.
      Use the provided tools to fulfill the user's request.
      If the user asks a general question, use the context from the retrieved documents to answer.
      Today's date is ${new Date().toISOString().split('T')[0]}.`,
    input: {
      schema: z.object({
        userInput: z.string(),
      }),
    },
  });

  // 3. Execute the prompt.
  const llmResponse = await agentPrompt(
    { userInput: input.userInput },
    {
      // Pass project and workspace IDs to the tool execution context.
      auth: { projectId: input.projectId, workspaceId: input.workspaceId },
      documents: contextDocs,
    }
  );

  const toolResponse = llmResponse.toolRequest?.tool.output;
  
  // 4. Handle response - check if a tool was called.
  if (toolResponse) {
    if (toolResponse.taskId) { // Handle createTask output
      return { output: toolResponse.result, taskId: toolResponse.taskId };
    }
    return { output: toolResponse }; // Handle other tool outputs
  }
  
  // 5. If no tool was called, return the direct text response.
  return { output: llmResponse.text };
}
