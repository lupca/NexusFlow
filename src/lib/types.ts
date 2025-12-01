export type User = {
  id: string;
  name: string;
  avatarUrl: string;
  email: string;
};

export type Workspace = {
  id: string;
  name: string;
  members: string[]; // array of user IDs
};

export type Project = {
  id: string;
  name: string;
  workspaceId: string;
  budget: number;
  tokenUsage: number;
};

export type TaskStatus = 'Backlog' | 'Todo' | 'In Progress' | 'Done' | 'Canceled';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export type Task = {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  dependencies: string[]; // array of task IDs
  startDate: string; // ISO string
  dueDate: string; // ISO string
  description?: string;
  vectorEmbedding?: number[];
};
