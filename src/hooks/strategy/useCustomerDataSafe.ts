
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
      console.log('useCustomerDataSafe: User email:', user.email);
      console.log('useCustomerDataSafe: User metadata:', user.user_metadata);
      
      try {
        // First, try to get existing customer data
        console.log('useCustomerDataSafe: Executing query - SELECT * FROM customers WHERE user_id =', user.id);
        
        let { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        console.log('useCustomerDataSafe: Query response - data:', data ? 'Customer found' : 'No customer found');
        console.log('useCustomerDataSafe: Query response - error:', error);

        if (error) {
          console.error('useCustomerDataSafe: Database error details:');
          console.error('- Error code:', error.code);
          console.error('- Error message:', error.message);
          console.error('- Error details:', error.details);
          console.error('- Error hint:', error.hint);
          console.error('- Full error object:', error);
          throw error;
        }

        // If no customer record exists, create one
        if (!data) {
          console.log('useCustomerDataSafe: No customer record found, creating one...');
          console.log('useCustomerDataSafe: Creating customer with user_id:', user.id, 'email:', user.email);
          
          const newCustomerData = {
            user_id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'User',
            plan: 'free' as const,
            publishing_mode: 'manual' as const,
            automation_status: 'inactive' as const,
            auto_enhance: false
          };
          
          console.log('useCustomerDataSafe: Inserting new customer data:', newCustomerData);
          
          const { data: newCustomer, error: insertError } = await supabase
            .from('customers')
            .insert(newCustomerData)
            .select()
            .single();

          if (insertError) {
            console.error('useCustomerDataSafe: Insert error details:');
            console.error('- Error code:', insertError.code);
            console.error('- Error message:', insertError.message);
            console.error('- Error details:', insertError.details);
            console.error('- Error hint:', insertError.hint);
            console.error('- Full error object:', insertError);
            throw insertError;
          }

          console.log('useCustomerDataSafe: Successfully created new customer:', newCustomer ? 'Created' : 'Failed');
          data = newCustomer;
        }

        if (!data) {
          console.log('useCustomerDataSafe: No customer data available after create attempt');
          return null;
        }

        console.log('useCustomerDataSafe: Raw customer data from database:');
        console.log('- ID:', data.id);
        console.log('- User ID:', data.user_id);
        console.log('- Email:', data.email);
        console.log('- Full name:', data.full_name);
        console.log('- Plan:', data.plan);
        console.log('- Publishing mode:', data.publishing_mode);
        console.log('- Automation status:', data.automation_status);

        // Transform the raw database data to match the Customer interface
        const customer: Customer = {
          id: data.id,
          user_id: data.user_id,
          email: data.email,
          full_name: data.full_name,
          company: data.company,
          wordpress_url: data.wordpress_url,
          wordpress_username: data.wordpress_username,
          wordpress_password: data.wordpress_password,
          wordpress_default_category: data.wordpress_default_category,
          publishing_mode: (data.publishing_mode as 'automatic' | 'manual') || 'manual',
          automation_status: (data.automation_status as 'active' | 'inactive' | 'setup') || 'inactive',
          plan: (data.plan as 'free' | 'premium') || 'free',
          auto_enhance: data.auto_enhance || false,
          brand_settings: data.brand_settings ? (typeof data.brand_settings === 'string' ? JSON.parse(data.brand_settings) : data.brand_settings) : null,
          strategy_settings: data.strategy_settings ? (typeof data.strategy_settings === 'string' ? JSON.parse(data.strategy_settings) : data.strategy_settings) : null,
          website_analysis_data: data.website_analysis_data ? (typeof data.website_analysis_data === 'string' ? JSON.parse(data.website_analysis_data) : data.website_analysis_data) : null,
          airtable_table_id: data.airtable_table_id,
          activepieces_workflow_id: data.activepieces_workflow_id,
          audience_challenges: data.audience_challenges,
          audience_aspirations: data.audience_aspirations,
          youtube_api_key: data.youtube_api_key,
          created_at: data.created_at,
          updated_at: data.updated_at
        };

        console.log('useCustomerDataSafe: Customer data processed successfully. Customer ID:', customer.id);
        return customer;
      } catch (error: any) {
        console.error('useCustomerDataSafe: Query failed with error:');
        console.error('- Error type:', typeof error);
        console.error('- Error constructor:', error?.constructor?.name);
        console.error('- Error message:', error?.message);
        console.error('- Error code:', error?.code);
        console.error('- Error details:', error?.details);
        console.error('- Error hint:', error?.hint);
        console.error('- Full error object:', error);
        console.error('- Error stack:', error?.stack);
        throw error;
      }
    },
    enabled: !loading && !!user?.id,
    retry: 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};
