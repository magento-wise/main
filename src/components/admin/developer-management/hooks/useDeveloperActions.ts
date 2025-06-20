
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const useDeveloperActions = () => {
  const queryClient = useQueryClient();

  const addDeveloperMutation = useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      console.log('Adding existing user as developer:', email);
      
      // Trim whitespace and convert to lowercase for consistent matching
      const cleanEmail = email.trim().toLowerCase();
      console.log('Cleaned email for lookup:', cleanEmail);
      
      let userId = null;
      
      // First, try to find user in customers table (preferred but not required)
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('user_id, email, id')
        .ilike('email', cleanEmail)
        .maybeSingle();
      
      console.log('Customer lookup result:', { customerData, customerError });
      
      if (customerData) {
        userId = customerData.user_id;
        console.log('Found user in customers table:', customerData);
      } else {
        // If not found in customers, try to find in profiles table
        console.log('User not found in customers, checking profiles...');
        
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, username, full_name')
          .ilike('username', cleanEmail)
          .maybeSingle();
        
        console.log('Profile lookup result:', { profileData, profileError });
        
        if (profileData) {
          userId = profileData.id;
          console.log('Found user in profiles table:', profileData);
        } else {
          // As a last resort, we'll create the developer account with the email
          // and let them complete their profile later
          console.log('User not found in existing tables, will create developer account anyway');
        }
      }
      
      // Check if already a developer
      if (userId) {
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
      }
      
      // Add to developer_accounts table
      const insertData: any = {
        email: cleanEmail,
        added_by: (await supabase.auth.getUser()).data.user?.id
      };
      
      if (userId) {
        insertData.user_id = userId;
      }
      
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
