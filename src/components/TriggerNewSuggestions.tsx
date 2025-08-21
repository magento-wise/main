import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Play, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Loader2,
  RefreshCw,
  Calendar,
  TrendingUp
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface TriggerResult {
  success: boolean;
  message: string;
  channelsProcessed?: number;
  newPreviews?: number;
  error?: string;
}

export const TriggerNewSuggestions: React.FC = () => {
  const { user } = useAuth();
  const [isTriggering, setIsTriggering] = useState(false);
  const [result, setResult] = useState<TriggerResult | null>(null);
  const [progress, setProgress] = useState(0);

  const triggerNewSuggestions = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to trigger new suggestions",
        variant: "destructive"
      });
      return;
    }

    setIsTriggering(true);
    setProgress(0);
    setResult(null);

    try {
      // Step 1: Reset channel monitoring dates
      setProgress(20);
      const { error: resetError } = await supabase
        .from('youtube_channels')
        .update({
          last_checked_at: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString(), // 31 days ago
          last_video_processed: null,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('active_status', true);

      if (resetError) {
        throw new Error(`Failed to reset channels: ${resetError.message}`);
      }

      // Step 2: Trigger the YouTube monitor
      setProgress(40);
      const { data: triggerData, error: triggerError } = await supabase.rpc(
        'trigger_youtube_monitor_manual'
      );

      if (triggerError) {
        throw new Error(`Failed to trigger monitor: ${triggerError.message}`);
      }

      // Step 3: Check for recent videos
      setProgress(60);
      const { data: checkData, error: checkError } = await supabase.rpc(
        'check_recent_videos_30_days'
      );

      if (checkError) {
        throw new Error(`Failed to check videos: ${checkError.message}`);
      }

      // Step 4: Get current previews count
      setProgress(80);
      const { data: previewsData, error: previewsError } = await supabase
        .from('article_previews')
        .select('id, status, created_at')
        .eq('user_id', user.id)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      if (previewsError) {
        throw new Error(`Failed to get previews: ${previewsError.message}`);
      }

      setProgress(100);

      const pendingPreviews = previewsData?.filter(p => p.status === 'pending').length || 0;
      const approvedPreviews = previewsData?.filter(p => p.status === 'approved').length || 0;

      setResult({
        success: true,
        message: 'New suggestions triggered successfully!',
        newPreviews: pendingPreviews + approvedPreviews
      });

      toast({
        title: "Success!",
        description: `Triggered new suggestions scan. Found ${pendingPreviews + approvedPreviews} previews from last 30 days.`,
      });

    } catch (error) {
      console.error('Error triggering new suggestions:', error);
      setResult({
        success: false,
        message: 'Failed to trigger new suggestions',
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to trigger new suggestions',
        variant: "destructive"
      });
    } finally {
      setIsTriggering(false);
      setProgress(0);
    }
  };

  const getStatusIcon = () => {
    if (isTriggering) return <Loader2 className="h-5 w-5 animate-spin" />;
    if (result?.success) return <CheckCircle className="h-5 w-5 text-green-500" />;
    if (result?.error) return <AlertTriangle className="h-5 w-5 text-red-500" />;
    return <Play className="h-5 w-5" />;
  };

  const getStatusColor = () => {
    if (isTriggering) return 'bg-blue-50 border-blue-200';
    if (result?.success) return 'bg-green-50 border-green-200';
    if (result?.error) return 'bg-red-50 border-red-200';
    return 'bg-gray-50 border-gray-200';
  };

  return (
    <Card className={`transition-all duration-300 ${getStatusColor()}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getStatusIcon()}
          Trigger New Suggestions (Last 30 Days)
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            This will scan all your YouTube channels for videos from the last 30 days and generate new article suggestions.
          </p>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Last 30 days of content</span>
          </div>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
            <span>Generate fresh article previews</span>
          </div>
        </div>

        {isTriggering && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Processing...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {result && (
          <Alert variant={result.success ? "default" : "destructive"}>
            <AlertDescription>
              {result.message}
              {result.newPreviews && (
                <div className="mt-2">
                  <Badge variant="secondary">
                    {result.newPreviews} previews found
                  </Badge>
                </div>
              )}
              {result.error && (
                <div className="mt-2 text-sm">
                  <strong>Error:</strong> {result.error}
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex gap-2">
          <Button
            onClick={triggerNewSuggestions}
            disabled={isTriggering}
            className="flex-1"
          >
            {isTriggering ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Triggering...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Trigger New Suggestions
              </>
            )}
          </Button>
          
          <Button
            variant="outline"
            onClick={() => {
              setResult(null);
              setProgress(0);
            }}
            disabled={isTriggering}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        <div className="text-xs text-muted-foreground">
          This process may take a few minutes to complete. New suggestions will appear in your dashboard once processing is finished.
        </div>
      </CardContent>
    </Card>
  );
};
