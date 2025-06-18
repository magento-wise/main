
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

      // First get profiles data
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        // Continue even if profiles fail
      }

      // Get customers data for additional user info
      const { data: customers, error: customersError } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (customersError) {
        console.error('Error fetching customers:', customersError);
      }

      // Log data access for audit purposes
      await logAuditAction(
        'USER_DATA_ACCESS',
        'profiles',
        undefined,
        undefined,
        { accessType: 'bulk_read', timestamp: new Date().toISOString() }
      );
      
      // Combine profiles and customers data
      const combinedUsers = [];
      
      // Add profile users
      if (profiles) {
        profiles.forEach(profile => {
          combinedUsers.push({
            id: profile.id,
            email: 'N/A', // Can't access auth.users directly
            full_name: profile.full_name,
            username: profile.username,
            created_at: profile.created_at,
            type: 'profile',
            avatar_url: profile.avatar_url
          });
        });
      }
      
      // Add customer users (they might overlap with profiles)
      if (customers) {
        customers.forEach(customer => {
          // Check if this user already exists in profiles
          const existingUser = combinedUsers.find(u => u.id === customer.user_id);
          if (existingUser) {
            // Update existing user with customer data
            existingUser.email = customer.email;
            existingUser.company = customer.company;
            existingUser.type = 'customer';
          } else {
            // Add new user from customers
            combinedUsers.push({
              id: customer.user_id,
              email: customer.email,
              full_name: customer.full_name,
              company: customer.company,
              created_at: customer.created_at,
              type: 'customer'
            });
          }
        });
      }
      
      return combinedUsers;
    }
  });
};
