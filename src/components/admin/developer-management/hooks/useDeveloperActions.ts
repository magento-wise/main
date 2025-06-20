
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
      
      // First, try to find user in customers table with exact email match
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('user_id, email, id')
        .ilike('email', cleanEmail) // Use case-insensitive like match
        .maybeSingle();
      
      console.log('Customer lookup result:', { customerData, customerError });
      
      if (customerError) {
        console.error('Error looking up customer:', customerError);
        throw new Error('Error searching for user in customer records');
      }
      
      if (customerData) {
        userId = customerData.user_id;
        console.log('Found user in customers table:', customerData);
      } else {
        // Let's also try exact match in case ilike doesn't work as expected
        console.log('Trying exact match lookup...');
        const { data: exactMatch, error: exactError } = await supabase
          .from('customers')
          .select('user_id, email, id')
          .eq('email', cleanEmail)
          .maybeSingle();
        
        console.log('Exact match result:', { exactMatch, exactError });
        
        if (exactMatch) {
          userId = exactMatch.user_id;
          console.log('Found user with exact match:', exactMatch);
        } else {
          // Let's get all customers to see what emails we have
          console.log('User not found. Fetching all customers for debugging...');
          const { data: allCustomers } = await supabase
            .from('customers')
            .select('email, user_id, id');
          
          console.log('All customers in database:', allCustomers);
          console.log('Looking for email:', cleanEmail);
          
          const manualMatch = allCustomers?.find(customer => 
            customer.email.toLowerCase().trim() === cleanEmail
          );
          console.log('Manual match result:', manualMatch);
          
          if (manualMatch) {
            userId = manualMatch.user_id;
            console.log('Found user via manual matching:', manualMatch);
          } else {
            throw new Error(`User with email "${email}" was not found in the customers table. Please ensure they have completed the full registration process and have a customer account before adding them as a developer.`);
          }
        }
      }
      
      if (!userId) {
        throw new Error('User ID could not be determined from customer record');
      }
      
      console.log('Using user ID:', userId);
      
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
          email: cleanEmail,
          added_by: (await supabase.auth.getUser()).data.user?.id
        })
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
