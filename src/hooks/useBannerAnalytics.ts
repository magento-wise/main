import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useBannerAnalytics = (userId: string) => {
  const { data: analytics, isLoading, error } = useQuery({
    queryKey: ['banner-analytics', userId],
    queryFn: async () => {
      // Get user data
      const { data: userData, error: userError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .single();

      if (userError) throw userError;

      // Get banner analytics for this user
      const { data, error } = await supabase
        .from('banner_analytics')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        banners: data || [],
        totalBanners: data?.length || 0,
        successRate: data ? (data.filter(b => b.success).length / data.length) * 100 : 0,
        totalCost: data?.reduce((sum, b) => sum + (b.cost_usd || 0), 0) || 0
      };
    },
    enabled: !!userId
  });

  return {
    analytics,
    isLoading,
    error
  };
};