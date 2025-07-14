import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface WorkflowItem {
  id: string;
  title: string;
  stage: string;
  status: string;
  channel_name?: string;
  video_url?: string;
  video_id?: string;
  video_duration?: string;
  video_views?: number;
  video_published_at?: string;
  video_title?: string;
  strategic_value?: string;
  summary?: string;
  progress?: number;
  created_at: string;
  updated_at: string;
  time_in_stage: string;
  error_message?: string;
  // Additional fields for generated articles
  content?: string;
  excerpt?: string;
  word_count?: number;
  quality_score?: number;
  reading_time_minutes?: number;
  ai_enhancement?: boolean;
  workflow_stage?: string;
  full_article_generated_at?: string;
  final_approval_at?: string;
  published_at?: string;
}

interface WorkflowStats {
  awaiting_review: number;
  awaiting_final_approval: number;
  awaiting_banner_approval: number;
  full_generation: number;
  publishing_queue: number;
  published: number;
  total: number;
}

interface ContentWorkflowData {
  items: WorkflowItem[];
  stats: WorkflowStats;
  loading: boolean;
  error: string | null;
  lastUpdated: Date;
  refresh: () => void;
}

// Status mapping from database to workflow stages
const statusToStageMap: Record<string, string> = {
  // Article preview statuses
  'processing': 'awaiting_review',
  'pending': 'awaiting_review',
  'awaiting_review': 'awaiting_review',
  
  // Article statuses (for generated content)
  'queued': 'full_generation',
  'generating': 'full_generation', 
  'generating_full_article': 'full_generation',
  'ready': 'awaiting_final_approval', // Articles with content generated, ready for final approval
  'ready_for_review': 'awaiting_final_approval',
  'awaiting_final_approval': 'awaiting_final_approval',
  'approved': 'awaiting_banner_approval',
  'awaiting_banner_approval': 'awaiting_banner_approval',
  'queued_for_publishing': 'publishing_queue',
  'ready_to_publish': 'publishing_queue',
  'published': 'published'
};

export const useContentWorkflowData = (): ContentWorkflowData => {
  const { user } = useAuth();
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [stats, setStats] = useState<WorkflowStats>({
    awaiting_review: 0,
    awaiting_final_approval: 0,
    awaiting_banner_approval: 0,
    full_generation: 0,
    publishing_queue: 0,
    published: 0,
    total: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const calculateTimeInStage = (createdAt: string, updatedAt: string): string => {
    const created = new Date(createdAt);
    const updated = new Date(updatedAt);
    const now = new Date();
    
    // Use the more recent timestamp
    const referenceTime = updated > created ? updated : created;
    const diffMs = now.getTime() - referenceTime.getTime();
    
    const minutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  const fetchWorkflowData = useCallback(async () => {
    if (!user) {
      console.log('📊 Debug: No user found, cannot fetch workflow data');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log('📊 Debug: Fetching workflow data for user:', user.id);

      // Get customer ID for the current user
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        console.log('📊 Debug: No customer found for user:', user.id);
        throw new Error('Customer not found');
      }

      console.log('📊 Debug: Found customer:', customer.id);

      // Fetch both articles and article_previews data to create comprehensive workflow view
      const [{ data: articles, error: articlesError }, { data: articlePreviews, error: previewsError }] = await Promise.all([
        supabase
          .from('articles')
          .select(`
            id,
            title,
            content,
            excerpt,
            status,
            workflow_stage,
            channel_name,
            video_id,
            created_at,
            queued_for_generation_at,
            full_article_generated_at,
            final_approval_at,
            published_at,
            analytics_data
          `)
          .eq('customer_id', customer.id)
          .order('created_at', { ascending: false }),
        
        supabase
          .from('article_previews')
          .select(`
            id,
            suggested_title,
            status,
            channel_name,
            video_id,
            video_title,
            video_url,
            summary,
            strategic_value,
            video_duration,
            created_at,
            updated_at,
            generation_article_id
          `)
          .eq('user_id', user.id)
          .in('status', ['processing', 'pending', 'awaiting_review'])
          .is('approved_at', null)
          .is('moved_to_generation_at', null)
          .order('created_at', { ascending: false })
      ]);

      if (articlesError) throw articlesError;
      if (previewsError) throw previewsError;

      console.log('📊 Debug: Raw articles data:', articles);
      console.log('📊 Debug: Raw article previews data:', articlePreviews);
      console.log('📊 Debug: Articles count:', articles?.length || 0);
      console.log('📊 Debug: Article previews count:', articlePreviews?.length || 0);

      // Transform data to workflow items
      const workflowItems: WorkflowItem[] = [];

      // Process article previews (only for awaiting_review stage)
      articlePreviews?.forEach(preview => {
        if (preview.status === 'rejected') return; // Skip rejected previews
        
        // Map all non-rejected preview statuses to awaiting_review stage
        const stage = 'awaiting_review';
        const status = preview.status || 'pending';

        console.log('📊 Processing article preview:', {
          id: preview.id,
          title: preview.suggested_title,
          status: preview.status,
          stage: stage
        });

        workflowItems.push({
          id: preview.id,
          title: preview.suggested_title,
          stage,
          status,
          channel_name: preview.channel_name,
          video_url: preview.video_url,
          video_id: preview.video_id,
          video_title: preview.video_title,
          video_duration: preview.video_duration,
          summary: preview.summary,
          strategic_value: preview.strategic_value,
          created_at: preview.created_at,
          updated_at: preview.updated_at,
          time_in_stage: calculateTimeInStage(preview.created_at, preview.updated_at || preview.created_at)
        });
      });

      // Process articles (for generation, approval, and publishing stages)
      articles?.forEach(article => {
        if (!article.status) return; // Skip drafts without status
        
        // Determine stage based on workflow_stage first, then status
        let stage: string;
        
        if (article.workflow_stage) {
          stage = statusToStageMap[article.workflow_stage] || 'full_generation';
        } else {
          stage = statusToStageMap[article.status] || 'full_generation';
        }
        
        const analytics = (article.analytics_data as any) || {};
        
        // Determine updated timestamp based on stage
        let updatedAt = article.created_at;
        if (article.full_article_generated_at) updatedAt = article.full_article_generated_at;
        if (article.final_approval_at) updatedAt = article.final_approval_at;
        if (article.published_at) updatedAt = article.published_at;

        console.log('📊 Processing article:', {
          id: article.id,
          title: article.title,
          status: article.status,
          workflow_stage: article.workflow_stage,
          determined_stage: stage
        });

        workflowItems.push({
          id: article.id,
          title: article.title,
          stage,
          status: article.status,
          workflow_stage: article.workflow_stage,
          channel_name: article.channel_name,
          video_url: article.video_id ? `https://youtube.com/watch?v=${article.video_id}` : undefined,
          video_id: article.video_id,
          content: article.content,
          excerpt: article.excerpt,
          word_count: analytics.word_count as number,
          quality_score: analytics.quality_score as number,
          reading_time_minutes: analytics.reading_time_minutes as number,
          ai_enhancement: analytics.ai_enhancement as boolean,
          created_at: article.created_at,
          updated_at: updatedAt,
          full_article_generated_at: article.full_article_generated_at,
          final_approval_at: article.final_approval_at,
          published_at: article.published_at,
          time_in_stage: calculateTimeInStage(article.created_at, updatedAt)
        });
      });

      // Calculate stats
      const newStats: WorkflowStats = {
        awaiting_review: workflowItems.filter(item => item.stage === 'awaiting_review').length,
        awaiting_final_approval: workflowItems.filter(item => item.stage === 'awaiting_final_approval').length,
        awaiting_banner_approval: workflowItems.filter(item => item.stage === 'awaiting_banner_approval').length,
        full_generation: workflowItems.filter(item => item.stage === 'full_generation').length,
        publishing_queue: workflowItems.filter(item => item.stage === 'publishing_queue').length,
        published: workflowItems.filter(item => item.stage === 'published').length,
        total: workflowItems.length
      };

      console.log('📊 Debug: Final stats:', newStats);
      console.log('📊 Debug: StatusToStageMap:', statusToStageMap);
      console.log('📊 Debug: Workflow items by stage:', workflowItems.reduce((acc, item) => {
        acc[item.stage] = (acc[item.stage] || 0) + 1;
        return acc;
      }, {} as Record<string, number>));

      setItems(workflowItems);
      setStats(newStats);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching workflow data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch workflow data');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const refresh = useCallback(() => {
    fetchWorkflowData();
  }, [fetchWorkflowData]);

  // Initial fetch and real-time subscriptions
  useEffect(() => {
    fetchWorkflowData();
    
    if (!user) return;

    // Set up real-time subscriptions for both tables
    const articlesSubscription = supabase
      .channel('articles-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'articles' },
        () => {
          console.log('📊 Articles table changed, refreshing data');
          fetchWorkflowData();
        }
      )
      .subscribe();

    const previewsSubscription = supabase
      .channel('previews-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'article_previews' },
        () => {
          console.log('📊 Article previews table changed, refreshing data');
          fetchWorkflowData();
        }
      )
      .subscribe();

    // Optional: Auto-refresh every 30 seconds as fallback
    const interval = setInterval(fetchWorkflowData, 30000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(articlesSubscription);
      supabase.removeChannel(previewsSubscription);
    };
  }, [fetchWorkflowData, user]);

  return {
    items,
    stats,
    loading,
    error,
    lastUpdated,
    refresh
  };
};