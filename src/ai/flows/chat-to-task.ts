'use server';

/**
 * @fileOverview An AI agent for creating tasks from natural language input.
 *
 * - chatToTask - A function that creates a task based on user input.
 * - ChatToTaskInput - The input type for the chatToTask function.
 * - ChatToTaskOutput - The return type for the chatToTask function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatToTaskInputSchema = z.object({
  userInput: z.string().describe('The user input in natural language describing the task.'),
  projectId: z.string().describe('The ID of the project to create the task in.'),
});
export type ChatToTaskInput = z.infer<typeof ChatToTaskInputSchema>;

const ChatToTaskOutputSchema = z.object({
  taskId: z.string().describe('The ID of the created task.'),
});
export type ChatToTaskOutput = z.infer<typeof ChatToTaskOutputSchema>;

const CreateTaskInputSchema = z.object({
  title: z.string().describe('The title of the task.'),
  dueDate: z.string().describe('The due date of the task in ISO format (YYYY-MM-DD).'),
  priority: z.string().describe('The priority of the task (e.g., High, Medium, Low).'),
});

const createTask = ai.defineTool(
  {
    name: 'createTask',
    description: 'Creates a new task with the given title, due date, and priority.',
    inputSchema: CreateTaskInputSchema,
    outputSchema: z.string(),
  },
  async input => {
    // Placeholder implementation for creating a task
    console.log(`Creating task with title: ${input.title}, due date: ${input.dueDate}, priority: ${input.priority}`);
    return 'Successfully created task.';
  }
);

export async function chatToTask(input: ChatToTaskInput): Promise<ChatToTaskOutput> {
  return chatToTaskFlow(input);
}

const prompt = ai.definePrompt({
  name: 'chatToTaskPrompt',
  input: {
    schema: z.object({
      userInput: z.string(),
      projectId: z.string(),
      currentDate: z.string(),
    }),
  },
  output: {schema: ChatToTaskOutputSchema},
  tools: [createTask],
  prompt: `You are a project manager assistant. The user will provide a description of a task they want to create.
Your job is to extract the relevant information and call the createTask tool with the appropriate parameters.

User Input: {{{userInput}}}

Ensure that the dueDate is formatted as YYYY-MM-DD.
If no due date is mentioned, set dueDate to today's date. Today is {{{currentDate}}}.

Always respond with a taskId. The taskId can simply be "123", it does not need to be unique or related to the created task.
`,
});

const chatToTaskFlow = ai.defineFlow(
  {
    name: 'chatToTaskFlow',
    inputSchema: ChatToTaskInputSchema,
    outputSchema: ChatToTaskOutputSchema,
  },
  async input => {
    const {output} = await prompt({
      ...input,
      currentDate: new Date().toISOString().split('T')[0],
    });
    return output!;
  }
);
