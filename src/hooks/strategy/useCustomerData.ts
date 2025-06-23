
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
        // Type guard to ensure strategy_settings is an object
        const strategy = data.strategy_settings;
        if (strategy && typeof strategy === 'object' && strategy !== null && !Array.isArray(strategy)) {
          const strategyObj = strategy as Record<string, any>;
          
          if (strategyObj.industry || strategyObj.industry_details) {
            industryInfo = {
              industry: strategyObj.industry || 'General Business',
              details: strategyObj.industry_details || {
                primary_sector: strategyObj.industry || 'General Business',
                sub_categories: [],
                business_type: 'B2B',
                market_focus: 'national'
              }
            };
          }

          if (strategyObj.content_restrictions) {
            restrictionsInfo = strategyObj.content_restrictions;
          }
        }
      }

      // Ensure proper type casting for enum fields
      const publishingMode = data.publishing_mode as 'automatic' | 'manual';
      const automationStatus = data.automation_status as 'active' | 'inactive' | 'setup';

      return {
        ...data,
        publishing_mode: publishingMode || 'manual',
        automation_status: automationStatus || 'setup',
        derived_industry: industryInfo,
        derived_restrictions: restrictionsInfo
      };
    },
    enabled: !loading && !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
