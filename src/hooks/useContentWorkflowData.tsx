import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useRealTimeWorkflowUpdates } from './useRealTimeWorkflowUpdates';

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
  featured_image_url?: string;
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
  processing: number;
  awaiting_final_approval: number;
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
  // Article preview statuses - all go to processing stage
  'processing': 'processing',
  'pending': 'processing',
  'awaiting_review': 'processing',
  
  // Article statuses (for generated content) - also go to processing stage
  'queued': 'processing',
  'generating': 'processing', 
  'generating_full_article': 'processing',
  'ready': 'awaiting_final_approval', // Articles with content generated, ready for final approval
  'ready_for_review': 'awaiting_final_approval',
  'awaiting_final_approval': 'awaiting_final_approval',
  'approved': 'awaiting_final_approval', // When user approves article, banner will be generated automatically
  'awaiting_banner_approval': 'awaiting_final_approval', // Combined with final approval
  'queued_for_publishing': 'publishing_queue',
  'ready_to_publish': 'publishing_queue',
  'published': 'published'
};

export const useContentWorkflowData = (): ContentWorkflowData => {
  const { user } = useAuth();
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [stats, setStats] = useState<WorkflowStats>({
    processing: 0,
    awaiting_final_approval: 0,
    publishing_queue: 0,
    published: 0,
    total: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  
  // Debounce timer ref
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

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
      console.log('📊 DEBUG: Starting fetchWorkflowData...');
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
            featured_image_url,
            created_at,
            queued_for_generation_at,
            full_article_generated_at,
            final_approval_at,
            published_at,
            analytics_data
          `)
          .eq('customer_id', customer.id)
          .not('status', 'in', '(rejected)')
          .not('workflow_stage', 'in', '(rejected)')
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
        
        // Map all non-rejected preview statuses to processing stage
        const stage = 'processing';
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
        
        // Determine stage based on workflow_stage and content presence
        let stage: string;
        
        if (article.workflow_stage) {
          // Use workflow_stage as primary determinant for stage mapping
          if (article.workflow_stage === 'queued_for_generation' && article.content) {
            // Content exists but workflow_stage hasn't been updated yet - move to final approval
            stage = 'awaiting_final_approval';
          } else if (article.workflow_stage === 'awaiting_final_approval') {
            stage = 'awaiting_final_approval';
          } else if (article.workflow_stage === 'awaiting_banner_approval') {
            stage = 'awaiting_banner_approval'; // Keep articles in banner approval stage
          } else if (article.workflow_stage === 'generating_banner') {
            stage = 'generating_banner'; // Show generating banner status
          } else if (article.workflow_stage === 'publishing' || article.workflow_stage === 'queued_for_publishing') {
            stage = 'publishing_queue';
          } else if (article.workflow_stage === 'published') {
            stage = 'published';
          } else {
            // Default mapping for other workflow stages
            stage = statusToStageMap[article.workflow_stage] || 'processing';
          }
        } else {
          // Fallback to status-based mapping
          stage = statusToStageMap[article.status] || 'processing';
        }
        
        const analytics = (article.analytics_data as any) || {};
        
        // Determine updated timestamp based on stage progression
        let updatedAt = article.created_at;
        if (article.full_article_generated_at) updatedAt = article.full_article_generated_at;
        if (article.final_approval_at) updatedAt = article.final_approval_at;
        if (article.published_at) updatedAt = article.published_at;

        console.log('📊 Processing article:', {
          id: article.id,
          title: article.title,
          status: article.status,
          workflow_stage: article.workflow_stage,
          has_content: !!article.content,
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
          featured_image_url: article.featured_image_url,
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
        processing: workflowItems.filter(item => item.stage === 'processing').length,
        awaiting_final_approval: workflowItems.filter(item => item.stage === 'awaiting_final_approval').length,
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

      console.log('📊 DEBUG: Setting items and stats, about to trigger re-render');
      setItems(workflowItems);
      setStats(newStats);
      setLastUpdated(new Date());
      console.log('📊 DEBUG: Re-render triggered successfully');
    } catch (err) {
      console.error('📊 DEBUG: Error in fetchWorkflowData:', err);
      console.error('📊 DEBUG: Error details:', {
        error: err instanceof Error ? err.message : err,
        stack: err instanceof Error ? err.stack : undefined
      });
      setError(err instanceof Error ? err.message : 'Failed to fetch workflow data');
    } finally {
      console.log('📊 DEBUG: fetchWorkflowData completed');
      setLoading(false);
    }
  }, [user]);

  // Debounced refresh function
  const debouncedRefresh = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      fetchWorkflowData();
    }, 300); // 300ms debounce
  }, [fetchWorkflowData]);

  const refresh = useCallback(() => {
    fetchWorkflowData();
  }, [fetchWorkflowData]);

  // Set up real-time updates for workflow processing
  useRealTimeWorkflowUpdates({
    customerId: user?.id || '',
    onUpdate: debouncedRefresh
  });

  // Initial fetch and real-time subscriptions
  useEffect(() => {
    fetchWorkflowData();
    
    if (!user) return;

    // Set up real-time subscriptions for both tables
    const articlesSubscription = supabase
      .channel('articles-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'articles' },
        (payload) => {
          console.log('📊 Articles table changed:', payload.eventType);
          // Only refresh if this is a meaningful change
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            debouncedRefresh();
          }
        }
      )
      .subscribe();

    const previewsSubscription = supabase
      .channel('previews-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'article_previews' },
        (payload) => {
          console.log('📊 Article previews table changed:', payload.eventType);
          // Only refresh if this is a meaningful change
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            debouncedRefresh();
          }
        }
      )
      .subscribe();

    // Reduce auto-refresh frequency to reduce load
    const interval = setInterval(fetchWorkflowData, 60000); // 1 minute instead of 30 seconds

    return () => {
      clearInterval(interval);
      supabase.removeChannel(articlesSubscription);
      supabase.removeChannel(previewsSubscription);
      
      // Clean up debounce timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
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