
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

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

interface QueueStatus {
  position: number;
  estimatedWaitTime: number;
  totalInQueue: number;
}

export const useProgressTracking = (articleId?: string, customerId?: string) => {
  const [events, setEvents] = useState<ProcessingEvent[]>([]);
  const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch progress events for a specific article
  const fetchArticleProgress = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('processing_events')
        .select('*')
        .eq('article_id', id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (err) {
      console.error('Error fetching article progress:', err);
      throw err;
    }
  };

  // Fetch queue status for customer
  const fetchQueueStatus = async (customerId: string) => {
    try {
      const { data, error } = await supabase
        .from('content_queue')
        .select('*')
        .eq('client_id', customerId)
        .eq('status', 'pending')
        .order('scheduled_for', { ascending: true });

      if (error) throw error;

      const totalInQueue = data?.length || 0;
      const position = data?.findIndex(item => item.client_id === customerId) + 1 || 0;
      const estimatedWaitTime = position * 5; // Rough estimate: 5 minutes per article

      return {
        position,
        estimatedWaitTime,
        totalInQueue
      };
    } catch (err) {
      console.error('Error fetching queue status:', err);
      throw err;
    }
  };

  // Add a new processing event
  const addProgressEvent = async (
    articleId: string,
    customerId: string,
    eventType: string,
    progressPercentage: number,
    estimatedCompletion?: string,
    eventData?: any
  ) => {
    try {
      const { data, error } = await supabase
        .from('processing_events')
        .insert({
          article_id: articleId,
          customer_id: customerId,
          event_type: eventType,
          progress_percentage: progressPercentage,
          estimated_completion: estimatedCompletion,
          event_data: eventData || {}
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (err) {
      console.error('Error adding progress event:', err);
      throw err;
    }
  };

  // Set up real-time subscription
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (articleId) {
          const progressData = await fetchArticleProgress(articleId);
          setEvents(progressData);
        }

        if (customerId) {
          const queueData = await fetchQueueStatus(customerId);
          setQueueStatus(queueData);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load progress data');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();

    // Set up real-time subscription for processing events
    const channel = supabase
      .channel('progress-tracking')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'processing_events',
          filter: articleId ? `article_id=eq.${articleId}` : undefined
        },
        (payload) => {
          const newEvent = payload.new as ProcessingEvent;
          setEvents(prev => [newEvent, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [articleId, customerId]);

  return {
    events,
    queueStatus,
    isLoading,
    error,
    addProgressEvent,
    refetch: () => {
      if (articleId || customerId) {
        setIsLoading(true);
        const loadData = async () => {
          try {
            if (articleId) {
              const progressData = await fetchArticleProgress(articleId);
              setEvents(progressData);
            }
            if (customerId) {
              const queueData = await fetchQueueStatus(customerId);
              setQueueStatus(queueData);
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to refresh data');
          } finally {
            setIsLoading(false);
          }
        };
        loadData();
      }
    }
  };
};
