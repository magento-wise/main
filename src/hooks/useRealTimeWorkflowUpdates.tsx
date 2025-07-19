import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UseRealTimeWorkflowUpdatesProps {
  customerId: string;
  onUpdate: () => void;
}

export const useRealTimeWorkflowUpdates = ({ customerId, onUpdate }: UseRealTimeWorkflowUpdatesProps) => {
  useEffect(() => {
    console.log('Setting up real-time workflow updates for customer:', customerId);

    // Listen for article workflow changes
    const articlesChannel = supabase
      .channel('article-workflow-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'articles',
          filter: `customer_id=eq.${customerId}`
        },
        (payload) => {
          console.log('🔄 Article workflow updated:', payload);
          onUpdate();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'article_previews',
          filter: `user_id=eq.${customerId}`
        },
        (payload) => {
          console.log('🔄 Article preview changed:', payload);
          onUpdate();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'processing_events',
          filter: `customer_id=eq.${customerId}`
        },
        (payload) => {
          console.log('🔄 Processing event:', payload);
          // Only trigger update for completion events to avoid too many refreshes
          if (payload.new.event_type?.includes('completed') || payload.new.event_type?.includes('failed')) {
            onUpdate();
          }
        }
      )
      .subscribe((status) => {
        console.log('🔄 Real-time subscription status:', status);
      });

    // Listen for publishing queue changes
    const publishingChannel = supabase
      .channel('publishing-queue-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'publishing_queue',
          filter: `customer_id=eq.${customerId}`
        },
        (payload) => {
          console.log('Publishing queue updated:', payload);
          onUpdate();
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up real-time subscriptions');
      supabase.removeChannel(articlesChannel);
      supabase.removeChannel(publishingChannel);
    };
  }, [customerId, onUpdate]);
};