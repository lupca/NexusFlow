'use server';

/**
 * @fileOverview Project Agent - Manual RAG & Tool-Using Implementation
 * Fixes: TypeError in defineFirestoreRetriever and adds tool-calling logic.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { adminFirestore } from '@/firebase/admin';
import * as admin from 'firebase-admin';

// 1. SCHEMAS AND TYPES (Internal to this file)
const ProjectAgentInputSchema = z.object({
  userInput: z.string().describe('User command or question'),
  projectId: z.string().describe('Project ID'),
  workspaceId: z.string().describe('Workspace ID'),
});
export type ProjectAgentInput = z.infer<typeof ProjectAgentInputSchema>;

const ProjectAgentOutputSchema = z.object({
  output: z.string().describe("The result of the agent's action."),
  taskId: z.string().optional().describe('The ID of any task that was created or modified.'),
  projectId: z.string().optional().describe('The ID of any project that was created.'),
});
export type ProjectAgentOutput = z.infer<typeof ProjectAgentOutputSchema>;

// 2. PUBLIC WRAPPER FUNCTION
export async function projectAgent(input: ProjectAgentInput): Promise<ProjectAgentOutput> {
  return await projectAgentFlow(input);
}


// 3. TOOLS (Agent's capabilities)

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
    const { projectId, workspaceId } = context.auth; 

    if (!projectId || !workspaceId) {
      throw new Error('Project ID and Workspace ID are required to create a task.');
    }

    const tasksRef = adminFirestore.collection(
      `workspaces/${workspaceId}/projects/${projectId}/tasks`
    );
    const docRef = await tasksRef.add({
      ...input,
      projectId,
      workspaceId,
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


const CreateProjectSchema = z.object({
  name: z.string().describe("The name of the new project."),
  budget: z.number().default(0).describe("The budget for the project."),
  description: z.string().optional().describe("A brief description of the project."),
});

const createProjectTool = ai.defineTool(
  {
    name: 'createProject',
    description: 'Create a new project within the current workspace.',
    inputSchema: CreateProjectSchema,
    outputSchema: z.object({
      projectId: z.string(),
      result: z.string(),
    }),
  },
  async (input, context) => {
    const { workspaceId } = context.auth;
    if (!workspaceId) {
      throw new Error('Workspace ID is required to create a project.');
    }

    const projectsRef = adminFirestore.collection(`workspaces/${workspaceId}/projects`);
    const docRef = await projectsRef.add({
      ...input,
      workspaceId: workspaceId,
      tokenUsage: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return {
      projectId: docRef.id,
      result: `Successfully created new project "${input.name}" with ID ${docRef.id}.`,
    };
  }
);


// 4. MAIN FLOW (Manual RAG + Tool-Calling)
const projectAgentFlow = ai.defineFlow(
  {
    name: 'projectAgentFlow',
    inputSchema: ProjectAgentInputSchema,
    outputSchema: ProjectAgentOutputSchema,
  },
  async ({ userInput, projectId, workspaceId }) => {
    try {
      // --- STEP 1: RETRIEVAL (Manual implementation) ---
      const queryEmbedding = await ai.embed({
        embedder: 'googleai/text-embedding-004',
        content: userInput,
      });

      const tasksRef = adminFirestore.collection(
        `workspaces/${workspaceId}/projects/${projectId}/tasks`
      );
      
      const vectorQuery = tasksRef.findNearest('vectorEmbedding', queryEmbedding, {
        limit: 5,
        distanceMeasure: 'COSINE',
      });

      const snapshot = await vectorQuery.get();
      
      const relevantTasksContext = snapshot.docs.map(doc => {
        const d = doc.data();
        return `- Task ID: ${doc.id}\n  Title: ${d.title}\n  Status: ${d.status}\n  Description: ${d.description || 'N/A'}`;
      }).join('\n\n');

      // --- STEP 2: GENERATION (Call Gemini with tools and context) ---
      const llmResponse = await ai.generate(
        {
          prompt: userInput,
          model: ai.model('gemini-1.5-flash'),
          tools: [createTaskTool, createProjectTool],
          config: {
            system: `You are a project management assistant for NexusFlow.
          
          Here is some relevant task information related to the user's question (found via Vector Search):
          -------------------
          ${relevantTasksContext || "No relevant tasks found."}
          -------------------

          User's question: "${userInput}"

          Your capabilities:
          1. Answer questions based on the provided task information.
          2. Create new tasks using the 'createTask' tool.
          3. Create new projects using the 'createProject' tool.
          4. Keep your responses professional and concise.
          Today's date is ${new Date().toISOString().split('T')[0]}.
        `,
          }
        },
        {
          auth: { projectId, workspaceId }, // Pass context to tools
        }
      );
      
      // --- STEP 3: ACTION (Execute tool call if requested) ---
      const toolRequest = llmResponse.toolRequest();
      if (toolRequest) {
        const toolResponse = await toolRequest.run(); // This executes the correct tool
        
        // Extract IDs from tool output if they exist
        const taskId = toolResponse.taskId;
        const newProjectId = toolResponse.projectId;
        
        return {
          output: toolResponse.result || JSON.stringify(toolResponse),
          taskId,
          projectId: newProjectId,
        };
      }
      
      // If no tool was called, return the text response
      return { output: llmResponse.text() };

    } catch (e: any) {
      console.error("Project Agent Error:", e);
      return { output: `The system is busy. Error details: ${e.message}` };
    }
  }
);
