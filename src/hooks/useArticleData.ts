
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Article, ContentStatus } from '@/types/article';

interface UseArticleDataProps {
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

export const useArticleData = ({
  customerId,
  publishingMode,
  searchValue,
  statusFilter,
  channelFilter,
  dateRangeFilter,
  refreshTrigger,
  onTotalCountChange,
  onFilteredCountChange
}: UseArticleDataProps) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customerWordPressUrl, setCustomerWordPressUrl] = useState<string | null>(null);

  const loadArticles = async () => {
    setLoading(true);
    setError(null);

    try {
      // Get total count first
      const { count: totalCount } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('customer_id', customerId);

      if (totalCount === 0) {
        setArticles([]);
        onTotalCountChange(0);
        onFilteredCountChange(0);
        return;
      }

      // Apply filters using the articles_with_video_info view (now secure)
      let query = supabase
        .from('articles_with_video_info')
        .select('*', { count: 'exact' })
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (searchValue) {
        // Search across multiple fields for comprehensive results
        query = query.or(
          `title.ilike.%${searchValue}%,` +
          `content.ilike.%${searchValue}%,` +
          `video_title.ilike.%${searchValue}%,` +
          `preview_summary.ilike.%${searchValue}%,` +
          `strategic_value.ilike.%${searchValue}%,` +
          `workflow_stage.ilike.%${searchValue}%,` +
          `status.ilike.%${searchValue}%`
        );
      }

      if (statusFilter !== 'all') {
        // Check if the filter is a workflow stage or a status
        const workflowStageFilters = ['awaiting_final_approval', 'generating_banner', 'queued_for_generation'];
        
        if (workflowStageFilters.includes(statusFilter)) {
          query = query.eq('workflow_stage', statusFilter);
        } else {
          query = query.eq('status', statusFilter as ContentStatus);
        }
      }

      if (channelFilter !== 'all') {
        query = query.eq('video_id', channelFilter);
      }

      if (dateRangeFilter !== 'all') {
        const today = new Date();
        let startDate;

        switch (dateRangeFilter) {
          case '7d':
            startDate = new Date(today.setDate(today.getDate() - 7));
            break;
          case '30d':
            startDate = new Date(today.setDate(today.getDate() - 30));
            break;
          case '90d':
            startDate = new Date(today.setDate(today.getDate() - 90));
            break;
          default:
            startDate = null;
        }

        if (startDate) {
          query = query.gte('created_at', startDate.toISOString());
        }
      }

      const { data, error, count } = await query;

      if (error) {
        console.error('Error loading articles:', error);
        throw error;
      }

      // Type assertion to ensure proper Article type
      const typedArticles: Article[] = (data || []).map(article => ({
        ...article,
        status: article.status as Article['status'],
        analytics_data: article.analytics_data && typeof article.analytics_data === 'object' 
          ? article.analytics_data as { strategy_settings_used?: any; generation_metadata?: any; }
          : undefined
      }));

      setArticles(typedArticles);
      onTotalCountChange(totalCount || 0);
      onFilteredCountChange(count || 0);

    } catch (error: any) {
      console.error('Error loading articles:', error);
      setError(error.message || 'Failed to load articles');
      toast({
        title: "Error",
        description: `Failed to load articles: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCustomerWordPressUrl = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('wordpress_url')
        .eq('id', customerId)
        .single();

      if (error) throw error;

      setCustomerWordPressUrl(data?.wordpress_url || null);
    } catch (error: any) {
      console.error('Error loading customer WordPress URL:', error);
    }
  };

  useEffect(() => {
    if (customerId) {
      loadArticles();
      loadCustomerWordPressUrl();
    }
  }, [customerId, publishingMode, searchValue, statusFilter, channelFilter, dateRangeFilter, refreshTrigger]);

  return {
    articles,
    setArticles,
    loading,
    error,
    customerWordPressUrl,
    loadArticles
  };
};
