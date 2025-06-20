
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const useDeveloperActions = () => {
  const queryClient = useQueryClient();

  const addDeveloperMutation = useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      console.log('Adding user as developer:', email);
      
      // Trim whitespace and convert to lowercase for consistent matching
      const cleanEmail = email.trim().toLowerCase();
      console.log('Cleaned email for lookup:', cleanEmail);
      
      let userId = null;
      let foundInTable = null;
      
      // Strategy 1: Look for user in customers table first
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('user_id, email, id, full_name')
        .ilike('email', cleanEmail)
        .maybeSingle();
      
      console.log('Customer lookup result:', { customerData, customerError });
      
      if (customerData) {
        // Check if user_id exists and is valid
        if (customerData.user_id && customerData.user_id.length > 0) {
          userId = customerData.user_id;
          foundInTable = 'customers';
          console.log('Found user in customers table with valid user_id:', customerData);
        } else {
          console.log('Customer found but user_id is null/empty, checking profiles...');
          
          // Try to find the user in profiles table using the customer's email
          const { data: profileByEmail, error: profileError } = await supabase
            .from('profiles')
            .select('id, username, full_name')
            .ilike('username', cleanEmail)
            .maybeSingle();
          
          console.log('Profile lookup for customer email:', { profileByEmail, profileError });
          
          if (profileByEmail) {
            // Update the customer record with the found user_id
            const { error: updateError } = await supabase
              .from('customers')
              .update({ user_id: profileByEmail.id })
              .eq('id', customerData.id);
            
            if (updateError) {
              console.error('Failed to update customer with user_id:', updateError);
            } else {
              console.log('Updated customer record with user_id from profiles');
              userId = profileByEmail.id;
              foundInTable = 'customers (updated)';
            }
          }
        }
      }
      
      // Strategy 2: If not found in customers or no valid user_id, try profiles table directly
      if (!userId) {
        console.log('User not found in customers or no valid user_id, checking profiles by username...');
        
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, username, full_name')
          .ilike('username', cleanEmail)
          .maybeSingle();
        
        console.log('Profile lookup result:', { profileData, profileError });
        
        if (profileData) {
          userId = profileData.id;
          foundInTable = 'profiles';
          console.log('Found user in profiles table:', profileData);
        }
      }
      
      // Strategy 3: Try exact email match in profiles username
      if (!userId) {
        console.log('Checking if profiles has user with exact email as username...');
        
        const { data: authProfileData, error: authProfileError } = await supabase
          .from('profiles')
          .select('id, username, full_name')
          .eq('username', cleanEmail)
          .maybeSingle();
        
        console.log('Auth profile lookup result:', { authProfileData, authProfileError });
        
        if (authProfileData) {
          userId = authProfileData.id;
          foundInTable = 'profiles';
          console.log('Found user via exact email match in profiles:', authProfileData);
        }
      }
      
      // If we still don't have a userId, we cannot proceed
      if (!userId) {
        console.error('Could not find user_id for email:', cleanEmail);
        console.log('Available tables searched: customers, profiles');
        throw new Error(`User with email "${email}" was not found in the system. The user must first create an account or be registered as a customer before being granted developer access.`);
      }
      
      console.log(`User found in ${foundInTable} table with user_id:`, userId);
      
      // Check if already a developer
      const { data: existingDev, error: checkError } = await supabase
        .from('developer_accounts')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (checkError) {
        console.error('Error checking existing developer:', checkError);
        throw new Error('Error checking if user is already a developer');
      }
      
      if (existingDev) {
        throw new Error('User is already a developer');
      }
      
      // Add to developer_accounts table with the found user_id
      const insertData = {
        email: cleanEmail,
        user_id: userId,
        added_by: (await supabase.auth.getUser()).data.user?.id
      };
      
      console.log('Inserting developer account with data:', insertData);
      
      const { data, error } = await supabase
        .from('developer_accounts')
        .insert(insertData)
        .select()
        .single();
      
      if (error) {
        console.error('Error adding to developer_accounts:', error);
        throw error;
      }
      
      console.log('Developer account created successfully:', data);
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Developer Added",
        description: "User has been granted developer access successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['developers'] });
    },
    onError: (error: any) => {
      console.error('Failed to add developer:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add developer account.",
        variant: "destructive"
      });
    }
  });

  const removeDeveloperMutation = useMutation({
    mutationFn: async (developerId: string) => {
      console.log('Removing developer:', developerId);
      
      const { error } = await supabase
        .from('developer_accounts')
        .delete()
        .eq('id', developerId);
      
      if (error) {
        console.error('Error removing developer:', error);
        throw error;
      }
      
      console.log('Developer removed successfully');
    },
    onSuccess: () => {
      toast({
        title: "Developer Removed",
        description: "Developer access has been revoked successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['developers'] });
    },
    onError: (error: any) => {
      console.error('Failed to remove developer:', error);
      toast({
        title: "Error",
        description: "Failed to remove developer account.",
        variant: "destructive"
      });
    }
  });

  return {
    addDeveloperMutation,
    removeDeveloperMutation
  };
};
