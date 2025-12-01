import { config } from 'dotenv';
config();

import '@/ai/flows/project-agent.ts';
import '@/ai/flows/chat-to-task.ts';
import '@/ai/flows/semantic-task-search.ts';
import '@/ai/flows/smart-task-assignment.ts';
