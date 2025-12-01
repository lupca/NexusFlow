'use client';
import { useState } from 'react';
import { KanbanCard } from './kanban-card';
import type { Task, TaskStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { PlusCircle } from 'lucide-react';

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onDrop: (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => void;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, taskId: string) => void;
}

export function KanbanColumn({ status, tasks, onDrop, onDragStart }: KanbanColumnProps) {
  const [isOver, setIsOver] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    setIsOver(false);
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    onDrop(e, status);
    setIsOver(false);
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={cn(
        'flex flex-col rounded-lg bg-secondary/50 transition-colors',
        isOver && 'bg-secondary'
      )}
    >
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold text-lg flex items-center justify-between">
          <span>{status}</span>
          <span className="text-sm font-normal bg-muted text-muted-foreground rounded-full px-2 py-0.5">
            {tasks.length}
          </span>
        </h3>
      </div>
      <div className="p-4 flex-1 space-y-4 min-h-64">
        {tasks.map(task => (
          <KanbanCard key={task.id} task={task} onDragStart={onDragStart} />
        ))}
        <button className="w-full flex items-center justify-center gap-2 p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-md transition-colors">
            <PlusCircle className="w-4 h-4"/> Add task
        </button>
      </div>
    </div>
  );
}
