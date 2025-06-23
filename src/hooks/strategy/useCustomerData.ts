
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useCustomerData = (user: any, loading: boolean) => {
  return useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching customer:', error);
        throw error;
      }

      // Extract industry and restrictions from website analysis data
      const analysisData = data.website_analysis_data;
      let industryInfo = null;
      let restrictionsInfo = null;

      if (analysisData && data.strategy_settings) {
        // Try to get industry info from stored strategy
        const strategy = data.strategy_settings as any;
        if (strategy && typeof strategy === 'object') {
          if (strategy.industry || strategy.industry_details) {
            industryInfo = {
              industry: strategy.industry || 'General Business',
              details: strategy.industry_details || {
                primary_sector: strategy.industry || 'General Business',
                sub_categories: [],
                business_type: 'B2B',
                market_focus: 'national'
              }
            };
          }

          if (strategy.content_restrictions) {
            restrictionsInfo = strategy.content_restrictions;
          }
        }
      }

      return {
        ...data,
        publishing_mode: data.publishing_mode as 'automatic' | 'manual',
        automation_status: data.automation_status as 'active' | 'inactive' | 'setup',
        derived_industry: industryInfo,
        derived_restrictions: restrictionsInfo
      };
    },
    enabled: !loading && !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
