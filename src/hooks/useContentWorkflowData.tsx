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
  awaiting_banner_approval: number;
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

// Clear and simple workflow stage mapping
const getWorkflowStage = (article: any): string => {
  // If no workflow_stage is set, determine from content and timestamps
  if (!article.workflow_stage) {
    if (article.content && article.full_article_generated_at) {
      return 'awaiting_final_approval';
    }
    return 'processing';
  }

  // Direct mapping of workflow_stage to display stages
  switch (article.workflow_stage) {
    case 'queued_for_generation':
    case 'generating_full_article':
      return 'processing';
    
    case 'awaiting_final_approval':
      return 'awaiting_final_approval';
    
    case 'awaiting_banner_approval':
    case 'generating_banner':
      return 'awaiting_banner_approval';
    
    case 'publishing':
    case 'queued_for_publishing':
      return 'publishing_queue';
    
    case 'published':
      return 'published';
    
    default:
      // If content exists but stage is unclear, assume awaiting approval
      if (article.content && article.full_article_generated_at) {
        return 'awaiting_final_approval';
      }
      return 'processing';
  }
};

export const useContentWorkflowData = (): ContentWorkflowData => {
  const { user } = useAuth();
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [stats, setStats] = useState<WorkflowStats>({
    processing: 0,
    awaiting_final_approval: 0,
    awaiting_banner_approval: 0,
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
      console.log('🔍 DEBUGGING: No user found, cannot fetch workflow data');
      return;
    }

    try {
      console.log('📊 DEBUGGING: Starting fetchWorkflowData for user:', user.id);
      setLoading(true);
      setError(null);

      // Get customer ID for the current user
      console.log('🔍 DEBUGGING: Fetching customer data...');
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) {
        console.error('❌ DEBUGGING: Customer fetch error:', customerError);
        throw customerError;
      }

      if (!customer) {
        console.error('❌ DEBUGGING: No customer found for user:', user.id);
        throw new Error('Customer not found');
      }

      console.log('✅ DEBUGGING: Found customer:', customer.id);

      // Fetch articles and article_previews with clear separation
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
          .not('status', 'eq', 'rejected')
          .not('workflow_stage', 'eq', 'rejected')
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
           .eq('status', 'pending')  // ONLY pending previews for Processing stage
           .is('generation_article_id', null)  // Not yet linked to an article
           .order('created_at', { ascending: false })
      ]);

      if (articlesError) {
        console.error('❌ DEBUGGING: Articles fetch error:', articlesError);
        throw articlesError;
      }
      if (previewsError) {
        console.error('❌ DEBUGGING: Previews fetch error:', previewsError);
        throw previewsError;
      }

      console.log('📊 DEBUGGING: Raw data fetched:', {
        articles: articles?.length || 0,
        previews: articlePreviews?.length || 0,
        articlesData: articles?.map(a => ({ id: a.id, title: a.title, workflow_stage: a.workflow_stage, status: a.status })) || [],
        previewsData: articlePreviews?.map(p => ({ id: p.id, title: p.suggested_title, status: p.status, generation_article_id: p.generation_article_id })) || []
      });

      // Verify that we have ONLY pending previews with no article links
      const invalidPreviews = articlePreviews?.filter(p => p.status !== 'pending' || p.generation_article_id !== null) || [];
      if (invalidPreviews.length > 0) {
        console.warn('⚠️ DEBUGGING: Found invalid previews that should not be included:', invalidPreviews);
      }

      // Transform data to workflow items
      const workflowItems: WorkflowItem[] = [];

      // Process article previews - all go to processing stage
      articlePreviews?.forEach(preview => {
        if (preview.status === 'rejected') return;
        
        console.log('📊 Processing preview:', preview.id, preview.suggested_title);

        workflowItems.push({
          id: preview.id,
          title: preview.suggested_title,
          stage: 'processing',
          status: preview.status || 'pending',
          channel_name: preview.channel_name,
          video_url: preview.video_url,
          video_id: preview.video_id,
          video_title: preview.video_title,
          video_duration: preview.video_duration,
          summary: preview.summary,
          strategic_value: preview.strategic_value,
          created_at: preview.created_at,
          updated_at: preview.updated_at || preview.created_at,
          time_in_stage: calculateTimeInStage(preview.created_at, preview.updated_at || preview.created_at)
        });
      });

      // Process articles with clear stage determination
      articles?.forEach(article => {
        if (!article.title) return; // Skip invalid articles
        
        const stage = getWorkflowStage(article);
        
        // Determine updated timestamp based on stage progression
        let updatedAt = article.created_at;
        if (article.full_article_generated_at) updatedAt = article.full_article_generated_at;
        if (article.final_approval_at) updatedAt = article.final_approval_at;
        if (article.published_at) updatedAt = article.published_at;

        console.log('📊 Processing article:', {
          id: article.id,
          title: article.title,
          workflow_stage: article.workflow_stage,
          status: article.status,
          has_content: !!article.content,
          determined_stage: stage
        });

        const analytics = (article.analytics_data as any) || {};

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
        awaiting_banner_approval: workflowItems.filter(item => item.stage === 'awaiting_banner_approval').length,
        publishing_queue: workflowItems.filter(item => item.stage === 'publishing_queue').length,
        published: workflowItems.filter(item => item.stage === 'published').length,
        total: workflowItems.length
      };

      console.log('📊 Final stats:', newStats);
      console.log('📊 Setting items and stats, triggering re-render');
      
      setItems(workflowItems);
      setStats(newStats);
      setLastUpdated(new Date());

    } catch (err) {
      console.error('📊 Error in fetchWorkflowData:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch workflow data');
    } finally {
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

  // Set up real-time updates
  useRealTimeWorkflowUpdates({
    customerId: user?.id || '',
    onUpdate: debouncedRefresh
  });

  // Initial fetch and real-time subscriptions
  useEffect(() => {
    fetchWorkflowData();
    
    if (!user) return;

    // Set up real-time subscriptions with proper filtering
    const articlesSubscription = supabase
      .channel('articles-workflow-changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'articles',
          filter: `customer_id=in.(${user.id})`
        },
        (payload) => {
          console.log('📊 Articles table changed:', payload.eventType, (payload.new as any)?.id);
          debouncedRefresh();
        }
      )
      .subscribe();

    const previewsSubscription = supabase
      .channel('previews-workflow-changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'article_previews',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          console.log('📊 Article previews table changed:', payload.eventType, (payload.new as any)?.id);
          debouncedRefresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(articlesSubscription);
      supabase.removeChannel(previewsSubscription);
      
      // Clean up debounce timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [fetchWorkflowData, user, debouncedRefresh]);

  return {
    items,
    stats,
    loading,
    error,
    lastUpdated,
    refresh
  };
};