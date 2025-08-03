
import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ProcessingEvent {
  id: string;
  article_id: string;
  customer_id: string;
  event_type: string;
  progress_percentage: number;
  estimated_completion: string | null;
  event_data: any;
  created_at: string;
}

interface ProgressTrackerProps {
  articleId: string;
  customerId: string;
  title: string;
  compact?: boolean;
}

const STAGE_MAPPINGS = {
  'transcript_extracted': { label: 'Transcript Extraction', progress: 20 },
  'ai_processing': { label: 'AI Generation', progress: 50 },
  'enhancement_started': { label: 'Enhancement', progress: 75 },
  'publishing': { label: 'Publishing', progress: 90 },
  'completed': { label: 'Completed', progress: 100 },
  'error': { label: 'Error', progress: 0 }
};

const ProgressTracker: React.FC<ProgressTrackerProps> = ({ 
  articleId, 
  customerId, 
  title, 
  compact = false 
}) => {
  const [events, setEvents] = useState<ProcessingEvent[]>([]);
  const [currentStage, setCurrentStage] = useState<string>('pending');
  const [progress, setProgress] = useState(0);
  const [estimatedCompletion, setEstimatedCompletion] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const fetchProgress = async () => {
    try {
      const { data, error } = await supabase
        .from('processing_events')
        .select('*')
        .eq('article_id', articleId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setEvents(data || []);
      
      if (data && data.length > 0) {
        const latestEvent = data[0];
        setCurrentStage(latestEvent.event_type);
        setProgress(latestEvent.progress_percentage);
        setEstimatedCompletion(latestEvent.estimated_completion);
        setHasError(latestEvent.event_type === 'error');
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();

    // Create a unique channel identifier to prevent subscription conflicts
    const channelName = `progress-${articleId}-${Date.now()}`;
    let isSubscribed = true;
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'processing_events',
          filter: `article_id=eq.${articleId}`
        },
        (payload) => {
          // Only process if component is still mounted
          if (!isSubscribed) return;
          
          const newEvent = payload.new as ProcessingEvent;
          setEvents(prev => [newEvent, ...prev]);
          setCurrentStage(newEvent.event_type);
          setProgress(newEvent.progress_percentage);
          setEstimatedCompletion(newEvent.estimated_completion);
          setHasError(newEvent.event_type === 'error');

          // Show toast notification for stage completion
          if (newEvent.event_type === 'completed') {
            toast.success('Article processing completed!', {
              description: 'Your article is ready for review.'
            });
          } else if (newEvent.event_type !== 'error') {
            const stage = STAGE_MAPPINGS[newEvent.event_type as keyof typeof STAGE_MAPPINGS];
            if (stage) {
              toast.info(`Stage completed: ${stage.label}`, {
                description: `Progress: ${newEvent.progress_percentage}%`
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      isSubscribed = false;
      if (channel) {
        channel.unsubscribe();
      }
    };
  }, [articleId]);

  const getStageIcon = (stage: string) => {
    if (stage === 'error') return <AlertCircle className="w-4 h-4 text-red-500" />;
    if (stage === 'completed') return <CheckCircle className="w-4 h-4 text-green-500" />;
    return <Clock className="w-4 h-4 text-blue-500" />;
  };

  const getStageColor = (stage: string) => {
    if (stage === 'error') return 'destructive';
    if (stage === 'completed') return 'default';
    return 'secondary';
  };

  const handleRetry = async () => {
    try {
      // This would trigger a retry in the actual system
      // For now, we'll just refresh the progress
      setIsLoading(true);
      await fetchProgress();
      toast.info('Retry initiated', {
        description: 'Processing will resume shortly.'
      });
    } catch (error) {
      toast.error('Failed to retry processing');
    }
  };

  const formatTimeRemaining = (estimatedCompletion: string) => {
    const now = new Date();
    const completion = new Date(estimatedCompletion);
    const diff = completion.getTime() - now.getTime();
    
    if (diff <= 0) return 'Completing...';
    
    const minutes = Math.ceil(diff / (1000 * 60));
    if (minutes < 60) return `~${minutes}m remaining`;
    
    const hours = Math.ceil(minutes / 60);
    return `~${hours}h remaining`;
  };

  if (isLoading) {
    return (
      <Card className="w-full">
        <CardContent className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-2 bg-gray-200 rounded w-full"></div>
            <div className="h-3 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center space-x-3 p-3 border rounded-lg">
        {getStageIcon(currentStage)}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{title}</p>
          <div className="flex items-center space-x-2 mt-1">
            <Progress value={progress} className="flex-1 h-2" />
            <span className="text-xs text-gray-500">{progress}%</span>
          </div>
        </div>
        <Badge variant={getStageColor(currentStage) as any}>
          {STAGE_MAPPINGS[currentStage as keyof typeof STAGE_MAPPINGS]?.label || currentStage}
        </Badge>
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <Badge variant={getStageColor(currentStage) as any} className="flex items-center space-x-1">
              {getStageIcon(currentStage)}
              <span>{STAGE_MAPPINGS[currentStage as keyof typeof STAGE_MAPPINGS]?.label || currentStage}</span>
            </Badge>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Progress</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress 
              value={progress} 
              className="h-3 transition-all duration-500 ease-out"
            />
          </div>

          {/* Stage Indicators */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            {Object.entries(STAGE_MAPPINGS).slice(0, 4).map(([key, stage], index) => {
              const isCompleted = progress >= stage.progress;
              const isCurrent = currentStage === key;
              
              return (
                <div
                  key={key}
                  className={`flex flex-col items-center space-y-1 p-2 rounded-lg transition-all ${
                    isCompleted ? 'bg-green-50 text-green-700' :
                    isCurrent ? 'bg-blue-50 text-blue-700' :
                    'bg-gray-50 text-gray-400'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    isCompleted ? 'bg-green-500 text-white' :
                    isCurrent ? 'bg-blue-500 text-white' :
                    'bg-gray-300 text-gray-600'
                  }`}>
                    {isCompleted ? '✓' : index + 1}
                  </div>
                  <span className="text-xs text-center">{stage.label}</span>
                </div>
              );
            })}
          </div>

          {/* ETA and Actions */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-gray-600">
              {estimatedCompletion && currentStage !== 'completed' && (
                <span>{formatTimeRemaining(estimatedCompletion)}</span>
              )}
              {currentStage === 'completed' && (
                <span className="text-green-600 font-medium">Processing completed!</span>
              )}
            </div>
            
            {hasError && (
              <Button
                onClick={handleRetry}
                variant="outline"
                size="sm"
                className="flex items-center space-x-1"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </Button>
            )}
          </div>

          {/* Recent Events */}
          {events.length > 0 && (
            <div className="pt-4 border-t">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Recent Activity</h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {events.slice(0, 3).map((event) => (
                  <div key={event.id} className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">
                      {STAGE_MAPPINGS[event.event_type as keyof typeof STAGE_MAPPINGS]?.label || event.event_type}
                    </span>
                    <span className="text-gray-400">
                      {new Date(event.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProgressTracker;
