
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface Article {
  id: string;
  title: string;
  content?: string;
  excerpt?: string;
  video_id?: string;
  channel_name?: string;
  status: 'pending' | 'approved' | 'published' | 'rejected';
  workflow_stage?: string;
  featured_image_url?: string;
  wordpress_post_id?: number;
  created_at: string;
  published_at?: string;
  analytics_data?: {
    strategy_settings_used?: any;
    generation_metadata?: any;
  };
}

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

      // Apply filters
      let query = supabase
        .from('articles')
        .select('*', { count: 'exact' })
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (searchValue) {
        query = query.ilike('title', `%${searchValue}%`);
      }

      if (statusFilter !== 'all') {
        // Map filter values to actual workflow stages
        const workflowStageFilters = [
          'awaiting_final_approval',
          'queued_for_generation', 
          'queued_for_publishing',
          'publishing',
          'published',
          'rejected',
          'regeneration_in_progress'
        ];
        
        if (workflowStageFilters.includes(statusFilter)) {
          // Map the filter to the actual workflow stage value
          const workflowStageMap = {
            'awaiting_final_approval': 'awaiting_banner_approval'
          };
          
          const actualWorkflowStage = workflowStageMap[statusFilter] || statusFilter;
          query = query.eq('workflow_stage', actualWorkflowStage);
        } else {
          // For other filters like 'pending', 'approved', filter by status
          query = query.eq('status', statusFilter);
        }
      }

      if (channelFilter !== 'all') {
        query = query.eq('channel_name', channelFilter);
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
        status: article.status as 'pending' | 'approved' | 'published' | 'rejected',
        workflow_stage: article.workflow_stage,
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
