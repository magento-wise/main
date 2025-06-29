
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { validateOwnerAccess } from '@/utils/securityUtils';

export const usePromptCenterData = () => {
  return useQuery({
    queryKey: ['prompt-center-data'],
    queryFn: async () => {
      // Validate owner access
      const isOwner = await validateOwnerAccess();
      if (!isOwner) {
        throw new Error('Unauthorized access to prompt center');
      }

      console.log('Fetching prompt center data...');

      // Get customers with their complete data for prompt generation
      const { data: customers, error } = await supabase
        .from('customers')
        .select(`
          *,
          youtube_channels (
            channel_name,
            channel_url,
            min_views_threshold
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching customers:', error);
        throw error;
      }

      console.log('Customers data for prompts:', customers);

      return customers || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
