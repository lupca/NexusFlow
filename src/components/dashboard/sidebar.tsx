'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronsUpDown,
  GanttChartSquare,
  LayoutGrid,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { NexusFlowLogo } from '../icons/logo';
import { mockUsers } from '@/lib/data';
import { Sheet, SheetContent, SheetTrigger } from '../ui/sheet';
import { useState } from 'react';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/dashboard/kanban', icon: LayoutGrid, label: 'Kanban Board' },
  { href: '/dashboard/gantt', icon: GanttChartSquare, label: 'Gantt Chart' },
  { href: '/dashboard/projects', icon: LayoutGrid, label: 'Projects' },
  { href: '/dashboard/team', icon: Users, label: 'Team' },
];

function NavLink({
  href,
  icon: Icon,
  label,
  isMobile,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  isMobile?: boolean;
}) {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
        isActive && 'bg-accent text-primary',
        isMobile && 'text-lg'
      )}
      prefetch={false}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}

function MainNav({ isMobile = false }: { isMobile?: boolean }) {
  return (
    <nav className={cn('grid items-start gap-2', isMobile ? 'px-4' : 'px-2')}>
      {navItems.map(item => (
        <NavLink key={item.href} {...item} isMobile={isMobile} />
      ))}
    </nav>
  );
}

function WorkspaceSwitcher() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="w-full justify-between">
          <span className="font-semibold">Acme Inc</span>
          <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-60">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        <DropdownMenuItem>Acme Inc</DropdownMenuItem>
        <DropdownMenuItem>Monsters Inc</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Create Workspace</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DashboardSidebar() {
  const [open, setOpen] = useState(false);
  const currentUser = mockUsers[0];

  return (
    <>
      <div className="hidden border-r bg-card md:block md:fixed md:inset-y-0 md:w-64">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-16 items-center border-b px-6">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold" prefetch={false}>
              <NexusFlowLogo className="h-6 w-6 text-primary" />
              <span className="font-headline text-lg">NexusFlow</span>
            </Link>
          </div>
          <div className="flex-1 overflow-auto py-2">
            <div className="px-4 mb-4">
              <WorkspaceSwitcher />
            </div>
            <MainNav />
          </div>
          <div className="mt-auto p-4 border-t">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={currentUser.avatarUrl} alt={currentUser.name} />
                    <AvatarFallback>{currentUser.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">{currentUser.name}</span>
                    <span className="text-xs text-muted-foreground">{currentUser.email}</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Users className="mr-2 h-4 w-4" />
                  <span>Manage Team</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </>
  );
}
