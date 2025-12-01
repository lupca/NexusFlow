'use client';

import type { Task, TaskStatus } from '@/lib/types';
import { KanbanColumn } from './kanban-column';
import { doc } from 'firebase/firestore';
import { useFirebase, updateDocumentNonBlocking } from '@/firebase';

const columns: TaskStatus[] = ['Backlog', 'Todo', 'In Progress', 'Done'];

interface KanbanBoardProps {
  tasks: Task[];
  workspaceId: string;
  projectId: string;
}

export function KanbanBoard({ tasks, workspaceId, projectId }: KanbanBoardProps) {
  const { firestore } = useFirebase();

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    const task = tasks.find(t => t.id === taskId);

    if (task && firestore && workspaceId && projectId && task.status !== newStatus) {
      // Note: Optimistic UI update is now handled by the parent component's `useCollection` hook.
      // This component just triggers the update.
      const taskRef = doc(
        firestore,
        `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`
      );
      updateDocumentNonBlocking(taskRef, { status: newStatus });
    }
  };

  const tasksByStatus = (status: TaskStatus) => {
    return tasks.filter(task => task.status === status);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {columns.map(status => (
        <KanbanColumn
          key={status}
          status={status}
          tasks={tasksByStatus(status)}
          onDrop={handleDrop}
          onDragStart={handleDragStart}
        />
      ))}
    </div>
  );
}
