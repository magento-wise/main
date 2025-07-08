
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logAuditAction, validateOwnerAccess } from '@/utils/securityUtils';

export const useUserData = () => {
  const queryClient = useQueryClient();

  // Set up real-time subscriptions to invalidate cache when users change
  useEffect(() => {
    console.log('Setting up real-time subscriptions for user data...');

    // Subscribe to profiles table changes
    const profilesChannel = supabase
      .channel('profiles-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          console.log('Profiles table changed:', payload);
          // Invalidate the user data cache to trigger a refetch
          queryClient.invalidateQueries({ queryKey: ['admin-users'] });
        }
      )
      .subscribe();

    // Subscribe to customers table changes
    const customersChannel = supabase
      .channel('customers-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'customers'
        },
        (payload) => {
          console.log('Customers table changed:', payload);
          // Invalidate the user data cache to trigger a refetch
          queryClient.invalidateQueries({ queryKey: ['admin-users'] });
        }
      )
      .subscribe();

    // Cleanup subscriptions on unmount
    return () => {
      console.log('Cleaning up real-time subscriptions...');
      supabase.removeChannel(profilesChannel);
      supabase.removeChannel(customersChannel);
    };
  }, [queryClient]);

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
            allUsers.push({
              id: profile.id,
              email: null, // No email available for profile-only users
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
    staleTime: 30 * 1000, // 30 seconds - increased since we have real-time updates
    retry: 2,
  });
};
