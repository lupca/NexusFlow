'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Task } from '@/lib/types';
import { useMemo } from 'react';
import { ChartTooltipContent } from '../ui/chart';

interface GanttChartProps {
  tasks: Task[];
}

export default function GanttChart({ tasks }: GanttChartProps) {
  const chartData = useMemo(() => {
    return tasks.map(task => {
      const start = new Date(task.startDate).getTime();
      const end = new Date(task.dueDate).getTime();
      const today = new Date();
      today.setHours(0,0,0,0);

      const duration = (end - start) / (1000 * 60 * 60 * 24);
      const daysFromStart = (start - today.getTime()) / (1000 * 60 * 60 * 24);
      
      return {
        name: task.title,
        range: [daysFromStart, daysFromStart + duration],
        duration,
        status: task.status
      };
    }).sort((a,b) => a.range[0] - b.range[0]);
  }, [tasks]);

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
        barCategoryGap="30%"
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" domain={['dataMin - 2', 'dataMax + 2']} label={{ value: 'Days from Today', position: 'insideBottom', offset: -5 }} />
        <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12 }} />
        <Tooltip
          cursor={{ fill: 'hsl(var(--muted))' }}
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload;
              return (
                <div className="rounded-lg border bg-background p-2 shadow-sm">
                  <div className="grid grid-cols-1 gap-1">
                    <p className="text-sm font-bold">{data.name}</p>
                    <p className="text-sm text-muted-foreground">Duration: {data.duration.toFixed(1)} days</p>
                    <p className="text-sm text-muted-foreground">Starts: {data.range[0].toFixed(0)} days from now</p>
                    <p className="text-sm text-muted-foreground">Status: {data.status}</p>
                  </div>
                </div>
              );
            }
            return null;
          }}
        />
        <Bar dataKey="range" fill="hsl(var(--primary))" radius={[4, 4, 4, 4]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
