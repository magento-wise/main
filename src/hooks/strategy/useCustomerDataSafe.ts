
import { useQuery } from '@tanstack/react-query';
import { User } from '@supabase/supabase-js';
import { Customer } from '@/types/customer';
import { supabase } from '@/integrations/supabase/client';

export const useCustomerDataSafe = (user: User | null, loading: boolean) => {
  return useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async (): Promise<Customer | null> => {
      if (!user?.id) {
        console.log('useCustomerDataSafe: No user ID available');
        return null;
      }

      console.log('useCustomerDataSafe: Fetching customer data for user:', user.id);
      
      try {
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.error('useCustomerDataSafe: Database error:', error);
          throw error;
        }

        if (!data) {
          console.log('useCustomerDataSafe: No customer data found');
          return null;
        }

        // Transform the raw database data to match the Customer interface
        const customer: Customer = {
          ...data,
          publishing_mode: (data.publishing_mode as 'automatic' | 'manual') || 'manual',
          automation_status: (data.automation_status as 'active' | 'inactive' | 'setup') || 'inactive',
          plan: data.plan || 'free',
          brand_settings: data.brand_settings ? (typeof data.brand_settings === 'string' ? JSON.parse(data.brand_settings) : data.brand_settings) : null,
          strategy_settings: data.strategy_settings ? (typeof data.strategy_settings === 'string' ? JSON.parse(data.strategy_settings) : data.strategy_settings) : null,
          website_analysis_data: data.website_analysis_data ? (typeof data.website_analysis_data === 'string' ? JSON.parse(data.website_analysis_data) : data.website_analysis_data) : null
        };

        console.log('useCustomerDataSafe: Customer data fetched:', !!customer);
        return customer;
      } catch (error) {
        console.error('useCustomerDataSafe: Query failed:', error);
        throw error;
      }
    },
    enabled: !loading && !!user?.id,
    retry: 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};
