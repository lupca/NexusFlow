
'use client';

import { useState } from 'react';
import { Bot, Send, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { projectAgentFlow } from '@/ai/flows/project-agent';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface AIChatButtonProps {
  projectId: string | null;
  workspaceId: string | null;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AIChatButton({ projectId, workspaceId }: AIChatButtonProps) {
  const [open, setOpen] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const { toast } = useToast();

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || !projectId || !workspaceId) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Cannot process request. Project context is missing.',
      });
      return;
    }

    const newMessages: Message[] = [...messages, { role: 'user', content: userInput }];
    setMessages(newMessages);
    setUserInput('');
    setIsLoading(true);

    try {
      const result = await projectAgentFlow({ userInput, projectId, workspaceId });
      setMessages([...newMessages, { role: 'assistant', content: result.output }]);
      if (result.taskId) {
         toast({
            title: 'Task Created!',
            description: `Task with ID ${result.taskId} was created successfully.`,
        });
      } else {
         toast({
            title: 'AI Action Completed',
            description: 'The project agent has processed your command.',
        });
      }
    } catch (error) {
      console.error('AI chat error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Please try again.';
      setMessages([
        ...newMessages,
        { role: 'assistant', content: `Sorry, I encountered an error: ${errorMessage}` },
      ]);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to process command via AI.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="icon" variant="outline">
          <Bot className="h-5 w-5" />
          <span className="sr-only">Open AI Project Agent</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-headline flex items-center gap-2">
            <Sparkles className="text-primary" />
            Project Agent
          </SheetTitle>
          <SheetDescription>
            Use natural language to create, query, or update tasks.
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="flex flex-col gap-4 py-4 pr-4">
            {messages.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-8">
                <p className="font-semibold mb-2">Try saying...</p>
                <ul className="text-left space-y-2">
                    <li className="p-2 bg-muted/50 rounded-md">"Create a high priority task to fix the login button due tomorrow"</li>
                    <li className="p-2 bg-muted/50 rounded-md">"What are Sarah's tasks?"</li>
                    <li className="p-2 bg-muted/50 rounded-md">"Update task-3 to be 'In Progress'"</li>
                </ul>
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn('flex items-start gap-3', {
                  'justify-end': message.role === 'user',
                })}
              >
                {message.role === 'assistant' && (
                  <Avatar className="h-8 w-8 border">
                    <AvatarFallback>
                      <Bot className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={cn('rounded-lg px-3 py-2 max-w-sm', {
                    'bg-primary text-primary-foreground': message.role === 'user',
                    'bg-muted': message.role === 'assistant',
                  })}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
             {isLoading && (
                <div className="flex items-start gap-3">
                   <Avatar className="h-8 w-8 border">
                    <AvatarFallback>
                      <Bot className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="rounded-lg px-3 py-2 bg-muted">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                </div>
              )}
          </div>
        </ScrollArea>
        <SheetFooter className="mt-auto">
          <form onSubmit={handleChatSubmit} className="flex w-full items-center gap-2">
            <Input
              id="command"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder='Ask the AI to do something...'
              disabled={isLoading}
              autoComplete="off"
            />
            <Button type="submit" size="icon" disabled={isLoading || !userInput.trim()}>
              {isLoading ? <Loader2 className="animate-spin" /> : <Send />}
              <span className="sr-only">Send Command</span>
            </Button>
          </form>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
