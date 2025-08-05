import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UseRealTimeWorkflowUpdatesProps {
  customerId: string; // This is actually the user ID from the caller
  onUpdate: () => void;
}

export const useRealTimeWorkflowUpdates = ({ customerId: userId, onUpdate }: UseRealTimeWorkflowUpdatesProps) => {
  useEffect(() => {
    if (!userId) {
      console.log('🔍 DEBUGGING: No user ID provided for real-time updates');
      return;
    }

    console.log('🔄 DEBUGGING: Setting up real-time subscriptions for user:', userId);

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
          console.log('🔔 DEBUGGING: Article workflow updated:', {
            eventType: payload.eventType,
            oldRecord: payload.old,
            newRecord: payload.new,
            timestamp: new Date().toISOString()
          });
          
          // Check if this article belongs to this user by checking customer relationship
          supabase
            .from('customers')
            .select('id')
            .eq('user_id', userId)
            .single()
            .then(({ data: customer }) => {
              if (customer && payload.new?.user_id === customer.user_id) {
                console.log('🔄 DEBUGGING: Article update belongs to user, triggering refresh');
                onUpdate();
              } else {
                console.log('🔍 DEBUGGING: Article update does not belong to user, ignoring');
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
          console.log('🔔 DEBUGGING: Article preview changed:', {
            eventType: payload.eventType,
            previewId: payload.new?.id || payload.old?.id,
            oldStatus: payload.old?.status,
            newStatus: payload.new?.status,
            oldGenerationArticleId: payload.old?.generation_article_id,
            newGenerationArticleId: payload.new?.generation_article_id,
            oldApprovedAt: payload.old?.approved_at,
            newApprovedAt: payload.new?.approved_at,
            timestamp: new Date().toISOString()
          });

          // CRITICAL: Check for successful approval and linking
          if (payload.eventType === 'UPDATE' && payload.old && payload.new) {
            const oldStatus = payload.old?.status;
            const newStatus = payload.new?.status;
            const oldArticleId = payload.old?.generation_article_id;
            const newArticleId = payload.new?.generation_article_id;
            
            // Success case: preview approved and linked to article
            if (oldStatus === 'pending' && newStatus === 'approved' && !oldArticleId && newArticleId) {
              console.log('✅ DEBUGGING: SUCCESSFUL APPROVAL & LINKING!', {
                previewId: payload.new?.id,
                linkedArticleId: newArticleId,
                timestamp: new Date().toISOString()
              });
            }
            
            // Error case: approval revert (should no longer happen)
            if (oldStatus === 'approved' && newStatus === 'pending') {
              console.error('🚨 DEBUGGING: CRITICAL - APPROVAL REVERT DETECTED!', {
                previewId: payload.new?.id,
                oldStatus,
                newStatus,
                oldApprovedAt: payload.old?.approved_at,
                newApprovedAt: payload.new?.approved_at,
                timestamp: new Date().toISOString(),
                payload: payload
              });
            }
          }

          console.log('🔄 DEBUGGING: Triggering onUpdate from preview change');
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
          console.log('🔔 DEBUGGING: Processing event:', {
            eventType: payload.eventType,
            newRecord: payload.new,
            timestamp: new Date().toISOString()
          });
          
          // Check if this event belongs to this user
          supabase
            .from('customers')
            .select('id')
            .eq('user_id', userId)
            .single()
            .then(({ data: customer }) => {
              if (customer && payload.new?.user_id === customer.user_id) {
                // Only trigger update for completion events to avoid too many refreshes
                if (payload.new?.event_type?.includes('completed') || payload.new?.event_type?.includes('failed')) {
                  console.log('🔄 DEBUGGING: Processing event belongs to user and is completion/failure, triggering refresh');
                  onUpdate();
                } else {
                  console.log('🔍 DEBUGGING: Processing event belongs to user but is not completion/failure, ignoring');
                }
              } else {
                console.log('🔍 DEBUGGING: Processing event does not belong to user, ignoring');
              }
            });
        }
      )
      .subscribe((status) => {
        console.log('📡 DEBUGGING: Article workflow subscription status:', status);
      });

    // Listen for article banner updates - important for UI updates  
    const articleBannersChannel = supabase
      .channel('article-banners-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'article_banners'
        },
        (payload: any) => {
          console.log('🔔 DEBUGGING: Article banner updated:', {
            eventType: payload.eventType,
            oldRecord: payload.old,
            newRecord: payload.new,
            generationStatus: payload.new?.generation_status,
            bannerUrl: payload.new?.banner_url,
            timestamp: new Date().toISOString()
          });
          
          // Always refresh on banner updates since they affect article display
          console.log('🔄 DEBUGGING: Banner update detected, triggering refresh');
          onUpdate();
        }
      )
      .subscribe((status) => {
        console.log('📡 DEBUGGING: Article banners subscription status:', status);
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
          console.log('🔔 DEBUGGING: Publishing queue updated:', {
            eventType: payload.eventType,
            newRecord: payload.new,
            oldRecord: payload.old,
            timestamp: new Date().toISOString()
          });
          
          // Check if this publishing item belongs to this user
          supabase
            .from('customers')
            .select('id')
            .eq('user_id', userId)
            .single()
            .then(({ data: customer }) => {
              if (customer && payload.new?.user_id === customer.user_id) {
                console.log('🔄 DEBUGGING: Publishing queue update belongs to user, triggering refresh');
                onUpdate();
              } else {
                console.log('🔍 DEBUGGING: Publishing queue update does not belong to user, ignoring');
              }
            });
        }
      )
      .subscribe((status) => {
        console.log('📡 DEBUGGING: Publishing queue subscription status:', status);
      });

    return () => {
      console.log('🔌 DEBUGGING: Cleaning up real-time subscriptions for user:', userId);
      supabase.removeChannel(articlesChannel);
      supabase.removeChannel(articleBannersChannel);
      supabase.removeChannel(publishingChannel);
    };
  }, [userId, onUpdate]);
};