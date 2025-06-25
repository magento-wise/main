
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
          strategy_settings: customer.strategy_settings ? {
            ...defaultSettings,
            ...(customer.strategy_settings as any)
          } : defaultSettings
        } as Customer;
      }

      // If we have multiple customers, this is a data integrity issue - let's handle it
      if (existingCustomer && existingCustomer.length > 1) {
        console.warn('Multiple customers found for user, using the first one:', existingCustomer.length);
        const customer = existingCustomer[0];
        return {
          ...customer,
          publishing_mode: (customer.publishing_mode as 'automatic' | 'manual') || 'manual',
          automation_status: (customer.automation_status as 'active' | 'inactive' | 'setup') || 'active',
          audience_challenges: customer.audience_challenges || [],
          audience_aspirations: customer.audience_aspirations || '',
          website_analysis_data: customer.website_analysis_data || {},
          strategy_settings: customer.strategy_settings ? {
            ...defaultSettings,
            ...(customer.strategy_settings as any)
          } : defaultSettings
        } as Customer;
      }

      // If no customer exists, create a new one
      console.log('No customer found, creating new customer for user:', user.id, user.email);
      const newCustomerData = {
        user_id: user.id,
        email: user.email || '',
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        publishing_mode: 'manual' as const,
        automation_status: 'active' as const,
        audience_challenges: [],
        audience_aspirations: '',
        website_analysis_data: {},
        strategy_settings: defaultSettings as any
      };

      console.log('Attempting to create customer with data:', newCustomerData);

      const { data: newCustomer, error: createError } = await supabase
        .from('customers')
        .insert(newCustomerData)
        .select()
        .single();

      if (createError) {
        console.error('Customer creation error:', createError);
        // If it's a duplicate key error, try to fetch the customer again
        if (createError.code === '23505') {
          console.log('Customer already exists (duplicate), attempting to fetch again...');
          const { data: retryCustomer, error: retryError } = await supabase
            .from('customers')
            .select('*')
            .eq('user_id', user.id)
            .single();
          
          if (retryError) {
            console.error('Retry fetch error:', retryError);
            throw new Error(`Failed to fetch customer after duplicate error: ${retryError.message}`);
          }
          
          if (retryCustomer) {
            console.log('Successfully fetched customer on retry:', retryCustomer.id);
            return {
              ...retryCustomer,
              publishing_mode: (retryCustomer.publishing_mode as 'automatic' | 'manual') || 'manual',
              automation_status: (retryCustomer.automation_status as 'active' | 'inactive' | 'setup') || 'active',
              audience_challenges: retryCustomer.audience_challenges || [],
              audience_aspirations: retryCustomer.audience_aspirations || '',
              website_analysis_data: retryCustomer.website_analysis_data || {},
              strategy_settings: retryCustomer.strategy_settings ? {
                ...defaultSettings,
                ...(retryCustomer.strategy_settings as any)
              } : defaultSettings
            } as Customer;
          }
        }
        throw new Error(`Failed to create customer: ${createError.message}`);
      }

      if (!newCustomer) {
        throw new Error('Failed to create customer - no data returned');
      }

      console.log('Successfully created customer:', newCustomer.id);
      return {
        ...newCustomer,
        publishing_mode: 'manual',
        automation_status: 'active',
        audience_challenges: [],
        audience_aspirations: '',
        website_analysis_data: {},
        strategy_settings: defaultSettings
      } as Customer;
    },
    enabled: !!user?.id && !authLoading,
    retry: (failureCount, error) => {
      console.log('Query retry attempt:', failureCount, 'Error:', error.message);
      // Don't retry auth errors
      if (error.message.includes('not authenticated')) {
        return false;
      }
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};
