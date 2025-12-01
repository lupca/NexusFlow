'use server';

/**
 * @fileOverview AI-powered smart task assignment flow.
 *
 * - smartTaskAssignment - A function that suggests optimal task assignments based on existing tasks and team workload.
 * - SmartTaskAssignmentInput - The input type for the smartTaskAssignment function.
 * - SmartTaskAssignmentOutput - The return type for the smartTaskAssignment function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SmartTaskAssignmentInputSchema = z.object({
  projectId: z.string().describe('The ID of the project to analyze.'),
  unassignedTasks: z.array(z.string()).describe('List of unassigned task titles.'),
  teamMembers: z.array(z.object({
    id: z.string().describe('The ID of the team member.'),
    skills: z.array(z.string()).describe('The skills of the team member.'),
    currentLoad: z.number().describe('The current workload of the team member (0-100).'),
  })).describe('List of available team members with their skills and current workload.'),
});
export type SmartTaskAssignmentInput = z.infer<typeof SmartTaskAssignmentInputSchema>;

const SmartTaskAssignmentOutputSchema = z.array(z.object({
  taskId: z.string().describe('The ID of the unassigned task.'),
  assigneeId: z.string().describe('The ID of the suggested assignee.'),
  reason: z.string().describe('The reason for the suggested assignment.'),
}));
export type SmartTaskAssignmentOutput = z.infer<typeof SmartTaskAssignmentOutputSchema>;

export async function smartTaskAssignment(input: SmartTaskAssignmentInput): Promise<SmartTaskAssignmentOutput> {
  return smartTaskAssignmentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'smartTaskAssignmentPrompt',
  input: {schema: SmartTaskAssignmentInputSchema},
  output: {schema: SmartTaskAssignmentOutputSchema},
  prompt: `You are an AI project management assistant. Analyze the following unassigned tasks and team members, and suggest the optimal task assignments to improve team productivity and workload balance.

Project ID: {{{projectId}}}

Unassigned Tasks:
{{#each unassignedTasks}}
- {{{this}}}
{{/each}}

Team Members:
{{#each teamMembers}}
- ID: {{{id}}}, Skills: {{#each skills}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}, Workload: {{{currentLoad}}}
{{/each}}

Suggest task assignments in JSON format:
[
  {
    "taskId": "task_id",
    "assigneeId": "assignee_id",
    "reason": "reason_for_assignment"
  }
]
`,
});

const smartTaskAssignmentFlow = ai.defineFlow(
  {
    name: 'smartTaskAssignmentFlow',
    inputSchema: SmartTaskAssignmentInputSchema,
    outputSchema: SmartTaskAssignmentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
