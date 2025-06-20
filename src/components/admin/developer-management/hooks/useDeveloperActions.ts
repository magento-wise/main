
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
      
      // Strategy 1: Look for user in customers table
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('user_id, email, id')
        .ilike('email', cleanEmail)
        .maybeSingle();
      
      console.log('Customer lookup result:', { customerData, customerError });
      
      if (customerData && customerData.user_id) {
        userId = customerData.user_id;
        console.log('Found user in customers table:', customerData);
      }
      
      // Strategy 2: If not found in customers, try clients table (legacy table)
      if (!userId) {
        console.log('User not found in customers, checking clients table...');
        
        const { data: clientData, error: clientError } = await supabase
          .from('clients')
          .select('id, email, name')
          .ilike('email', cleanEmail)
          .maybeSingle();
        
        console.log('Client lookup result:', { clientData, clientError });
        
        if (clientData) {
          // For clients table, the user_id would be the client's id
          userId = clientData.id;
          console.log('Found user in clients table:', clientData);
        }
      }
      
      // Strategy 3: If not found in customers or clients, try profiles table  
      if (!userId) {
        console.log('User not found in customers/clients, checking profiles...');
        
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, username, full_name')
          .ilike('username', cleanEmail)
          .maybeSingle();
        
        console.log('Profile lookup result:', { profileData, profileError });
        
        if (profileData) {
          userId = profileData.id;
          console.log('Found user in profiles table:', profileData);
        }
      }
      
      // Strategy 4: Try to find user by email in auth.users via profiles (if username matches email)
      if (!userId) {
        console.log('Checking if profiles has user with email as username...');
        
        const { data: authProfileData, error: authProfileError } = await supabase
          .from('profiles')
          .select('id, username, full_name')
          .eq('username', cleanEmail)
          .maybeSingle();
        
        console.log('Auth profile lookup result:', { authProfileData, authProfileError });
        
        if (authProfileData) {
          userId = authProfileData.id;
          console.log('Found user via exact email match in profiles:', authProfileData);
        }
      }
      
      // If we still don't have a userId, we cannot proceed
      if (!userId) {
        console.error('Could not find user_id for email:', cleanEmail);
        throw new Error(`User with email "${email}" was not found in the system. Please ensure the user has an account first.`);
      }
      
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
