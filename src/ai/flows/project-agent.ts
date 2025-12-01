'use server';

/**
 * @fileOverview Project Agent - Manual RAG Implementation
 * Fixes: TypeError in defineFirestoreRetriever
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { adminFirestore } from '@/firebase/admin';
import * as admin from 'firebase-admin';

// 1. SCHEMAS (Internal to this file, not exported)
const ProjectAgentInputSchema = z.object({
  userInput: z.string().describe('User command or question'),
  projectId: z.string().describe('Project ID'),
  workspaceId: z.string().describe('Workspace ID'),
});
export type ProjectAgentInput = z.infer<typeof ProjectAgentInputSchema>;

const ProjectAgentOutputSchema = z.object({
  output: z.string().describe("The result of the agent's action."),
  taskId: z.string().optional().describe('The ID of any task that was created or modified.'),
});
export type ProjectAgentOutput = z.infer<typeof ProjectAgentOutputSchema>;

// 2. PUBLIC WRAPPER FUNCTION (The only function exported for client use)
export async function projectAgent(input: ProjectAgentInput): Promise<ProjectAgentOutput> {
  return await projectAgentFlow(input);
}


// 3. TOOLS (Internal logic for the agent)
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


// 4. MAIN FLOW (Internal logic, not exported directly)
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

      // --- STEP 2: GENERATION (Call Gemini with tools) ---
      const llmResponse = await ai.generate(
        {
          prompt: userInput,
          model: ai.model('gemini-1.5-flash'),
          tools: [createTaskTool],
          config: {
            system: `You are a project management assistant for NexusFlow.
          
          Here is the most relevant task information related to the user's question (found via Vector Search):
          -------------------
          ${relevantTasksContext || "No relevant tasks found."}
          -------------------

          User's question: "${userInput}"

          Requirements:
          1. Answer based on the information provided above.
          2. If the user wants to create a task, use the 'createTask' tool.
          3. Keep your responses professional and concise.
          Today's date is ${new Date().toISOString().split('T')[0]}.
        `,
          }
        },
        {
          auth: { projectId, workspaceId },
        }
      );
      
      const toolResponse = llmResponse.toolRequest?.tool.output;
    
      if (toolResponse) {
        if (toolResponse.taskId) {
          return { output: toolResponse.result, taskId: toolResponse.taskId };
        }
        return { output: toolResponse };
      }
      
      return { output: llmResponse.text };

    } catch (e: any) {
      console.error("Project Agent Error:", e);
      return { output: `The system is busy. Error details: ${e.message}` };
    }
  }
);
