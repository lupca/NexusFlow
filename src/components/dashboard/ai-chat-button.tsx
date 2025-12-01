'use client';

import { useState } from 'react';
import { Bot, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { chatToTask } from '@/ai/flows/chat-to-task';

interface AIChatButtonProps {
  projectId: string | null;
  workspaceId: string | null;
}

export default function AIChatButton({ projectId, workspaceId }: AIChatButtonProps) {
  const [open, setOpen] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || !projectId || !workspaceId) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Project context is missing. Please select a project.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await chatToTask({ userInput, projectId, workspaceId });
      toast({
        title: 'AI Action Completed!',
        description: result.result || `Task with ID ${result.taskId} processed.`,
      });
      setUserInput('');
      setOpen(false);
    } catch (error) {
      console.error('AI chat error:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to process command via AI. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} size="icon" variant="outline">
        <Bot className="h-5 w-5" />
        <span className="sr-only">Open AI Chat</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="font-headline flex items-center gap-2">
              <Bot />
              Chat-to-Action
            </DialogTitle>
            <DialogDescription>
              Use natural language to create, query, or manage tasks. For example, &quot;Create a
              high priority task to fix the login button due tomorrow&quot;.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChatSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="command" className="text-right">
                  Command
                </Label>
                <Input
                  id="command"
                  value={userInput}
                  onChange={e => setUserInput(e.target.value)}
                  className="col-span-3"
                  placeholder='e.g. "What are Sarah\'s tasks?"'
                  disabled={isLoading}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading || !projectId}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Submit
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
