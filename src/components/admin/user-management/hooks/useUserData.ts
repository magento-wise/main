
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logAuditAction, validateOwnerAccess } from '@/utils/securityUtils';

export const useUserData = () => {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      // Validate owner access before fetching sensitive data
      const isOwner = await validateOwnerAccess();
      if (!isOwner) {
        throw new Error('Unauthorized access to user data');
      }

      console.log('Fetching user data for admin...');

      // Get ALL users from auth.users table via profiles
      const { data: allProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (profilesError) {
        console.error('Error fetching profiles for admin:', profilesError);
      }

      console.log('ALL Profiles data for admin:', allProfiles?.length || 0, allProfiles);

      // Get customers data
      const { data: customers, error: customersError } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (customersError) {
        console.error('Error fetching customers for admin:', customersError);
        throw customersError;
      }

      console.log('ALL Customers data for admin:', customers?.length || 0, customers);

      // Create a comprehensive users array
      const allUsers = [];
      const processedUserIds = new Set();

      // First, add all customers (these are prioritized)
      if (customers && customers.length > 0) {
        for (const customer of customers) {
          const profile = allProfiles?.find(p => p.id === customer.user_id);
          
          allUsers.push({
            id: customer.user_id,
            email: customer.email,
            full_name: customer.full_name || profile?.full_name || 'Unknown',
            username: profile?.username || null,
            created_at: customer.created_at,
            type: 'customer',
            avatar_url: profile?.avatar_url || null,
            company: customer.company,
            last_sign_in: null,
            email_confirmed: true,
            customer_id: customer.id,
            automation_status: customer.automation_status,
            strategy_settings: customer.strategy_settings,
            wordpress_url: customer.wordpress_url
          });
          
          processedUserIds.add(customer.user_id);
        }
      }

      // Then add any profiles that don't have customer records
      if (allProfiles && allProfiles.length > 0) {
        for (const profile of allProfiles) {
          if (!processedUserIds.has(profile.id)) {
            // Try to get email from auth metadata or other sources
            allUsers.push({
              id: profile.id,
              email: 'No email available', // Profiles table doesn't have email
              full_name: profile.full_name || profile.username || 'Unknown User',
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
        }
      }

      console.log('Final ALL users result for admin:', allUsers.length, allUsers);

      // Log data access for audit purposes
      await logAuditAction(
        'USER_DATA_ACCESS',
        'profiles,customers',
        undefined,
        undefined,
        { 
          accessType: 'bulk_read', 
          timestamp: new Date().toISOString(),
          totalUsersFound: allUsers.length,
          customersCount: customers?.length || 0,
          profilesCount: allProfiles?.length || 0
        }
      );
      
      // Sort by creation date (newest first)
      return allUsers.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
    staleTime: 10 * 1000, // 10 seconds - very short to see updates quickly
    retry: 2,
  });
};
