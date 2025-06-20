
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const useDeveloperActions = () => {
  const queryClient = useQueryClient();

  const addDeveloperMutation = useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      console.log('Adding existing user as developer:', email);
      
      let userId = null;
      let foundInTable = '';
      
      // First, try to find user in customers table
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('user_id, email')
        .eq('email', email)
        .maybeSingle();
      
      console.log('Customer lookup result:', { customerData, customerError });
      
      if (customerData) {
        userId = customerData.user_id;
        foundInTable = 'customers';
        console.log('Found user in customers table:', customerData);
      } else {
        // If not found in customers, try to find in profiles table
        // Since profiles doesn't have email, we need to get all profiles and match with auth users
        console.log('User not found in customers, checking profiles...');
        
        const { data: allProfiles, error: profilesError } = await supabase
          .from('profiles')
          .select('*');
        
        console.log('All profiles:', allProfiles);
        
        if (profilesError) {
          console.error('Error fetching profiles:', profilesError);
        }
        
        // For now, if not in customers table, we'll ask them to register as a customer first
        if (!customerData) {
          throw new Error(`User with email "${email}" was not found in the customers table. Please ensure they have completed the full registration process and have a customer account before adding them as a developer.`);
        }
      }
      
      if (!userId) {
        throw new Error('User with this email does not exist in the system. They need to register first.');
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
      
      // Add to developer_accounts table
      const { data, error } = await supabase
        .from('developer_accounts')
        .insert({
          user_id: userId,
          email: email,
          added_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single();
      
      if (error) {
        console.error('Error adding to developer_accounts:', error);
        throw error;
      }
      
      console.log(`Developer account created from ${foundInTable} table:`, data);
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
