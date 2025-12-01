'use server';

/**
 * @fileOverview Implements semantic task search using vector embeddings and RAG.
 *
 * - semanticTaskSearch - A function that accepts a query and project ID, and returns a list of relevant tasks.
 * - SemanticTaskSearchInput - The input type for the semanticTaskSearch function.
 * - SemanticTaskSearchOutput - The return type for the semanticTaskSearch function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { defineFirestoreRetriever } from '@genkit-ai/firebase';

// Define the structure of a Task document for the retriever.
const TaskDocumentSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  status: z.string(),
  priority: z.string(),
});
export type TaskDocument = z.infer<typeof TaskDocumentSchema>;

export const SemanticTaskSearchInputSchema = z.object({
  query: z.string().describe('The search query.'),
  projectId: z.string().describe('The ID of the project to search within.'),
  workspaceId: z.string().describe('The ID of the workspace to search within.'),
});
export type SemanticTaskSearchInput = z.infer<
  typeof SemanticTaskSearchInputSchema
>;

export const SemanticTaskSearchOutputSchema = z.array(
  z.object({
    id: z.string().describe('The ID of the task.'),
    title: z.string().describe('The title of the task.'),
    status: z.string().describe('The status of the task.'),
    score: z.number().optional().describe('The relevance score of the match.'),
  })
);
export type SemanticTaskSearchOutput = z.infer<
  typeof SemanticTaskSearchOutputSchema
>;

// This retriever will fetch task descriptions from Firestore to provide context to the LLM.
// It is configured to match the Vector Search with Firestore extension settings.
const tasksRetriever = defineFirestoreRetriever({
  name: 'tasksRetriever',
  collection: `workspaces/{workspaceId}/projects/{projectId}/tasks`,
  contentField: 'description',
  vectorField: 'vectorEmbedding', // Matches the field name in the Task type
});

export async function semanticTaskSearch(
  input: SemanticTaskSearchInput
): Promise<SemanticTaskSearchOutput> {
  return semanticTaskSearchFlow(input);
}

const semanticTaskSearchFlow = ai.defineFlow(
  {
    name: 'semanticTaskSearchFlow',
    inputSchema: SemanticTaskSearchInputSchema,
    outputSchema: SemanticTaskSearchOutputSchema,
  },
  async input => {
    // Retrieve relevant documents based on the user's query.
    const documents = await ai.retrieve({
      retriever: tasksRetriever,
      query: input.query,
      options: {
        k: 5, // Get the top 5 most relevant tasks.
        __pathParams: {
            workspaceId: input.workspaceId,
            projectId: input.projectId
        }
      },
    });

    // We can also use the retrieved documents to provide more context to an LLM.
    const llmResponse = await ai.generate({
      model: ai.model('gemini-1.5-flash'),
      prompt: `Based on the user's query and the following tasks, provide a summary. Query: ${input.query}`,
      documents: documents,
    });
    
    console.log('AI Summary:', llmResponse.text);

    // Format the retrieved documents into the desired output format.
    return documents.map(doc => ({
      id: doc.metadata.id,
      title: doc.metadata.title,
      status: doc.metadata.status,
      score: doc.score,
    }));
  }
);
