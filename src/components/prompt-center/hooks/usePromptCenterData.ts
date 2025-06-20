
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

      // Get all profiles (users who have signed up)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Combine all user data
      const combinedUsers = [];
      const seenUserIds = new Set();

      // Start with customers as they contain the business data we need
      if (customers) {
        customers.forEach(customer => {
          seenUserIds.add(customer.user_id);
          
          // Find corresponding profile data
          const profile = profiles?.find(p => p.id === customer.user_id);
          
          combinedUsers.push({
            id: customer.user_id,
            user_id: customer.user_id,
            email: customer.email,
            full_name: customer.full_name,
            username: profile?.username,
            avatar_url: profile?.avatar_url,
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

      // Add any profiles that might not have customer records (edge case)
      if (profiles) {
        profiles.forEach(profile => {
          if (!seenUserIds.has(profile.id)) {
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

      console.log('Combined users data for prompts:', combinedUsers);

      return combinedUsers || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
