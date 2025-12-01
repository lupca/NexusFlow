'use client';

import { useState } from 'react';
import type { Task, TaskStatus } from '@/lib/types';
import { KanbanColumn } from './kanban-column';
import { doc } from 'firebase/firestore';
import { useFirebase, updateDocumentNonBlocking } from '@/firebase';

const columns: TaskStatus[] = ['Backlog', 'Todo', 'In Progress', 'Done'];

interface KanbanBoardProps {
  tasks: Task[];
  workspaceId: string | null;
  projectId: string | null;
}

export function KanbanBoard({ tasks: initialTasks, workspaceId, projectId }: KanbanBoardProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const { firestore } = useFirebase();

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    const task = tasks.find(t => t.id === taskId);

    if (task && firestore && workspaceId && projectId) {
      // Optimistically update UI
      setTasks(prevTasks =>
        prevTasks.map(t => (t.id === taskId ? { ...t, status: newStatus } : t))
      );

      // Persist change to Firestore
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
