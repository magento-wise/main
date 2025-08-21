import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ProcessingStatus {
  new_suggestions: boolean;
  generating_full_article: boolean;
  awaiting_final_approval: boolean; 
  publishing: boolean;
  published: boolean;
}

export const useBackgroundProcessingStatus = () => {
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>({
    new_suggestions: false,
    generating_full_article: false,
    awaiting_final_approval: false,
    publishing: false,
    published: false
  });

  const [lastActivity, setLastActivity] = useState<Record<string, number>>({});

  const checkProcessingStatus = async () => {
    try {
      // Check for recent video processing activity (last 5 minutes)
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      
      // Check for pending previews being processed
      const { data: recentPreviews } = await supabase
        .from('article_previews')
        .select('status, created_at')
        .eq('status', 'pending')
        .gte('created_at', fiveMinutesAgo);

      // Check for articles actively generating full content
      const { data: generatingFullArticles } = await supabase
        .from('articles')
        .select('workflow_stage, status')
        .eq('workflow_stage', 'generating_full_article')
        .in('status', ['pending', 'generating']);

      // Check for articles in other processing stages  
      const { data: otherProcessingArticles } = await supabase
        .from('articles')
        .select('workflow_stage, status')
        .in('workflow_stage', ['queued_for_generation', 'generating_banner', 'awaiting_final_approval'])
        .in('status', ['pending', 'generating']);

      // Check for articles in publishing queue
      const { data: publishingArticles } = await supabase
        .from('publishing_queue')
        .select('status')
        .eq('status', 'pending');

      // Check for banner generation activity
      const { data: generatingBanners } = await supabase
        .from('article_banners')
        .select('generation_status')
        .eq('generation_status', 'generating');

      setProcessingStatus({
        new_suggestions: (recentPreviews?.length || 0) > 0,
        generating_full_article: (generatingFullArticles?.length || 0) > 0,
        awaiting_final_approval: (otherProcessingArticles?.length || 0) > 0 || (generatingBanners?.length || 0) > 0,
        publishing: (publishingArticles?.length || 0) > 0,
        published: false // Published items don't need processing indicator
      });

      // Update last activity timestamps
      const now = Date.now();
      const newLastActivity = { ...lastActivity };
      
      if ((recentPreviews?.length || 0) > 0) newLastActivity.new_suggestions = now;
      if ((generatingFullArticles?.length || 0) > 0) newLastActivity.generating_full_article = now;
      if ((otherProcessingArticles?.length || 0) > 0 || (generatingBanners?.length || 0) > 0) newLastActivity.awaiting_final_approval = now;
      if ((publishingArticles?.length || 0) > 0) newLastActivity.publishing = now;
      
      setLastActivity(newLastActivity);

    } catch (error) {
      console.error('Error checking processing status:', error);
    }
  };

  useEffect(() => {
    // Initial check
    checkProcessingStatus();

    // Set up interval to check every 30 seconds
    const interval = setInterval(checkProcessingStatus, 30000);

    // Set up real-time subscriptions for immediate updates
    const subscriptions = [
      // Listen to article_previews changes
      supabase
        .channel('previews_processing')
        .on('postgres_changes', 
          { event: '*', schema: 'public', table: 'article_previews' },
          () => checkProcessingStatus()
        )
        .subscribe(),

      // Listen to articles changes  
      supabase
        .channel('articles_processing')
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'articles' },
          () => checkProcessingStatus()
        )
        .subscribe(),

      // Listen to publishing queue changes
      supabase
        .channel('publishing_processing')
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'publishing_queue' },
          () => checkProcessingStatus()
        )
        .subscribe(),

      // Listen to banner generation changes
      supabase
        .channel('banners_processing') 
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'article_banners' },
          () => checkProcessingStatus()
        )
        .subscribe()
    ];

    return () => {
      clearInterval(interval);
      subscriptions.forEach(sub => sub.unsubscribe());
    };
  }, [lastActivity]);

  return processingStatus;
};