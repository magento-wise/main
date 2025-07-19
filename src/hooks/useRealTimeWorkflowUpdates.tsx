import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UseRealTimeWorkflowUpdatesProps {
  customerId: string; // This is actually the user ID from the caller
  onUpdate: () => void;
}

export const useRealTimeWorkflowUpdates = ({ customerId: userId, onUpdate }: UseRealTimeWorkflowUpdatesProps) => {
  useEffect(() => {
    console.log('Setting up real-time workflow updates for user:', userId);

    // Listen for article workflow changes - need to get customer_id from user_id
    const articlesChannel = supabase
      .channel('article-workflow-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'articles'
          // Don't filter here, we'll filter in the callback based on user ownership
        },
        (payload: any) => {
          console.log('🔄 Article workflow updated:', payload);
          // Check if this article belongs to this user by checking customer relationship
          supabase
            .from('customers')
            .select('id')
            .eq('user_id', userId)
            .single()
            .then(({ data: customer }) => {
              if (customer && payload.new?.customer_id === customer.id) {
                onUpdate();
              }
            });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'article_previews',
          filter: `user_id=eq.${userId}`
        },
        (payload: any) => {
          console.log('🔄 Article preview changed:', payload);
          onUpdate();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'processing_events'
          // Don't filter here, we'll filter in the callback
        },
        (payload: any) => {
          console.log('🔄 Processing event:', payload);
          // Check if this event belongs to this user
          supabase
            .from('customers')
            .select('id')
            .eq('user_id', userId)
            .single()
            .then(({ data: customer }) => {
              if (customer && payload.new?.customer_id === customer.id) {
                // Only trigger update for completion events to avoid too many refreshes
                if (payload.new?.event_type?.includes('completed') || payload.new?.event_type?.includes('failed')) {
                  onUpdate();
                }
              }
            });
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
          table: 'publishing_queue'
          // Don't filter here, we'll filter in the callback
        },
        (payload: any) => {
          console.log('Publishing queue updated:', payload);
          // Check if this publishing item belongs to this user
          supabase
            .from('customers')
            .select('id')
            .eq('user_id', userId)
            .single()
            .then(({ data: customer }) => {
              if (customer && payload.new?.customer_id === customer.id) {
                onUpdate();
              }
            });
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up real-time subscriptions');
      supabase.removeChannel(articlesChannel);
      supabase.removeChannel(publishingChannel);
    };
  }, [userId, onUpdate]);
};