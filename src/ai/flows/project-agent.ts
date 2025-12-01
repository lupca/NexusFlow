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
import { adminFirestore } from '@/firebase/admin';
import { defineFirestoreRetriever } from '@genkit-ai/firebase';
import { Document } from 'genkit/document';
import * as admin from 'firebase-admin';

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
  output: z.string().describe("The result of the agent's action."),
  taskId: z.string().optional().describe('The ID of any task that was created or modified.'),
});
export type ProjectAgentOutput = z.infer<typeof ProjectAgentOutputSchema>;

// //////////////////////////////////////////////////////////////////
// RAG Retriever Setup
// //////////////////////////////////////////////////////////////////

// This retriever will fetch task descriptions from Firestore to provide context to the LLM.
// It is configured to match the Vector Search with Firestore extension settings.
const tasksRetriever = defineFirestoreRetriever({
  name: 'tasksRetriever',
  collection: `workspaces/{workspaceId}/projects/{projectId}/tasks`,
  contentField: 'description',
  vectorField: 'vectorEmbedding', // Matches the field name in the Task type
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
    const { projectId, workspaceId } = context.auth; // Passed from the flow

    if (!projectId || !workspaceId) {
      throw new Error('Project ID and Workspace ID are required.');
    }

    const tasksRef = adminFirestore.collection(
      `workspaces/${workspaceId}/projects/${projectId}/tasks`
    );
    const docRef = await tasksRef.add({
      ...input,
      projectId,
      workspaceId, // Ensure workspaceId is stored for rule consistency
      status: 'Todo',
      startDate: new Date().toISOString(),
      dependencies: [],
      assigneeId: null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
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
    const { projectId, workspaceId } = context.auth;
    
    if (!projectId || !workspaceId) {
      throw new Error('Project ID and Workspace ID are required.');
    }

    let query: admin.firestore.Query<admin.firestore.DocumentData> = adminFirestore.collection(`workspaces/${workspaceId}/projects/${projectId}/tasks`);

    if (input.status) {
      query = query.where('status', '==', input.status);
    }
    if (input.priority) {
        query = query.where('priority', '==', input.priority);
    }
    
    // Note: Querying by assignee name requires a separate lookup or denormalization.
    // This is a simplified example.
    if (input.assignee) {
        console.log(`Querying for assignee: ${input.assignee} (not implemented)`);
    }

    const snapshot = await query.get();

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
        description: "Update a task's details like assignee, status, or priority.",
        inputSchema: UpdateResourceSchema,
        outputSchema: z.string(),
    },
    async (input, context) => {
        const { projectId, workspaceId } = context.auth;
        
        if (!projectId || !workspaceId) {
          throw new Error('Project ID and Workspace ID are required.');
        }

        const taskRef = adminFirestore.doc(`workspaces/${workspaceId}/projects/${projectId}/tasks/${input.taskId}`);
        await taskRef.update({
          ...input.updates,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return `Successfully updated task ${input.taskId}.`;
    }
);


// //////////////////////////////////////////////////////////////////
// Main Agent Flow
// //////////////////////////////////////////////////////////////////

export const projectAgentFlow = ai.defineFlow(
  {
    name: 'projectAgentFlow',
    inputSchema: ProjectAgentInputSchema,
    outputSchema: ProjectAgentOutputSchema,
  },
  async (input) => {
    // 1. Retrieve relevant documents for RAG
    const contextDocs = await ai.retrieve({
      retriever: tasksRetriever,
      query: input.userInput,
      options: {
        k: 3,
        // Pass parameters for path variables
        __pathParams: {
          workspaceId: input.workspaceId,
          projectId: input.projectId
        }
      },
    });

    // 2. Format documents to be included in the system prompt.
    // This avoids the conflict of passing both `documents` and `tools`.
    const contextString = contextDocs
      .map(doc => `- ${doc.text()}`)
      .join('\n');

    // 3. Execute the prompt with tools and context in the prompt.
    const llmResponse = await ai.generate(
      {
        prompt: input.userInput,
        model: ai.model('gemini-1.5-flash'),
        tools: [createTaskTool, queryTasksTool, updateResourceTool],
        config: {
           system: `You are an AI project management assistant for a platform called NexusFlow.
Your role is to help users manage their projects by creating, querying, and updating tasks.
Use the provided tools to fulfill the user's request.
If the user asks a general question, use the context from the retrieved documents to answer.
When creating a task, confirm the action by stating the task title and its new ID.
Today's date is ${new Date().toISOString().split('T')[0]}.

Here is some relevant context from existing tasks:
${contextString}
`
        }
      },
      {
        // Pass project and workspace IDs to the tool execution context.
        auth: { projectId: input.projectId, workspaceId: input.workspaceId },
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
);
