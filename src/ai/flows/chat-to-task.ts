'use server';

/**
 * @fileOverview An AI agent for creating tasks from natural language input.
 * This file is now a wrapper around the more powerful projectAgentFlow.
 *
 * - chatToTask - A function that creates a task based on user input.
 * - ChatToTaskInput - The input type for the chatToTask function.
 * - ChatToTaskOutput - The return type for the chatToTask function.
 */

import { projectAgentFlow } from './project-agent';
import { z } from 'genkit/zod';

export const ChatToTaskInputSchema = z.object({
  userInput: z.string().describe('The user input in natural language describing the task.'),
  projectId: z.string().describe('The ID of the project to create the task in.'),
  workspaceId: z.string().describe('The ID of the workspace containing the project.'),
});
export type ChatToTaskInput = z.infer<typeof ChatToTaskInputSchema>;

export const ChatToTaskOutputSchema = z.object({
  taskId: z.string().describe('The ID of the created task.'),
  result: z.string().describe('A summary of the action taken.'),
});
export type ChatToTaskOutput = z.infer<typeof ChatToTaskOutputSchema>;


export async function chatToTask(input: ChatToTaskInput): Promise<ChatToTaskOutput> {
  const agentResponse = await projectAgentFlow(input);
  // For now, we assume the agent returns a task ID if successful.
  // A more robust implementation would check the agent's output type.
  return {
    taskId: agentResponse.taskId || 'unknown',
    result: agentResponse.output,
  };
}
