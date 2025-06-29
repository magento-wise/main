
import { useQuery } from '@tanstack/react-query';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export const useCustomerDataSafe = (user: User | null, loading: boolean) => {
  return useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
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

        console.log('useCustomerDataSafe: Customer data fetched:', !!data);
        return data;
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
