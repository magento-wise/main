import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  Square, 
  Play, 
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface EmergencyStopButtonProps {
  isPaused: boolean;
  onTogglePause: (paused: boolean) => void;
  disabled?: boolean;
}

export const EmergencyStopButton: React.FC<EmergencyStopButtonProps> = ({
  isPaused,
  onTogglePause,
  disabled = false
}) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleEmergencyStop = async () => {
    setIsLoading(true);
    try {
      // Update all articles with status 'ready', 'scheduled', or 'publishing' to 'paused'
      const { error } = await supabase
        .from('articles')
        .update({ 
          workflow_stage: 'paused',
          updated_at: new Date().toISOString()
        })
        .in('workflow_stage', ['publishing', 'queued_for_publishing']);

      if (error) throw error;

      onTogglePause(true);
      toast({
        title: "Publishing Paused",
        description: "All publishing activities have been stopped. You can resume when ready.",
      });
    } catch (error) {
      console.error('Error pausing publishing:', error);
      toast({
        title: "Error",
        description: "Failed to pause publishing. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResumePublishing = async () => {
    setIsLoading(true);
    try {
      // Restore all paused articles to 'queued_for_publishing'
      const { error } = await supabase
        .from('articles')
        .update({ 
          workflow_stage: 'queued_for_publishing',
          updated_at: new Date().toISOString()
        })
        .eq('workflow_stage', 'paused');

      if (error) throw error;

      onTogglePause(false);
      toast({
        title: "Publishing Resumed",
        description: "All paused articles are now ready for publishing.",
      });
    } catch (error) {
      console.error('Error resuming publishing:', error);
      toast({
        title: "Error",
        description: "Failed to resume publishing. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isPaused) {
    return (
      <div className="flex items-center gap-2">
        <Alert className="border-green-500/20 bg-green-500/10 text-green-400">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            Publishing is paused. Resume when you're ready.
          </AlertDescription>
        </Alert>
        
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              disabled={disabled || isLoading}
              className="h-8 px-3 border-green-500/50 text-green-400 hover:bg-green-500/10"
            >
              {isLoading ? (
                <div className="w-3 h-3 border-2 border-green-400 border-t-transparent rounded-full animate-spin mr-1" />
              ) : (
                <Play className="w-3 h-3 mr-1" />
              )}
              Resume Publishing
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Resume Publishing</AlertDialogTitle>
              <AlertDialogDescription>
                This will restore all paused articles to their previous state and allow publishing to continue.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleResumePublishing}>
                Resume Publishing
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || isLoading}
          className="h-8 px-3 border-red-500/50 text-red-400 hover:bg-red-500/10"
        >
          {isLoading ? (
            <div className="w-3 h-3 border-2 border-red-400 border-t-transparent rounded-full animate-spin mr-1" />
          ) : (
            <Square className="w-3 h-3 mr-1" />
          )}
          Stop Publishing
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Emergency Stop Publishing</AlertDialogTitle>
          <AlertDialogDescription>
            This will pause all publishing activities immediately. All articles with status "Ready", "Scheduled", or "Publishing" will be paused. You can resume publishing later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleEmergencyStop} className="bg-red-500 hover:bg-red-600">
            Stop All Publishing
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}; 