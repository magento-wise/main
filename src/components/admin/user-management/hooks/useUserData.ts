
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

      // Get profiles data (users who have signed up)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Get customers data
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
        'profiles,customers',
        undefined,
        undefined,
        { accessType: 'bulk_read', timestamp: new Date().toISOString() }
      );
      
      // Combine all user data sources
      const combinedUsers = [];
      
      // Start with profiles as the primary source (all authenticated users should have a profile)
      const profileUsers = profiles as ProfileUser[] || [];
      
      profileUsers.forEach(profile => {
        // Find corresponding customer
        const customer = customers?.find(c => c.user_id === profile.id);
        
        // Determine user type
        let userType = 'profile';
        if (customer) userType = 'customer';
        
        combinedUsers.push({
          id: profile.id,
          email: customer?.email || 'N/A', // Email comes from customer record
          full_name: customer?.full_name || profile.full_name || 'Unknown User',
          username: profile.username,
          created_at: profile.created_at,
          type: userType,
          avatar_url: profile.avatar_url,
          company: customer?.company,
          last_sign_in: null, // Not available without admin access
          email_confirmed: true // Assume true if they have a profile
        });
      });
      
      // Add any customers that might not have profiles (shouldn't happen but just in case)
      if (customers) {
        customers.forEach(customer => {
          const existingUser = combinedUsers.find(u => u.id === customer.user_id);
          if (!existingUser) {
            combinedUsers.push({
              id: customer.user_id,
              email: customer.email,
              full_name: customer.full_name,
              company: customer.company,
              created_at: customer.created_at,
              type: 'customer_orphaned',
              username: null,
              avatar_url: null,
              last_sign_in: null,
              email_confirmed: true
            });
          }
        });
      }
      
      // Sort by creation date (newest first)
      return combinedUsers.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  });
};
