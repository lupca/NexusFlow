'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, CreditCard, DollarSign, Users, Loader2 } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import GanttChart from '@/components/dashboard/gantt-chart';
import { KanbanBoard } from '@/components/dashboard/kanban/kanban-board';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCollection, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, getDocs, writeBatch, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { mockTasks } from '@/lib/data';

export default function DashboardPage() {
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isContextLoading, setIsContextLoading] = useState(true);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    const findUserWorkspaceAndProject = async () => {
      if (user && firestore) {
        setIsContextLoading(true);
        // 1. Find workspace where user is a member
        const workspacesRef = collection(firestore, 'workspaces');
        const q = query(workspacesRef, where('members', 'array-contains', user.uid));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const userWorkspace = querySnapshot.docs[0];
          setActiveWorkspaceId(userWorkspace.id);

          // 2. Find the first project in that workspace
          const projectsRef = collection(firestore, `workspaces/${userWorkspace.id}/projects`);
          const projectsSnapshot = await getDocs(projectsRef);

          if (!projectsSnapshot.empty) {
            const firstProject = projectsSnapshot.docs[0];
            setActiveProjectId(firstProject.id);
          } else {
             // 3. If no projects, create a sample project and tasks
            const batch = writeBatch(firestore);
            const projectId = `proj-${user.uid.substring(0, 8)}`;
            const projectRef = doc(firestore, `workspaces/${userWorkspace.id}/projects`, projectId);
            batch.set(projectRef, {
              id: projectId,
              workspaceId: userWorkspace.id,
              name: 'NexusFlow UI Relaunch',
              budget: 50000,
              tokenUsage: 12500,
            });

            mockTasks.forEach(task => {
                const taskRef = doc(firestore, `workspaces/${userWorkspace.id}/projects/${projectId}/tasks`, task.id);
                batch.set(taskRef, { ...task, projectId, workspaceId: userWorkspace.id });
            });
            
            await batch.commit();
            setActiveProjectId(projectId);
          }
        } else {
          // Handle case where user is not in any workspace (should be handled by signup)
          setActiveWorkspaceId(null);
          setActiveProjectId(null);
        }
        setIsContextLoading(false);
      }
    };

    findUserWorkspaceAndProject();
  }, [user?.uid, firestore]);

  const tasksQuery = useMemoFirebase(
    () =>
      firestore && activeWorkspaceId && activeProjectId
        ? collection(firestore, `/workspaces/${activeWorkspaceId}/projects/${activeProjectId}/tasks`)
        : null,
    [firestore, activeWorkspaceId, activeProjectId]
  );
  const { data: projectTasks, isLoading: areTasksLoading } = useCollection(tasksQuery);

  const stats = {
    budget: {
      value: '$24,300',
      label: 'Remaining Budget',
      change: '-12.5% from last month',
      icon: DollarSign,
    },
    inProgress: {
      value: `+${projectTasks?.filter(t => t.status === 'In Progress').length ?? 0}`,
      label: 'Tasks In Progress',
      change: '+2 since last week',
      icon: Activity,
    },
    overdue: {
      value: `+${
        projectTasks?.filter(
          (t: any) => new Date(t.dueDate) < new Date() && t.status !== 'Done'
        ).length ?? 0
      }`,
      label: 'Overdue Tasks',
      change: '+1 since yesterday',
      icon: CreditCard,
    },
    totalTasks: {
      value: `${projectTasks?.length ?? 0}`,
      label: 'Total Tasks',
      change: '+5 this month',
      icon: Users,
    },
  };

  if (isUserLoading || isContextLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">Project Dashboard</h1>
        <p className="text-muted-foreground">Overview of your active project.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
        <StatCard {...stats.budget} />
        <StatCard {...stats.inProgress} />
        <StatCard {...stats.overdue} />
        <StatCard {...stats.totalTasks} />
      </div>

      <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Project Timeline</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            {areTasksLoading || !projectTasks ? (
              <Skeleton className="h-[350px] w-full" />
            ) : (
              <GanttChart tasks={projectTasks} />
            )}
          </CardContent>
        </Card>

        {/* Placeholder for more cards */}
        <Card>
          <CardHeader>
            <CardTitle>Team Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Activity feed coming soon.</p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline mb-4">Task Board</h2>
        {areTasksLoading || !projectTasks || !activeWorkspaceId || !activeProjectId ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
          </div>
        ) : (
          <KanbanBoard tasks={projectTasks} workspaceId={activeWorkspaceId} projectId={activeProjectId} />
        )}
      </div>
    </div>
  );
}
