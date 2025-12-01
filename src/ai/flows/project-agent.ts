'use server';

/**
 * @fileOverview Project Agent - Manual RAG & Tool-Using Implementation
 * Capable of creating tasks, projects, and workspaces.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { adminFirestore, adminAuth } from '@/lib/firebase-admin';
import * as admin from 'firebase-admin';

// 1. SCHEMAS AND TYPES (Internal to this file)
const ProjectAgentInputSchema = z.object({
  userInput: z.string().describe('User command or question'),
  projectId: z.string().optional().describe('The current project context ID'),
  workspaceId: z.string().optional().describe('The current workspace context ID'),
  userId: z.string().describe('The ID of the user making the request'),
});
export type ProjectAgentInput = z.infer<typeof ProjectAgentInputSchema>;


const ProjectAgentOutputSchema = z.object({
  output: z.string().describe("The result of the agent's action."),
  taskId: z.string().optional().describe('The ID of any task that was created or modified.'),
  projectId: z.string().optional().describe('The ID of any project that was created.'),
  workspaceId: z.string().optional().describe('The ID of any workspace that was created.'),
});
export type ProjectAgentOutput = z.infer<typeof ProjectAgentOutputSchema>;


// 2. PUBLIC WRAPPER FUNCTION (The only export)
export async function projectAgent(input: ProjectAgentInput): Promise<ProjectAgentOutput> {
  return await projectAgentFlow(input);
}


// 3. TOOLS (Agent's capabilities)

// Tool to Create a Task
const CreateTaskSchema = z.object({
  title: z.string().describe('The title of the task.'),
  priority: z.enum(['Low', 'Medium', 'High']).describe('The task priority.'),
  description: z.string().optional().describe('A detailed description of the task.'),
});

const createTaskTool = ai.defineTool(
  {
    name: 'createTask',
    description: 'Create a new task in the current project.',
    inputSchema: CreateTaskSchema,
    outputSchema: z.object({
      taskId: z.string(),
      result: z.string(),
    }),
  },
  async (input, context) => {
    const { projectId, workspaceId } = context.auth || {};

    if (!projectId || !workspaceId) {
      throw new Error('Project ID and Workspace ID are required to create a task. Ask the user to specify a project.');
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
      dueDate: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString(), // Default due date 1 week from now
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

// Tool to Create a Project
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
    const { workspaceId } = context.auth || {};
    if (!workspaceId) {
      throw new Error('Workspace ID is required to create a project. Ask the user to create a workspace first.');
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

// Tool to Create a Workspace
const CreateWorkspaceSchema = z.object({
  name: z.string().describe("The name of the new workspace or company."),
  description: z.string().optional().describe("A brief description of the workspace."),
});

const createWorkspaceTool = ai.defineTool(
  {
    name: 'createWorkspace',
    description: 'Create a new workspace, team, or company space.',
    inputSchema: CreateWorkspaceSchema,
    outputSchema: z.object({
        workspaceId: z.string(),
        result: z.string()
    }),
  },
  async (input, context) => {
    const { userId } = context.auth || {};
    if(!userId) {
        throw new Error('A user ID is required to create a workspace.');
    }
    const docRef = await adminFirestore.collection('workspaces').add({
        name: input.name,
        description: input.description || '',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        members: [userId], // Add the creator as the first member
    });
    
    return {
        workspaceId: docRef.id,
        result: `Successfully created workspace "${input.name}" with ID ${docRef.id}. You are the first member.`
    };
  }
);


// 4. MAIN FLOW (Internal Genkit Flow)
const projectAgentFlow = ai.defineFlow(
  {
    name: 'projectAgentFlow',
    inputSchema: ProjectAgentInputSchema,
    outputSchema: ProjectAgentOutputSchema,
  },
  async ({ userInput, projectId, workspaceId, userId }) => {
    try {
      // --- STEP 1: RETRIEVAL (Manual RAG) ---
      let relevantTasksContext = "No project context provided.";
      if (workspaceId && projectId) {
        const queryEmbedding = await ai.embed({
          embedder: 'vertexai/text-embedding-004',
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
        
        const tasks = snapshot.docs.map(doc => {
          const d = doc.data();
          return `- Task ID: ${doc.id}\n  Title: ${d.title}\n  Status: ${d.status}\n  Description: ${d.description || 'N/A'}`;
        }).join('\n\n');
        if (tasks) {
          relevantTasksContext = tasks;
        } else {
          relevantTasksContext = "No relevant tasks found in the current project.";
        }
      }

      const systemPrompt = `You are a project management assistant for NexusFlow.
          
      Here is some relevant task information related to the user's question (found via Vector Search):
      -------------------
      ${relevantTasksContext}
      -------------------

      Your capabilities:
      1. Answer questions based on the provided task information.
      2. Create new tasks using the 'createTask' tool. If no project is specified, you must ask the user for one.
      3. Create new projects using the 'createProject' tool. If no workspace is specified, you must ask the user to create one.
      4. Create new Workspaces for teams or companies using 'createWorkspace'. If the user asks to setup a new team or company space, use 'createWorkspace'.
      5. Keep your responses professional and concise.
      Today's date is ${new Date().toISOString().split('T')[0]}.
    `;

      // --- STEP 2: GENERATION (Call Gemini with tools and context) ---
      const llmResponse = await ai.generate(
        {
          prompt: userInput,
          system: systemPrompt,
          model: 'vertexai/gemini-1.5-flash',
          tools: [createTaskTool, createProjectTool, createWorkspaceTool],
        },
        {
          auth: { projectId, workspaceId, userId }, // Pass context to tools
        }
      );
      
      // --- STEP 3: ACTION (Execute tool call if requested) ---
      const toolRequests = llmResponse.toolRequests;
      if (toolRequests && toolRequests.length > 0) {
        const request = toolRequests[0];
        let toolResponse: any;

        const toolContext = { auth: { projectId, workspaceId, userId } };
        
        switch (request.name) {
          case 'createTask':
            toolResponse = await createTaskTool(request.input, toolContext);
            break;
          case 'createProject':
            toolResponse = await createProjectTool(request.input, toolContext);
            break;
          case 'createWorkspace':
            toolResponse = await createWorkspaceTool(request.input, toolContext);
            break;
          default:
            return { output: `Unknown tool: ${request.name}` };
        }
        
        return {
          output: toolResponse.result || JSON.stringify(toolResponse),
          taskId: toolResponse.taskId,
          projectId: toolResponse.projectId,
          workspaceId: toolResponse.workspaceId,
        };
      }
      
      // If no tool was called, return the text response
      return { output: llmResponse.text };

    } catch (e: any) {
      console.error("Project Agent Error:", e);
      return { output: `The system is busy. Error details: ${e.message}` };
    }
  }
);
