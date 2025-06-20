
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logAuditAction, validateOwnerAccess } from '@/utils/securityUtils';

// Define the profile type based on our profiles table
interface ProfileUser {
  id: string;
  email?: string;
  full_name?: string;
  username?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

// Define the customer type based on our customers table
interface CustomerUser {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  company?: string;
  created_at: string;
  updated_at: string;
}

export const useUserData = () => {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      // Validate owner access before fetching sensitive data
      const isOwner = await validateOwnerAccess();
      if (!isOwner) {
        throw new Error('Unauthorized access to user data');
      }

      console.log('Fetching user data...');

      // Get profiles data (users who have signed up)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      } else {
        console.log('Profiles data:', profiles);
      }

      // Get customers data
      const { data: customers, error: customersError } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (customersError) {
        console.error('Error fetching customers:', customersError);
      } else {
        console.log('Customers data:', customers);
      }

      // Log data access for audit purposes
      await logAuditAction(
        'USER_DATA_ACCESS',
        'profiles,customers',
        undefined,
        undefined,
        { accessType: 'bulk_read', timestamp: new Date().toISOString() }
      );
      
      // Combine all user data sources
      const combinedUsers = [];
      
      // Create a map to track users we've seen
      const seenUsers = new Set();
      
      // Start with customers as they are the primary data source
      if (customers) {
        customers.forEach(customer => {
          seenUsers.add(customer.user_id);
          
          // Find corresponding profile
          const profile = profiles?.find(p => p.id === customer.user_id);
          
          combinedUsers.push({
            id: customer.user_id,
            email: customer.email,
            full_name: customer.full_name,
            username: profile?.username,
            created_at: customer.created_at,
            type: 'customer',
            avatar_url: profile?.avatar_url,
            company: customer.company,
            last_sign_in: null, // Not available without admin access
            email_confirmed: true, // Assume true if they are customers
            // Include customer data for additional context
            customer_id: customer.id,
            automation_status: customer.automation_status,
            strategy_settings: customer.strategy_settings,
            wordpress_url: customer.wordpress_url
          });
        });
      }
      
      // Add any profiles that might not have customer records (edge case)
      if (profiles) {
        profiles.forEach(profile => {
          if (!seenUsers.has(profile.id)) {
            combinedUsers.push({
              id: profile.id,
              email: 'N/A',
              full_name: profile.full_name || 'Unknown User',
              username: profile.username,
              created_at: profile.created_at,
              type: 'profile_only',
              avatar_url: profile.avatar_url,
              company: null,
              last_sign_in: null,
              email_confirmed: true,
              customer_id: null,
              automation_status: null,
              strategy_settings: null,
              wordpress_url: null
            });
          }
        });
      }
      
      console.log('Combined users result:', combinedUsers);
      
      // Sort by creation date (newest first)
      return combinedUsers.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  });
};
