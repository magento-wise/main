
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logAuditAction, validateOwnerAccess } from '@/utils/securityUtils';

// Define the auth user type based on Supabase's auth user structure
interface AuthUser {
  id: string;
  email?: string;
  created_at: string;
  last_sign_in_at?: string;
  email_confirmed_at?: string;
  user_metadata?: {
    full_name?: string;
    username?: string;
    avatar_url?: string;
  };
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

      // Get auth users data using admin access
      const { data: authData, error: authError } = await supabase.auth.admin.listUsers();
      
      if (authError) {
        console.error('Error fetching auth users:', authError);
      }

      // Get profiles data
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
        'auth.users,profiles,customers',
        undefined,
        undefined,
        { accessType: 'bulk_read', timestamp: new Date().toISOString() }
      );
      
      // Combine all user data sources
      const combinedUsers = [];
      
      // Start with auth users as the primary source
      const authUsers = authData?.users as AuthUser[] || [];
      
      authUsers.forEach(authUser => {
        // Find corresponding profile
        const profile = profiles?.find(p => p.id === authUser.id);
        
        // Find corresponding customer
        const customer = customers?.find(c => c.user_id === authUser.id);
        
        // Determine user type
        let userType = 'auth_user';
        if (customer) userType = 'customer';
        else if (profile) userType = 'profile';
        
        combinedUsers.push({
          id: authUser.id,
          email: authUser.email,
          full_name: customer?.full_name || profile?.full_name || authUser.user_metadata?.full_name || 'Unknown User',
          username: profile?.username || authUser.user_metadata?.username,
          created_at: authUser.created_at,
          type: userType,
          avatar_url: profile?.avatar_url || authUser.user_metadata?.avatar_url,
          company: customer?.company,
          last_sign_in: authUser.last_sign_in_at,
          email_confirmed: authUser.email_confirmed_at ? true : false
        });
      });
      
      // Add any customers that might not be in auth.users (shouldn't happen but just in case)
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
              email_confirmed: false
            });
          }
        });
      }
      
      // Sort by creation date (newest first)
      return combinedUsers.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  });
};
