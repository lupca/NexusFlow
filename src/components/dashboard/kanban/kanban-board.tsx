'use client';

import { useState, useEffect } from 'react';
import type { Task, TaskStatus } from '@/lib/types';
import { KanbanColumn } from './kanban-column';

const columns: TaskStatus[] = ['Backlog', 'Todo', 'In Progress', 'Done'];

export function KanbanBoard({ tasks: initialTasks }: { tasks: Task[] }) {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    // This prevents hydration mismatch by ensuring tasks are only set on the client.
    setTasks(initialTasks);
  }, [initialTasks]);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    
    setTasks(prevTasks =>
      prevTasks.map(task =>
        task.id === taskId ? { ...task, status: newStatus } : task
      )
    );
  };

  const tasksByStatus = (status: TaskStatus) => {
    return tasks.filter(task => task.status === status);
  };

  if (tasks.length === 0) {
    return <div className="p-4 text-center text-muted-foreground">Loading tasks...</div>;
  }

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
