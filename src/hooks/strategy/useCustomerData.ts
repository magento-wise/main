
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';
import { User } from '@supabase/supabase-js';

export const useCustomerData = (user: User | null, loading: boolean) => {
  return useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async (): Promise<Customer | null> => {
      if (!user?.id) {
        console.log('No user ID available');
        return null;
      }

      console.log('Fetching customer data for user:', user.id);
      
      try {
        // Use select with limit to handle multiple customers gracefully
        const { data: customers, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }) // Get the most recent customer record
          .limit(1);

        if (error) {
          console.error('Error fetching customer data:', error);
          throw error;
        }

        if (!customers || customers.length === 0) {
          console.log('No customer found for user:', user.id);
          return null;
        }

        const customerData = customers[0];
        console.log('Customer data loaded successfully:', customerData.id);
        
        // Transform the database response to match the Customer interface
        const customer: Customer = {
          id: customerData.id,
          email: customerData.email,
          full_name: customerData.full_name,
          company: customerData.company,
          wordpress_url: customerData.wordpress_url,
          wordpress_username: customerData.wordpress_username,
          wordpress_password: customerData.wordpress_password,
          wordpress_default_category: customerData.wordpress_default_category,
          publishing_mode: customerData.publishing_mode as 'automatic' | 'manual',
          automation_status: customerData.automation_status as 'active' | 'inactive' | 'setup',
          brand_settings: (customerData.brand_settings as Record<string, any>) || {},
          strategy_settings: customerData.strategy_settings as any || undefined,
          airtable_table_id: customerData.airtable_table_id,
          activepieces_workflow_id: customerData.activepieces_workflow_id,
          audience_challenges: customerData.audience_challenges,
          audience_aspirations: customerData.audience_aspirations,
          website_analysis_data: (customerData.website_analysis_data as Record<string, any>) || {},
          user_id: customerData.user_id,
          created_at: customerData.created_at,
          updated_at: customerData.updated_at,
          youtube_api_key: customerData.youtube_api_key,
          plan: customerData.plan as 'free' | 'premium',
          auto_enhance: customerData.auto_enhance
        };
        
        return customer;
      } catch (error) {
        console.error('Failed to fetch customer data:', error);
        throw error;
      }
    },
    enabled: !!user?.id && !loading,
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
