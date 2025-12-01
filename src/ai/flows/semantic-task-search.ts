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
import { devLocalVectorStore } from '@genkit-ai/google-genai';
import { Document, part } from 'genkit/document';
import { retrieve } from 'genkit';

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

// To use Firestore for vector search, you first need to set up the Firestore Vector Search extension.
// Once set up, you can define a retriever like this.
// Note: You must create a composite index in Firestore for this to work.
const tasksRetriever = defineFirestoreRetriever(
  'workspaces/{workspaceId}/projects/{projectId}/tasks',
  {
    name: 'tasksRetriever',
    fields: {
      content: 'description', // The field containing the text to embed and search.
      vector: 'vectorEmbedding', // The field where the vector is stored.
    },
  }
);


// For development, we can use a local in-memory vector store.
const localTaskStore = devLocalVectorStore({
  name: 'localTaskStore',
});
const localTasksRetriever = localTaskStore.asRetriever(
  'localTasksRetriever'
);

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
    // In a production environment, you would use the `tasksRetriever`.
    // For this example, we will use the local retriever.
    // First, we'd need to populate the local store with some data.
    // This is a placeholder for where you would fetch tasks and add them to the store.
    
    // Example of how you might add documents (you'd fetch these from Firestore):
    // const docs = mockTasks.map(t => Document.fromText(t.title, { ...t }));
    // await localTaskStore.add(docs);

    // Retrieve relevant documents based on the user's query.
    const documents = await retrieve({
      retriever: tasksRetriever, // Switch to localTasksRetriever for local dev
      query: input.query,
      options: {
        k: 5, // Get the top 5 most relevant tasks.
        where: {
          projectId: { '==': input.projectId },
          workspaceId: { '==': input.workspaceId },
        },
      },
    });

    // We can also use the retrieved documents to provide more context to an LLM.
    const llmResponse = await ai.generate({
      model: ai.model('gemini-1.5-pro'),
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
