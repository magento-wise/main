
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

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
  const { data: articles = [], isLoading, error } = useQuery({
    queryKey: ['articles', params.customerId, params.statusFilter, params.channelFilter, params.dateRangeFilter, params.refreshTrigger],
    queryFn: async () => {
      let query = supabase
        .from('articles')
        .select('*')
        .eq('customer_id', params.customerId)
        .order('created_at', { ascending: false });

      if (params.statusFilter && params.statusFilter !== 'all') {
        query = query.eq('status', params.statusFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      // Update counts
      params.onTotalCountChange(data?.length || 0);
      params.onFilteredCountChange(data?.length || 0);
      
      return data || [];
    },
    enabled: !!params.customerId
  });

  const { data: previews = [], isLoading: previewsLoading, error: previewsError } = useQuery({
    queryKey: ['article-previews', params.customerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('article_previews')
        .select('*')
        .eq('customer_id', params.customerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!params.customerId
  });

  const loadArticles = async () => {
    // This is handled by react-query refetch
  };

  return {
    articles,
    previews,
    isLoading: isLoading || previewsLoading,
    error: error || previewsError,
    setArticles: () => {}, // Placeholder function
    loading: isLoading,
    customerWordPressUrl: '',
    loadArticles
  };
};
