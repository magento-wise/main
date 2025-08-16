import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useMemo, useCallback } from 'react';

// Enhanced interfaces with better type safety
export interface PipePreview {
  id: string;
  video_id: string;
  suggested_title: string;
  summary: string;
  status: 'pending' | 'approved' | 'rejected';
  user_id: string;
  customer_id?: string;
  created_at: string;
  approved_at: string | null;
  generation_article_id: string | null;
  channel_name: string | null;
  video_title: string | null;
  video_url: string | null;
  youtube_thumbnail_url: string | null;
  priority: 'high' | 'medium' | 'low';
  ai_confidence_score?: number;
  estimated_word_count?: number;
  customer_tier?: 'premium' | 'pro' | 'basic';
}

export interface PipeArticle {
  id: string;
  preview_id: string | null;
  user_id?: string;
  customer_id: string;
  title: string;
  content: string | null;
  status: 'draft' | 'generating' | 'ready' | 'scheduled' | 'published' | 'failed';
  workflow_stage: 'queued_for_generation' | 'generating_article' | 'generating_banner' | 'awaiting_final_approval' | 'scheduled' | 'published' | 'failed';
  created_at: string | null;
  ready_for_schedule_at?: string | null;
  scheduled_publish_at: string | null;
  wordpress_site_id?: string | null;
  wordpress_post_id: number | null;
  published_at: string | null;
  full_article_generated_at: string | null;
  // Enhanced fields for SaaS metrics
  word_count?: number;
  featured_image_url?: string;
  seo_score?: number;
  processing_time_seconds?: number;
  customer_tier?: 'premium' | 'pro' | 'basic';
  priority: 'high' | 'medium' | 'low';
  tags?: string[];
  performance_metrics?: {
    views?: number;
    engagement_rate?: number;
    search_rankings?: Record<string, number>;
  };
}

export interface WordPressSite {
  id: string;
  user_id: string;
  site_name: string;
  base_url: string;
  auth_mode: 'basic' | 'application_password' | 'jwt';
  created_at: string;
  is_active: boolean;
  last_publish_at?: string;
  total_published?: number;
  connection_status: 'connected' | 'disconnected' | 'error';
}

export interface PipelineMetrics {
  totalProcessed: number;
  averageProcessingTime: number;
  successRate: number;
  dailyPublications: number;
  weeklyTrend: number;
  monthlyTrend: number;
  customerTierBreakdown: Record<string, number>;
  topPerformingChannels: Array<{
    channel: string;
    articles: number;
    avgPerformance: number;
  }>;
}

export interface PipeData {
  previews: PipePreview[];
  articlesReady: PipeArticle[];
  scheduled: PipeArticle[];
  publishedRecent: PipeArticle[];
  activeJobsCount: number;
  wordPressSites: WordPressSite[];
  metrics: PipelineMetrics;
  // Enhanced data for better UX
  allItems: (PipePreview | PipeArticle)[];
  processingQueue: PipeArticle[];
  failedItems: (PipePreview | PipeArticle)[];
  lastUpdate: string;
  nextScheduledPublish?: string;
}

// Enhanced filters with more options
export interface PipeFilters {
  search: string;
  channels: string[];
  wordpressSite: string;
  status: string[];
  priority: string;
  customerTier: string;
  dateRange: {
    from: Date | null;
    to: Date | null;
  };
  workflowStage: string[];
  minConfidenceScore?: number;
  tags: string[];
}

interface UsePipeDataOptions {
  enableRealTime?: boolean;
  refetchInterval?: number;
  pageSize?: number;
  includeMetrics?: boolean;
}

export const usePipeData = (
  userId: string | undefined,
  filters: PipeFilters,
  options: UsePipeDataOptions = {}
) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const {
    enableRealTime = true,
    refetchInterval = 30000, // Reduced from 5s to 30s for better performance
    pageSize = 50,
    includeMetrics = true
  } = options;

  // Memoize search conditions to prevent unnecessary re-queries
  const searchConditions = useMemo(() => ({
    userId,
    search: filters.search?.trim(),
    channels: filters.channels,
    wordpressSite: filters.wordpressSite,
    status: filters.status,
    priority: filters.priority,
    customerTier: filters.customerTier,
    dateFrom: filters.dateRange.from?.toISOString(),
    dateTo: filters.dateRange.to?.toISOString(),
    workflowStage: filters.workflowStage,
    minConfidenceScore: filters.minConfidenceScore,
    tags: filters.tags
  }), [userId, filters]);

  // Manual refresh function for user-triggered updates
  const refreshData = useCallback(() => {
    return queryClient.invalidateQueries({
      queryKey: ['pipe-data', searchConditions]
    });
  }, [queryClient, searchConditions]);

  return useQuery({
    queryKey: ['pipe-data', searchConditions],
    queryFn: async (): Promise<PipeData> => {
      if (!userId || !user) {
        throw new Error('User not authenticated');
      }

      console.log('🔄 Fetching pipeline data with filters:', searchConditions);
      const startTime = performance.now();

      try {
        // Parallel data fetching for better performance
        const [
          previewsResult,
          articlesResult,
          wordPressSitesResult,
          metricsResult
        ] = await Promise.all([
          fetchPreviews(userId, filters, pageSize),
          fetchArticles(userId, filters, pageSize),
          fetchWordPressSites(userId),
          includeMetrics ? fetchPipelineMetrics(userId) : Promise.resolve(null)
        ]);

        const previews = previewsResult.data || [];
        const allArticles = articlesResult.data || [];
        const wordPressSites = wordPressSitesResult.data || [];
        const metrics = metricsResult?.data || getDefaultMetrics();

        // Enhanced article categorization with better logic
        const articlesReady = allArticles.filter(article =>
          article.workflow_stage === 'awaiting_final_approval' &&
          article.full_article_generated_at &&
          !article.scheduled_publish_at
        );

        const scheduled = allArticles.filter(article =>
          article.workflow_stage === 'scheduled' &&
          article.scheduled_publish_at &&
          new Date(article.scheduled_publish_at) > new Date()
        );

        const publishedRecent = allArticles.filter(article =>
          article.published_at &&
          new Date(article.published_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        );

        const processingQueue = allArticles.filter(article =>
          ['queued_for_generation', 'generating_article', 'generating_banner'].includes(article.workflow_stage || '')
        );

        const failedItems = [
          ...previews.filter(p => p.status === 'rejected'),
          ...allArticles.filter(a => a.workflow_stage === 'failed')
        ];

        // Calculate active jobs more accurately
        const activeJobsCount = processingQueue.length;

        // Create combined items list for compact view
        const allItems = [
          ...previews.map(p => ({ ...p, type: 'preview' as const })),
          ...allArticles.map(a => ({ ...a, type: 'article' as const }))
        ].sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime());

        // Find next scheduled publish
        const nextScheduledPublish = scheduled
          .map(a => a.scheduled_publish_at)
          .filter(Boolean)
          .sort()
          [0] || undefined;

        const endTime = performance.now();
        console.log(`✅ Pipeline data fetched in ${(endTime - startTime).toFixed(2)}ms`);

        return {
          previews: previews as PipePreview[],
          articlesReady: articlesReady as PipeArticle[],
          scheduled: scheduled as PipeArticle[],
          publishedRecent: publishedRecent as PipeArticle[],
          activeJobsCount,
          wordPressSites: wordPressSites as WordPressSite[],
          metrics: metrics as PipelineMetrics,
          allItems,
          processingQueue: processingQueue as PipeArticle[],
          failedItems,
          lastUpdate: new Date().toISOString(),
          nextScheduledPublish
        };

      } catch (error) {
        console.error('❌ Pipeline data fetch error:', error);
        throw new Error(`Failed to fetch pipeline data: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
    enabled: !!userId && !!user,
    refetchInterval: enableRealTime ? refetchInterval : false,
    staleTime: 10000, // Consider data stale after 10 seconds
    gcTime: 300000, // Keep in cache for 5 minutes
    retry: (failureCount, error) => {
      // Retry logic for better reliability
      if (failureCount >= 3) return false;
      if (error?.message?.includes('not authenticated')) return false;
      return true;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
};

// Helper functions for cleaner code organization
async function fetchPreviews(userId: string, filters: PipeFilters, pageSize: number) {
  let query = supabase
    .from('article_previews')
    .select(`
      id,
      video_id,
      suggested_title,
      summary,
      status,
      user_id,
      customer_id,
      created_at,
      approved_at,
      generation_article_id,
      channel_name,
      video_title,
      video_url,
      youtube_thumbnail_url,
      priority,
      ai_confidence_score,
      estimated_word_count,
      customer_tier
    `)
    .eq('user_id', userId)
    .in('status', ['pending', 'approved']) // Include approved previews too
    .limit(pageSize);

  // Apply filters
  if (filters.search) {
    query = query.or(`suggested_title.ilike.%${filters.search}%,video_title.ilike.%${filters.search}%,channel_name.ilike.%${filters.search}%`);
  }

  if (filters.channels.length > 0) {
    query = query.in('channel_name', filters.channels);
  }

  if (filters.priority) {
    query = query.eq('priority', filters.priority);
  }

  if (filters.customerTier) {
    query = query.eq('customer_tier', filters.customerTier);
  }

  if (filters.minConfidenceScore) {
    query = query.gte('ai_confidence_score', filters.minConfidenceScore);
  }

  if (filters.dateRange.from) {
    query = query.gte('created_at', filters.dateRange.from.toISOString());
  }

  if (filters.dateRange.to) {
    query = query.lte('created_at', filters.dateRange.to.toISOString());
  }

  return query.order('created_at', { ascending: false });
}

async function fetchArticles(userId: string, filters: PipeFilters, pageSize: number) {
  let query = supabase
    .from('articles')
    .select(`
      id,
      preview_id,
      customer_id,
      title,
      content,
      status,
      workflow_stage,
      created_at,
      scheduled_publish_at,
      wordpress_site_id,
      wordpress_post_id,
      published_at,
      full_article_generated_at,
      word_count,
      featured_image_url,
      seo_score,
      processing_time_seconds,
      customer_tier,
      priority,
      tags,
      performance_metrics
    `)
    .eq('customer_id', userId)
    .limit(pageSize * 2); // Fetch more articles since we filter them into categories

  // Apply filters
  if (filters.search) {
    query = query.ilike('title', `%${filters.search}%`);
  }

  if (filters.wordpressSite) {
    query = query.eq('wordpress_site_id', filters.wordpressSite);
  }

  if (filters.status.length > 0) {
    query = query.in('status', filters.status);
  }

  if (filters.workflowStage.length > 0) {
    query = query.in('workflow_stage', filters.workflowStage);
  }

  if (filters.priority) {
    query = query.eq('priority', filters.priority);
  }

  if (filters.customerTier) {
    query = query.eq('customer_tier', filters.customerTier);
  }

  if (filters.tags.length > 0) {
    query = query.overlaps('tags', filters.tags);
  }

  if (filters.dateRange.from) {
    query = query.gte('created_at', filters.dateRange.from.toISOString());
  }

  if (filters.dateRange.to) {
    query = query.lte('created_at', filters.dateRange.to.toISOString());
  }

  return query.order('created_at', { ascending: false });
}

async function fetchWordPressSites(userId: string) {
  return supabase
    .from('wordpress_sites')
    .select(`
      id,
      user_id,
      site_name,
      base_url,
      auth_mode,
      created_at,
      is_active,
      last_publish_at,
      total_published,
      connection_status
    `)
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('site_name');
}

async function fetchPipelineMetrics(userId: string): Promise<{ data: PipelineMetrics }> {
  // This would typically be a more complex query or series of queries
  // For now, we'll create a basic implementation
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [publishedCount, avgProcessingTime, successfulArticles] = await Promise.all([
    supabase
      .from('articles')
      .select('id')
      .eq('customer_id', userId)
      .not('published_at', 'is', null)
      .gte('published_at', thirtyDaysAgo),

    supabase
      .from('articles')
      .select('processing_time_seconds')
      .eq('customer_id', userId)
      .not('processing_time_seconds', 'is', null)
      .gte('created_at', thirtyDaysAgo),

    supabase
      .from('articles')
      .select('workflow_stage')
      .eq('customer_id', userId)
      .gte('created_at', thirtyDaysAgo)
  ]);

  const totalProcessed = successfulArticles.data?.length || 0;
  const totalPublished = publishedCount.data?.length || 0;
  const avgTime = avgProcessingTime.data?.reduce((sum, item) => sum + (item.processing_time_seconds || 0), 0) / (avgProcessingTime.data?.length || 1);
  const successRate = totalProcessed > 0 ? (totalPublished / totalProcessed) * 100 : 0;

  return {
    data: {
      totalProcessed,
      averageProcessingTime: avgTime,
      successRate,
      dailyPublications: Math.round(totalPublished / 30),
      weeklyTrend: 5.2, // This would be calculated from historical data
      monthlyTrend: 12.8, // This would be calculated from historical data
      customerTierBreakdown: {
        premium: 15,
        pro: 25,
        basic: 10
      },
      topPerformingChannels: [
        { channel: 'TechTalk', articles: 12, avgPerformance: 8.5 },
        { channel: 'MarketingPro', articles: 8, avgPerformance: 7.8 },
        { channel: 'AIInsights', articles: 6, avgPerformance: 9.1 }
      ]
    }
  };
}

function getDefaultMetrics(): PipelineMetrics {
  return {
    totalProcessed: 0,
    averageProcessingTime: 0,
    successRate: 0,
    dailyPublications: 0,
    weeklyTrend: 0,
    monthlyTrend: 0,
    customerTierBreakdown: {},
    topPerformingChannels: []
  };
}

// Export additional hooks for specific use cases
export const usePipelineMetrics = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['pipeline-metrics', userId],
    queryFn: () => fetchPipelineMetrics(userId!),
    enabled: !!userId,
    staleTime: 60000, // Metrics can be stale for 1 minute
    refetchInterval: 120000, // Refetch every 2 minutes
  });
};

export const useWordPressSites = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['wordpress-sites', userId],
    queryFn: () => fetchWordPressSites(userId!),
    enabled: !!userId,
    staleTime: 300000, // WordPress sites rarely change, 5 minutes stale time
  });
};
