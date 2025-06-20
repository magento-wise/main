
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { validateOwnerAccess } from '@/utils/securityUtils';

export const usePromptCenterData = () => {
  return useQuery({
    queryKey: ['prompt-center-data'],
    queryFn: async () => {
      // Validate owner access for viewing the prompt center
      const isOwner = await validateOwnerAccess();
      if (!isOwner) {
        throw new Error('Unauthorized access to prompt center');
      }

      console.log('Fetching all users for prompt center...');

      // Get all customers first as they are the primary data source
      const { data: customers, error: customersError } = await supabase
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

      if (customersError) {
        console.error('Error fetching customers:', customersError);
        throw customersError;
      }

      console.log('Customers fetched:', customers?.length || 0, customers);

      // Get all profiles (users who have signed up)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      console.log('Profiles fetched:', profiles?.length || 0, profiles);

      // Create combined users array - prioritize customers table
      const combinedUsers = [];

      // Add all customers first
      if (customers && customers.length > 0) {
        customers.forEach(customer => {
          // Find corresponding profile data
          const profile = profiles?.find(p => p.id === customer.user_id);
          
          combinedUsers.push({
            id: customer.user_id,
            user_id: customer.user_id,
            email: customer.email,
            full_name: customer.full_name,
            username: profile?.username || null,
            avatar_url: profile?.avatar_url || null,
            company: customer.company,
            created_at: customer.created_at,
            updated_at: customer.updated_at,
            // Customer-specific data
            wordpress_url: customer.wordpress_url,
            strategy_settings: customer.strategy_settings,
            website_analysis_data: customer.website_analysis_data,
            brand_settings: customer.brand_settings,
            automation_status: customer.automation_status,
            youtube_channels: customer.youtube_channels,
            // Indicate the source of data
            hasCustomerData: true,
            hasProfileData: !!profile,
            // Include customer ID for reference
            customer_id: customer.id
          });
        });
      }

      // Track which user IDs we've already added from customers
      const addedUserIds = new Set(customers?.map(c => c.user_id) || []);

      // Add any profiles that don't have customer records (rare edge case)
      if (profiles && profiles.length > 0) {
        profiles.forEach(profile => {
          if (!addedUserIds.has(profile.id)) {
            combinedUsers.push({
              id: profile.id,
              user_id: profile.id,
              email: 'No email',
              full_name: profile.full_name || 'Unknown User',
              username: profile.username,
              avatar_url: profile.avatar_url,
              company: null,
              created_at: profile.created_at,
              updated_at: profile.updated_at,
              // Customer-specific data
              wordpress_url: null,
              strategy_settings: null,
              website_analysis_data: null,
              brand_settings: null,
              automation_status: null,
              youtube_channels: null,
              // Indicate the source of data
              hasCustomerData: false,
              hasProfileData: true,
              customer_id: null
            });
          }
        });
      }

      console.log('Final combined users for prompt center:', combinedUsers.length, combinedUsers);

      return combinedUsers || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
