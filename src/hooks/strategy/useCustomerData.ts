
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';
import { defaultSettings } from './types';

export const useCustomerData = (user: any, authLoading: boolean) => {
  return useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async (): Promise<Customer> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      console.log('Fetching customer for user:', user.id, user.email);

      // First, try to get existing customer
      const { data: existingCustomer, error: fetchError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id);

      if (fetchError) {
        console.error('Database fetch error:', fetchError);
        throw new Error(`Failed to fetch customer data: ${fetchError.message}`);
      }

      console.log('Raw customer query result:', existingCustomer);

      // If we have exactly one customer, return it
      if (existingCustomer && existingCustomer.length === 1) {
        const customer = existingCustomer[0];
        console.log('Found existing customer:', customer.id);
        return {
          ...customer,
          publishing_mode: (customer.publishing_mode as 'automatic' | 'manual') || 'manual',
          automation_status: (customer.automation_status as 'active' | 'inactive' | 'setup') || 'active',
          audience_challenges: customer.audience_challenges || [],
          audience_aspirations: customer.audience_aspirations || '',
          website_analysis_data: customer.website_analysis_data || {},
          strategy_settings: customer.strategy_settings || defaultSettings
        } as Customer;
      }

      // If no customer exists, try to create one using the Edge Function
      if (!existingCustomer || existingCustomer.length === 0) {
        console.log('No customer found, attempting to create one...');
        
        try {
          const { data: createResult, error: createError } = await supabase.functions.invoke('create-customer-if-missing');
          
          if (createError) {
            console.error('Error creating customer via Edge Function:', createError);
            throw new Error(`Failed to create customer: ${createError.message}`);
          }
          
          if (createResult && createResult.success && createResult.customer) {
            console.log('Customer created successfully:', createResult.customer.id);
            return {
              ...createResult.customer,
              publishing_mode: (createResult.customer.publishing_mode as 'automatic' | 'manual') || 'manual',
              automation_status: (createResult.customer.automation_status as 'active' | 'inactive' | 'setup') || 'active',
              audience_challenges: createResult.customer.audience_challenges || [],
              audience_aspirations: createResult.customer.audience_aspirations || '',
              website_analysis_data: createResult.customer.website_analysis_data || {},
              strategy_settings: createResult.customer.strategy_settings || defaultSettings
            } as Customer;
          } else {
            throw new Error('Failed to create customer record');
          }
        } catch (createError) {
          console.error('Error in customer creation process:', createError);
          throw new Error(`Customer creation failed: ${createError instanceof Error ? createError.message : 'Unknown error'}`);
        }
      }

      // If we have multiple customers (shouldn't happen), use the first one
      if (existingCustomer && existingCustomer.length > 1) {
        console.warn('Multiple customers found, using the first one:', existingCustomer[0].id);
        const customer = existingCustomer[0];
        return {
          ...customer,
          publishing_mode: (customer.publishing_mode as 'automatic' | 'manual') || 'manual',
          automation_status: (customer.automation_status as 'active' | 'inactive' | 'setup') || 'active',
          audience_challenges: customer.audience_challenges || [],
          audience_aspirations: customer.audience_aspirations || '',
          website_analysis_data: customer.website_analysis_data || {},
          strategy_settings: customer.strategy_settings || defaultSettings
        } as Customer;
      }

      throw new Error('No customer record found and could not create one');
    },
    enabled: !!user && !authLoading,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
};
