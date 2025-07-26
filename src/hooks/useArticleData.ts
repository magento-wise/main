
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

      // Note: Search filtering removed from here to prevent interference with pipeline stages
      // Search functionality is now handled separately in a dropdown

      if (statusFilter !== 'all') {
        // Map filter values to actual workflow stages
        const workflowStageFilters = [
          'awaiting_final_approval',
          'queued_for_generation', 
          'queued_for_publishing',
          'publishing',
          'published',
          'rejected',
          'regeneration_in_progress',
          'generating_banner'
        ];
        
        if (workflowStageFilters.includes(statusFilter)) {
          // Map the filter to the actual workflow stage value
          const workflowStageMap = {
            'awaiting_final_approval': 'awaiting_banner_approval'
          };
          
          const actualWorkflowStage = workflowStageMap[statusFilter] || statusFilter;
          console.log('🔍 DEBUG: Filtering by workflow_stage:', actualWorkflowStage, 'for statusFilter:', statusFilter);
          
          // Temporary: Try filtering by status instead to test if basic query works
          if (statusFilter === 'awaiting_final_approval') {
            query = query.eq('status', 'pending');
            console.log('🔍 DEBUG: Using status=pending as fallback for awaiting_final_approval');
          } else {
            query = query.eq('workflow_stage', actualWorkflowStage);
          }
        } else {
          // For other filters like 'pending', 'approved', filter by status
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

      console.log('🔍 DEBUG: Query results - count:', count, 'data length:', data?.length);
      console.log('🔍 DEBUG: First few articles workflow_stage:', data?.slice(0, 3).map(a => ({ id: a.id, title: a.title?.substring(0, 50), workflow_stage: a.workflow_stage })));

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
