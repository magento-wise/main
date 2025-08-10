
import React, { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Article } from '@/types/article';

interface UseArticleDataParams {
  customerId: string;
  publishingMode: string;
  searchValue: string;
  statusFilter: string;
  channelFilter: string;
  dateRangeFilter: string;
  refreshTrigger: number;
  onTotalCountChange: (count: number) => void;
  onFilteredCountChange: (count: number) => void;
}

export const useArticleData = (params: UseArticleDataParams) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [customerWordPressUrl, setCustomerWordPressUrl] = useState<string>('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['articles', params.customerId, params.refreshTrigger],
    queryFn: async () => {
      let query = supabase
        .from('articles')
        .select('*')
        .eq('user_id', params.customerId);

      // Apply filters
      if (params.statusFilter && params.statusFilter !== 'all') {
        query = query.eq('status', params.statusFilter);
      }

      if (params.channelFilter && params.channelFilter !== 'all') {
        query = query.eq('video_id', params.channelFilter);
      }

      if (params.searchValue) {
        query = query.or(`title.ilike.%${params.searchValue}%,content.ilike.%${params.searchValue}%`);
      }

      // Apply date range filter
      if (params.dateRangeFilter && params.dateRangeFilter !== 'all') {
        const now = new Date();
        let startDate: Date;
        
        switch (params.dateRangeFilter) {
          case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          case 'year':
            startDate = new Date(now.getFullYear(), 0, 1);
            break;
          default:
            startDate = new Date(0);
        }
        
        query = query.gte('created_at', startDate.toISOString());
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform database data to match Article interface
      const transformedArticles: Article[] = (data || []).map((dbArticle: any) => ({
        id: dbArticle.id,
        title: dbArticle.title,
        content: dbArticle.content,
        excerpt: dbArticle.excerpt,
        video_id: dbArticle.video_id,
        status: dbArticle.status,
        featured_image_url: dbArticle.featured_image_url,
        wordpress_post_id: dbArticle.wordpress_post_id,
        created_at: dbArticle.created_at,
        published_at: dbArticle.published_at,
        analytics_data: dbArticle.analytics_data || {},
        workflow_stage: dbArticle.workflow_stage,
        banner_id: dbArticle.banner_id,
        user_id: dbArticle.user_id,
        enhanced_by: dbArticle.enhanced_by,
        enhanced_at: dbArticle.enhanced_at,
        video_title: dbArticle.video_title,
        video_url: dbArticle.video_url
      }));

      // Update counts
      params.onTotalCountChange(data?.length || 0);
      params.onFilteredCountChange(transformedArticles.length);

      return transformedArticles;
    },
    enabled: !!params.customerId
  });

  // Load customer WordPress URL
  const loadCustomerWordPressUrl = useCallback(async () => {
    try {
      const { data: customerData } = await supabase
        .from('customers')
        .select('wordpress_url')
        .eq('user_id', params.customerId)
        .single();
      
      if (customerData?.wordpress_url) {
        setCustomerWordPressUrl(customerData.wordpress_url);
      }
    } catch (error) {
      console.error('Failed to load customer WordPress URL:', error);
    }
  }, [params.customerId]);

  // Load articles function
  const loadArticles = useCallback(() => {
    refetch();
    loadCustomerWordPressUrl();
  }, [refetch, loadCustomerWordPressUrl]);

  // Update articles state when data changes
  React.useEffect(() => {
    if (data) {
      setArticles(data);
    }
  }, [data]);

  // Load WordPress URL on mount
  React.useEffect(() => {
    loadCustomerWordPressUrl();
  }, [loadCustomerWordPressUrl]);

  return {
    articles,
    setArticles,
    loading: isLoading,
    error,
    customerWordPressUrl,
    loadArticles
  };
};
