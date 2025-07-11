import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface WorkflowItem {
  id: string;
  title: string;
  status: string;
  stage: 'processing_queue' | 'awaiting_review' | 'banner_approval' | 'full_generation' | 'final_approval' | 'publishing_queue' | 'published';
  created_at: string;
  updated_at?: string;
  channel_name?: string;
  video_id?: string;
  video_url?: string;
  video_duration?: string;
  video_views?: number;
  video_published_at?: string;
  strategic_value?: string;
  summary?: string;
  progress?: number;
  time_in_stage?: string;
  priority?: number;
  error_message?: string;
}

export interface WorkflowStats {
  processing_queue: number;
  awaiting_review: number;
  banner_approval: number;
  full_generation: number;
  final_approval: number;
  publishing_queue: number;
  published: number;
  total: number;
}

export const useContentWorkflowData = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [stats, setStats] = useState<WorkflowStats>({
    processing_queue: 0,
    awaiting_review: 0,
    banner_approval: 0,
    full_generation: 0,
    final_approval: 0,
    publishing_queue: 0,
    published: 0,
    total: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Calculate time in stage
  const calculateTimeInStage = (createdAt: string, updatedAt?: string) => {
    const startTime = new Date(updatedAt || createdAt);
    const now = new Date();
    const diffMs = now.getTime() - startTime.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays}d ${diffHours % 24}h`;
    } else if (diffHours > 0) {
      return `${diffHours}h`;
    } else {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return `${diffMins}m`;
    }
  };

  const fetchWorkflowData = async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      // Get customer ID
      const { data: customerData } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customerData) {
        throw new Error('Customer data not found');
      }

      const customerId = customerData.id;
      const allItems: WorkflowItem[] = [];

      // 1. Processing Queue - Use article_previews with status "processing"
      const { data: queueItems } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'processing');

      if (queueItems) {
        queueItems.forEach(item => {
          allItems.push({
            id: item.id,
            title: item.video_title || item.suggested_title || 'Processing Video',
            status: 'processing',
            stage: 'processing_queue',
            created_at: item.created_at,
            updated_at: item.updated_at,
            channel_name: item.channel_name,
            video_id: item.video_id,
            video_url: item.video_url,
            time_in_stage: calculateTimeInStage(item.created_at, item.updated_at)
          });
        });
      }

      // 2. Awaiting Review - status: "pending"
      const { data: previewItems } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'pending');

      if (previewItems) {
        previewItems.forEach(item => {
          allItems.push({
            id: item.id,
            title: item.suggested_title,
            status: 'preview_ready',
            stage: 'awaiting_review',
            created_at: item.created_at,
            updated_at: item.updated_at,
            channel_name: item.channel_name,
            video_id: item.video_id,
            video_url: item.video_url,
            video_duration: item.video_duration,
            strategic_value: item.strategic_value,
            summary: item.summary,
            time_in_stage: calculateTimeInStage(item.created_at, item.updated_at)
          });
        });
      }

      // 3. Banner Approval - status: "awaiting_banner"
      const { data: bannerItems } = await supabase
        .from('article_banners')
        .select('*, articles(title)')
        .eq('user_id', user.id)
        .in('generation_status', ['pending', 'processing']);

      if (bannerItems) {
        bannerItems.forEach(item => {
          allItems.push({
            id: item.id,
            title: item.articles?.title || 'Banner Generation',
            status: 'awaiting_banner',
            stage: 'banner_approval',
            created_at: item.created_at,
            updated_at: item.updated_at,
            time_in_stage: calculateTimeInStage(item.created_at, item.updated_at),
            error_message: item.error_message
          });
        });
      }

      // 4. Full Article Generation - Articles that are being generated
      const { data: generationItems } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .eq('workflow_stage', 'queued_for_generation');

      if (generationItems) {
        generationItems.forEach(item => {
          // Calculate progress based on the time since queuing
          const queuedTime = new Date(item.queued_for_generation_at || item.created_at);
          const now = new Date();
          const elapsedMinutes = (now.getTime() - queuedTime.getTime()) / (1000 * 60);
          const estimatedTotalTime = 10; // 10 minutes for full generation
          const progress = Math.min(95, Math.floor((elapsedMinutes / estimatedTotalTime) * 100));
          
          allItems.push({
            id: item.id,
            title: item.title,
            status: 'generating_full_article',
            stage: 'full_generation',
            created_at: item.created_at,
            updated_at: item.queued_for_generation_at,
            channel_name: item.channel_name,
            video_id: item.video_id,
            progress: progress,
            time_in_stage: calculateTimeInStage(item.created_at, item.queued_for_generation_at)
          });
        });
      }

      // 5. Final Approval - status: "article_ready"
      const { data: approvalItems } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .eq('workflow_stage', 'awaiting_final_approval');

      if (approvalItems) {
        approvalItems.forEach(item => {
          allItems.push({
            id: item.id,
            title: item.title,
            status: 'article_ready',
            stage: 'final_approval',
            created_at: item.created_at,
            updated_at: item.full_article_generated_at,
            channel_name: item.channel_name,
            video_id: item.video_id,
            time_in_stage: calculateTimeInStage(item.created_at, item.full_article_generated_at)
          });
        });
      }

      // 6. Publishing Queue - Use articles with workflow_stage "queued_for_publishing"
      const { data: publishingItems } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .eq('workflow_stage', 'queued_for_publishing');

      if (publishingItems) {
        publishingItems.forEach(item => {
          allItems.push({
            id: item.id,
            title: item.title,
            status: 'ready_to_publish',
            stage: 'publishing_queue',
            created_at: item.created_at,
            updated_at: item.final_approval_at,
            channel_name: item.channel_name,
            video_id: item.video_id,
            time_in_stage: calculateTimeInStage(item.created_at, item.final_approval_at)
          });
        });
      }

      // 7. Published Articles - status: "published"
      const { data: publishedItems } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(20); // Only show recent published articles

      if (publishedItems) {
        publishedItems.forEach(item => {
          allItems.push({
            id: item.id,
            title: item.title,
            status: 'published',
            stage: 'published',
            created_at: item.created_at,
            updated_at: item.published_at,
            channel_name: item.channel_name,
            video_id: item.video_id,
            time_in_stage: calculateTimeInStage(item.published_at || item.created_at)
          });
        });
      }

      // Calculate stats
      const newStats = allItems.reduce((acc, item) => {
        acc[item.stage]++;
        acc.total++;
        return acc;
      }, {
        processing_queue: 0,
        awaiting_review: 0,
        banner_approval: 0,
        full_generation: 0,
        final_approval: 0,
        publishing_queue: 0,
        published: 0,
        total: 0
      });

      setItems(allItems);
      setStats(newStats);
      setLastUpdated(new Date());

    } catch (err) {
      console.error('Error fetching workflow data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch workflow data');
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchWorkflowData();
  }, [user]);

  // Set up 15-second auto-refresh interval
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      fetchWorkflowData();
    }, 15000); // 15 seconds

    return () => clearInterval(interval);
  }, [user]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    const channels = supabase
      .channel('workflow-updates')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'article_previews' }, 
        () => fetchWorkflowData()
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'article_banners' }, 
        () => fetchWorkflowData()
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'articles' }, 
        () => fetchWorkflowData()
      )
      .subscribe();

    return () => {
      channels.unsubscribe();
    };
  }, [user]);

  return {
    items,
    stats,
    loading,
    error,
    lastUpdated,
    refresh: fetchWorkflowData
  };
};