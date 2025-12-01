'use client';

import { useEffect, useState } from 'react';
import { useCollection, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Bot } from 'lucide-react';
import type { Project } from '@/lib/types';
import { Loader2 } from 'lucide-react';

function ProjectCard({ project }: { project: Project }) {
    const formatBudget = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            notation: 'compact',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <CardTitle className="font-headline text-xl">{project.name}</CardTitle>
                    <Badge variant="outline" className="text-emerald-500 border-emerald-500">Active</Badge>
                </div>
                <CardDescription>Budget: {formatBudget(project.budget)}</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground line-clamp-2 h-10">{project.description}</p>
            </CardContent>
        </Card>
    )
}

function ProjectSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/4 mt-2" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6 mt-2" />
            </CardContent>
        </Card>
    );
}


export default function ProjectsPage() {
    const { firestore } = useFirebase();
    const { user } = useUser();
    const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);

    useEffect(() => {
        const findUserWorkspace = async () => {
            if (user && firestore) {
                const workspacesRef = collection(firestore, 'workspaces');
                const q = query(workspacesRef, where('members', 'array-contains', user.uid));
                const querySnapshot = await getDocs(q);

                if (!querySnapshot.empty) {
                    setActiveWorkspaceId(querySnapshot.docs[0].id);
                } else {
                    setActiveWorkspaceId(null);
                }
            }
        };

        findUserWorkspace();
    }, [user, firestore]);
    
    const projectsQuery = useMemoFirebase(
        () =>
          firestore && activeWorkspaceId
            ? collection(firestore, `/workspaces/${activeWorkspaceId}/projects`)
            : null,
        [firestore, activeWorkspaceId]
      );
    const { data: projects, isLoading } = useCollection<Project>(projectsQuery);


    return (
        <div className="flex flex-col gap-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight font-headline">Projects</h1>
                    <p className="text-muted-foreground">Manage all projects in your workspace.</p>
                </div>
                <Button>
                    <Plus className="mr-2" />
                    Create Project
                </Button>
            </div>

            {isLoading && !projects && (
                 <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    <ProjectSkeleton />
                    <ProjectSkeleton />
                    <ProjectSkeleton />
                </div>
            )}
            
            {!isLoading && projects && projects.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {projects.map(project => (
                        <ProjectCard key={project.id} project={project} />
                    ))}
                </div>
            )}

            {!isLoading && (!projects || projects.length === 0) && (
                <div className="flex flex-col items-center justify-center text-center border-2 border-dashed rounded-lg py-24">
                    <h2 className="text-xl font-semibold">No Projects Found</h2>
                    <p className="text-muted-foreground mt-2 max-w-sm">
                        It looks like there are no projects in this workspace yet. You can create one or ask the AI to help!
                    </p>
                    <div className="mt-6 flex gap-4">
                        <Button variant="outline">
                            <Plus className="mr-2" />
                            Create Your First Project
                        </Button>
                        <Button>
                             <Bot className="mr-2" />
                             Ask AI Agent to Create a Project
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}
