'use client';

import Link from 'next/link';
import { Menu, Search } from 'lucide-react';
import { usePathname } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { NexusFlowLogo } from '../icons/logo';
import AIChatButton from './ai-chat-button';

const navItems = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/dashboard/kanban', label: 'Kanban' },
  { href: '/dashboard/gantt', label: 'Gantt' },
  { href: '/dashboard/projects', label: 'Projects' },
];

function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="shrink-0 md:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle navigation menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex flex-col">
        <SheetHeader>
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
        </SheetHeader>
        <nav className="grid gap-6 text-lg font-medium">
          <Link href="#" className="flex items-center gap-2 text-lg font-semibold" prefetch={false}>
            <NexusFlowLogo className="h-6 w-6" />
            <span className="sr-only">NexusFlow</span>
          </Link>
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="text-muted-foreground hover:text-foreground"
              prefetch={false}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  // Capitalize first letter
  const formatSegment = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  return (
    <div className="hidden md:flex items-center gap-4 text-sm">
      <Link href="/dashboard" className="text-muted-foreground hover:text-foreground" prefetch={false}>
        Dashboard
      </Link>
      {segments.slice(1).map((segment, index) => {
        const href = `/${segments.slice(0, index + 2).join('/')}`;
        const isLast = index === segments.length - 2;
        return (
          <span key={href} className="flex items-center gap-4">
            <span className="text-muted-foreground">/</span>
            <Link
              href={href}
              className={isLast ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}
              aria-current={isLast ? 'page' : undefined}
              prefetch={false}
            >
              {formatSegment(segment)}
            </Link>
          </span>
        );
      })}
    </div>
  );
}

export function DashboardHeader({ projectId, workspaceId }: { projectId: string | null; workspaceId: string | null; }) {
  return (
    <header className="sticky top-0 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6 z-10">
      <MobileNav />
      <Breadcrumbs />
      <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
        <form className="ml-auto flex-1 sm:flex-initial">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search tasks..."
              className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px]"
            />
          </div>
        </form>
        <AIChatButton projectId={projectId} workspaceId={workspaceId} />
      </div>
    </header>
  );
}
