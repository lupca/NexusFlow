'use server';

/**
 * @fileOverview Project Agent - Manual RAG Implementation
 * Fixes: TypeError in defineFirestoreRetriever
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { adminFirestore } from '@/firebase/admin';
import { textEmbedding004 } from '@genkit-ai/google-genai';
import * as admin from 'firebase-admin';

// 1. INPUT SCHEMA (Keep workspaceId for architectural consistency)
export const ProjectAgentInputSchema = z.object({
  userInput: z.string().describe('User command or question'),
  projectId: z.string().describe('Project ID'),
  workspaceId: z.string().describe('Workspace ID'),
});
export type ProjectAgentInput = z.infer<typeof ProjectAgentInputSchema>;


export const ProjectAgentOutputSchema = z.object({
  output: z.string().describe("The result of the agent's action."),
  taskId: z.string().optional().describe('The ID of any task that was created or modified.'),
});
export type ProjectAgentOutput = z.infer<typeof ProjectAgentOutputSchema>;

// 2. TOOLS (Using dbAdmin directly - Bypassing runtime error)

const CreateTaskSchema = z.object({
  title: z.string().describe('The title of the task.'),
  dueDate: z.string().describe('The due date in YYYY-MM-DD format.'),
  priority: z.enum(['Low', 'Medium', 'High']).describe('The task priority.'),
  description: z.string().optional().describe('A detailed description of the task.'),
});

// Note: In the new Genkit architecture, Tools should be defined simply or inline if the logic is short.
// Here we simulate the tool's logic so the Agent understands its capabilities.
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


// 3. MAIN FLOW (Manual RAG - The heart of the Agent)
export const projectAgentFlow = ai.defineFlow(
  {
    name: 'projectAgentFlow',
    inputSchema: ProjectAgentInputSchema,
    outputSchema: ProjectAgentOutputSchema,
  },
  async ({ userInput, projectId, workspaceId }) => {
    try {
      // --- STEP 1: RETRIEVAL (Manual implementation instead of faulty library) ---
      
      // A. Embed the query
      const queryEmbedding = await ai.embed({
        embedder: textEmbedding004,
        content: userInput,
      });

      // B. Point to the correct path (Matches your Extension config)
      // Extension Config: workspaces/{workspaceId}/projects/{projectId}/tasks
      const tasksRef = adminFirestore.collection(
        `workspaces/${workspaceId}/projects/${projectId}/tasks`
      );
      
      // C. Vector Search (Native Firestore SDK)
      // Find 5 tasks with content (embedding) nearest to the query
      const vectorQuery = tasksRef.findNearest('vectorEmbedding', queryEmbedding, {
        limit: 5,
        distanceMeasure: 'COSINE',
      });

      const snapshot = await vectorQuery.get();
      
      // D. Prepare Context for the LLM
      const relevantTasksContext = snapshot.docs.map(doc => {
        const d = doc.data();
        return `- Task ID: ${doc.id}
  Title: ${d.title}
  Status: ${d.status}
  Description: ${d.description || 'N/A'}`;
      }).join('\n\n');

      // --- STEP 2: GENERATION (Call Gemini with tools) ---
      const llmResponse = await ai.generate(
        {
          prompt: userInput,
          model: ai.model('gemini-1.5-flash'),
          tools: [createTaskTool], // We only need the create tool for now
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
          // Pass project and workspace IDs to the tool execution context.
          auth: { projectId, workspaceId },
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

    } catch (e: any) {
      console.error("Project Agent Error:", e);
      // Fallback: Return a user-friendly error instead of crashing the app
      return { output: `The system is busy. Error details: ${e.message}` };
    }
  }
);
