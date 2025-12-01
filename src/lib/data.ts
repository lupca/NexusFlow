import type { User, Project, Task } from './types';
import { PlaceHolderImages } from './placeholder-images';

function getImageUrl(id: string) {
  return PlaceHolderImages.find(img => img.id === id)?.imageUrl ?? 'https://picsum.photos/seed/placeholder/100/100';
}

export const mockUsers: User[] = [
  { id: 'user-1', name: 'Sarah Lee', email: 'sarah@example.com', avatarUrl: getImageUrl('user-1') },
  { id: 'user-2', name: 'John Doe', email: 'john@example.com', avatarUrl: getImageUrl('user-2') },
  { id: 'user-3', name: 'Maria Garcia', email: 'maria@example.com', avatarUrl: getImageUrl('user-3') },
  { id: 'user-4', name: 'David Chen', email: 'david@example.com', avatarUrl: getImageUrl('user-4') },
  { id: 'user-5', name: 'Emily White', email: 'emily@example.com', avatarUrl: getImageUrl('user-5') },
];

export const mockProjects: Project[] = [
  { id: 'proj-1', name: 'NexusFlow UI Relaunch', workspaceId: 'ws-1', budget: 50000, tokenUsage: 12500 },
  { id: 'proj-2', name: 'AI Agent Core Logic', workspaceId: 'ws-1', budget: 75000, tokenUsage: 45000 },
];

const today = new Date();
const getDate = (days: number) => new Date(today.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

export const mockTasks: Task[] = [
  { id: 'task-1', projectId: 'proj-1', title: 'Design new dashboard layout', status: 'Done', priority: 'High', assigneeId: 'user-1', dependencies: [], startDate: getDate(-10), dueDate: getDate(-5) },
  { id: 'task-2', projectId: 'proj-1', title: 'Develop sidebar component', status: 'In Progress', priority: 'High', assigneeId: 'user-2', dependencies: ['task-1'], startDate: getDate(-4), dueDate: getDate(2) },
  { id: 'task-3', projectId: 'proj-1', title: 'Implement Kanban drag-and-drop', status: 'In Progress', priority: 'Medium', assigneeId: 'user-2', dependencies: ['task-2'], startDate: getDate(0), dueDate: getDate(7) },
  { id: 'task-4', projectId: 'proj-1', title: 'Create Gantt chart view', status: 'Todo', priority: 'Medium', assigneeId: 'user-4', dependencies: ['task-2'], startDate: getDate(3), dueDate: getDate(10) },
  { id: 'task-5', projectId: 'proj-1', title: 'User authentication flow', status: 'Todo', priority: 'High', assigneeId: 'user-1', dependencies: [], startDate: getDate(1), dueDate: getDate(5) },
  { id: 'task-6', projectId: 'proj-1', title: 'Write documentation for components', status: 'Backlog', priority: 'Low', assigneeId: null, dependencies: [], startDate: getDate(10), dueDate: getDate(20) },
  { id: 'task-7', projectId: 'proj-2', title: 'Define Genkit flows', status: 'Done', priority: 'High', assigneeId: 'user-3', dependencies: [], startDate: getDate(-15), dueDate: getDate(-10) },
  { id: 'task-8', projectId: 'proj-2', title: 'Setup Firestore vector search', status: 'In Progress', priority: 'High', assigneeId: 'user-5', dependencies: ['task-7'], startDate: getDate(-9), dueDate: getDate(0) },
  { id: 'task-9', projectId: 'proj-2', title: 'Build "Chat-to-Action" tool', status: 'In Progress', priority: 'Medium', assigneeId: 'user-3', dependencies: ['task-7'], startDate: getDate(-5), dueDate: getDate(5) },
  { id: 'task-10', projectId: 'proj-2', title: 'Test RAG implementation', status: 'Todo', priority: 'Medium', assigneeId: 'user-5', dependencies: ['task-8', 'task-9'], startDate: getDate(1), dueDate: getDate(8) },
  { id: 'task-11', projectId: 'proj-1', title: 'Deploy to Firebase App Hosting', status: 'Backlog', priority: 'High', assigneeId: null, dependencies: [], startDate: getDate(20), dueDate: getDate(25) },
];
