'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { Task } from '@/lib/types';
import { mockUsers } from '@/lib/data';
import { cn } from '@/lib/utils';
import { GripVertical } from 'lucide-react';

interface KanbanCardProps {
  task: Task;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, taskId: string) => void;
}

const priorityClasses: Record<Task['priority'], string> = {
  Low: 'border-l-blue-400',
  Medium: 'border-l-yellow-400',
  High: 'border-l-red-400',
};

export function KanbanCard({ task, onDragStart }: KanbanCardProps) {
  const assignee = mockUsers.find(user => user.id === task.assigneeId);

  return (
    <TooltipProvider delayDuration={200}>
      <Card
        draggable
        onDragStart={(e) => onDragStart(e, task.id)}
        className={cn(
          "cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow border-l-4",
          priorityClasses[task.priority]
        )}
      >
        <CardContent className="p-4">
          <div className="flex justify-between items-start">
            <p className="font-semibold text-base leading-snug pr-4">{task.title}</p>
            <GripVertical className="h-5 w-5 text-muted-foreground shrink-0" />
          </div>
          <div className="flex items-center justify-between mt-4">
            <Badge variant={task.priority === 'High' ? 'destructive' : 'secondary'}>{task.priority}</Badge>
            {assignee && (
              <Tooltip>
                <TooltipTrigger>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={assignee.avatarUrl} alt={assignee.name} />
                    <AvatarFallback>{assignee.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Assigned to {assignee.name}</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
