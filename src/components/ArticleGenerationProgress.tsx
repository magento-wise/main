import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Zap, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

interface ProgressEvent {
  id: string;
  event_type: string;
  progress_percentage: number;
  event_data: {
    status?: string;
    word_count?: number;
    article_id?: string;
  } | null;
  created_at: string;
}

interface ArticleGenerationProgressProps {
  articleId: string;
  customerId: string;
  onComplete?: (articleId: string) => void;
}

const ArticleGenerationProgress: React.FC<ArticleGenerationProgressProps> = ({
  articleId,
  customerId,
  onComplete
}) => {
  const [progress, setProgress] = useState(0);
  const [currentStatus, setCurrentStatus] = useState('Initializing...');
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startTime] = useState(new Date());
  const [estimatedTimeLeft, setEstimatedTimeLeft] = useState<number | null>(null);

  useEffect(() => {
    let subscription: any;

    const subscribeToProgress = () => {
      subscription = supabase
        .channel(`article-generation-${articleId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'processing_events',
            filter: `article_id=eq.${articleId}`
          },
          (payload) => {
            const event = payload.new as ProgressEvent;
            console.log('Progress update received:', event);
            
            setProgress(event.progress_percentage);
            const eventData = event.event_data as { status?: string; word_count?: number; article_id?: string } | null;
            setCurrentStatus(eventData?.status || 'Processing...');
            
            if (event.event_type === 'article_generation_completed') {
              setIsComplete(true);
              if (onComplete) {
                onComplete(articleId);
              }
            }

            // Calculate estimated time left based on progress
            if (event.progress_percentage > 0 && event.progress_percentage < 100) {
              const elapsed = Date.now() - startTime.getTime();
              const estimatedTotal = (elapsed / event.progress_percentage) * 100;
              const timeLeft = Math.max(0, estimatedTotal - elapsed);
              setEstimatedTimeLeft(Math.round(timeLeft / 1000)); // Convert to seconds
            }
          }
        )
        .subscribe();

      // Also fetch initial progress if any exists
      fetchInitialProgress();
    };

    const fetchInitialProgress = async () => {
      try {
        const { data: events, error } = await supabase
          .from('processing_events')
          .select('*')
          .eq('article_id', articleId)
          .order('created_at', { ascending: false })
          .limit(1);

        if (error) throw error;

        if (events && events.length > 0) {
          const latestEvent = events[0];
          setProgress(latestEvent.progress_percentage);
          const eventData = latestEvent.event_data as { status?: string; word_count?: number; article_id?: string } | null;
          setCurrentStatus(eventData?.status || 'Processing...');
          
          if (latestEvent.event_type === 'article_generation_completed') {
            setIsComplete(true);
          }
        }
      } catch (error) {
        console.error('Error fetching initial progress:', error);
        setError('Failed to load progress information');
      }
    };

    subscribeToProgress();

    return () => {
      if (subscription) {
        supabase.removeChannel(subscription);
      }
    };
  }, [articleId, onComplete, startTime]);

  // Update estimated time countdown
  useEffect(() => {
    if (estimatedTimeLeft !== null && estimatedTimeLeft > 0) {
      const timer = setInterval(() => {
        setEstimatedTimeLeft(prev => prev ? Math.max(0, prev - 1) : null);
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [estimatedTimeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (error) {
    return (
      <div className="flex items-center gap-2 text-red-400">
        <AlertCircle className="w-4 h-4" />
        <span className="text-sm">{error}</span>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="flex items-center gap-2 text-green-400">
        <CheckCircle2 className="w-4 h-4" />
        <span className="text-sm font-medium">Generation Complete!</span>
        <Badge variant="outline" className="text-green-400 border-green-400 bg-green-900/30">
          Ready for Review
        </Badge>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Zap className="w-4 h-4 text-amber-400 animate-pulse" />
        <span className="text-sm font-medium text-amber-400">Generating Article</span>
        <Badge variant="outline" className="text-amber-400 border-amber-400 bg-amber-900/30">
          {progress}%
        </Badge>
      </div>
      
      <Progress 
        value={progress} 
        className="w-full h-2"
      />
      
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{currentStatus}</span>
        {estimatedTimeLeft !== null && estimatedTimeLeft > 0 && (
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>~{formatTime(estimatedTimeLeft)} remaining</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArticleGenerationProgress;