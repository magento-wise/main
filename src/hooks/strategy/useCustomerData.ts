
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

        const customer = customers[0];
        console.log('Customer data loaded successfully:', customer.id);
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
