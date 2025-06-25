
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

    let query = supabase
      .from('articles')
      .select('*', { count: 'exact' })
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (searchValue) {
      query = query.ilike('title', `%${searchValue}%`);
    }

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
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

    try {
      const { data, error, count } = await query;

      if (error) throw error;

      // Type assertion to ensure proper Article type with safe analytics_data handling
      const typedArticles: Article[] = (data || []).map(article => ({
        ...article,
        status: article.status as 'pending' | 'approved' | 'published' | 'rejected',
        analytics_data: article.analytics_data && typeof article.analytics_data === 'object' 
          ? article.analytics_data as { strategy_settings_used?: any; generation_metadata?: any; }
          : undefined
      }));

      setArticles(typedArticles);
      onTotalCountChange(count || 0);

      const filteredCount = data ? data.length : 0;
      onFilteredCountChange(filteredCount);
    } catch (error: any) {
      console.error('Error loading articles:', error);
      setError(error.message || 'Failed to load articles');
      toast({
        title: "Error",
        description: "Failed to load articles",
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
    loadArticles();
    loadCustomerWordPressUrl();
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
