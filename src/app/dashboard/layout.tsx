'use client';

import { SidebarProvider } from '@/components/ui/sidebar';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { DashboardHeader } from '@/components/dashboard/header';
import { useEffect, useState } from 'react';
import { useFirebase, useUser } from '@/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    const findUserWorkspaceAndProject = async () => {
      if (user && firestore) {
        const workspacesRef = collection(firestore, 'workspaces');
        const q = query(workspacesRef, where('members', 'array-contains', user.uid));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const userWorkspace = querySnapshot.docs[0];
          setActiveWorkspaceId(userWorkspace.id);

          const projectsRef = collection(firestore, `workspaces/${userWorkspace.id}/projects`);
          const projectsSnapshot = await getDocs(projectsRef);

          if (!projectsSnapshot.empty) {
            const firstProject = projectsSnapshot.docs[0];
            setActiveProjectId(firstProject.id);
          } else {
            setActiveProjectId(null);
          }
        } else {
          setActiveWorkspaceId(null);
          setActiveProjectId(null);
        }
      }
    };

    findUserWorkspaceAndProject();
  }, [user?.uid, firestore]);
  
  return (
    <SidebarProvider>
      <div className="min-h-screen">
        <DashboardSidebar />
        <div className="flex flex-col md:pl-64">
          <DashboardHeader projectId={activeProjectId} workspaceId={activeWorkspaceId} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
