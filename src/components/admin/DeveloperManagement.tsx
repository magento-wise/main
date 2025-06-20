
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { UserPlus, Trash2, Shield, AlertCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface DeveloperAccount {
  id: string;
  user_id: string;
  email: string;
  added_by: string | null;
  created_at: string;
  updated_at: string;
}

const DeveloperManagement = () => {
  const [newDeveloperEmail, setNewDeveloperEmail] = useState('');
  const queryClient = useQueryClient();

  // Fetch current developers list
  const { data: developers, isLoading } = useQuery({
    queryKey: ['developers'],
    queryFn: async () => {
      console.log('Fetching developers list...');
      
      const { data, error } = await supabase
        .from('developer_accounts')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching developers:', error);
        throw error;
      }
      
      console.log('Developers fetched:', data);
      return data as DeveloperAccount[] || [];
    }
  });

  // Add existing user as developer mutation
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
      setNewDeveloperEmail('');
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

  // Remove developer mutation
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

  const handleAddDeveloper = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newDeveloperEmail) {
      toast({
        title: "Validation Error",
        description: "Please provide an email address.",
        variant: "destructive"
      });
      return;
    }
    
    addDeveloperMutation.mutate({ email: newDeveloperEmail });
  };

  const handleRemoveDeveloper = (developerId: string) => {
    if (confirm('Are you sure you want to remove this developer? This action cannot be undone.')) {
      removeDeveloperMutation.mutate(developerId);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading developers...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Information Banner */}
      <Card className="bg-orange-500/10 border-orange-500/20">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-orange-400 mt-0.5" />
            <div>
              <p className="text-orange-300 text-sm">
                <strong>Important:</strong> You can only grant developer access to users who are registered as customers in the system. 
                If the user has an account but isn't a customer, they need to complete the customer registration process first.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Existing User as Developer */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <UserPlus className="w-5 h-5 mr-2" />
            Grant Developer Access
          </CardTitle>
          <CardDescription className="text-gray-300">
            Add an existing customer to the developers list. The user must be registered as a customer in the system.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleAddDeveloper} className="space-y-4">
            <div>
              <Label htmlFor="developerEmail" className="text-white">Customer Email Address</Label>
              <Input
                id="developerEmail"
                type="email"
                placeholder="Enter email of existing customer"
                value={newDeveloperEmail}
                onChange={(e) => setNewDeveloperEmail(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                required
              />
            </div>
            
            <Button
              type="submit"
              disabled={addDeveloperMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {addDeveloperMutation.isPending ? 'Adding...' : 'Grant Developer Access'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Current Developers List */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Current Developers ({developers?.length || 0})
          </CardTitle>
          <CardDescription className="text-gray-300">
            Users with developer access to the system
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {developers && developers.length > 0 ? (
            <div className="space-y-3">
              {developers.map((developer) => (
                <div
                  key={developer.id}
                  className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                      <Shield className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-white font-medium">{developer.email}</p>
                      <p className="text-gray-400 text-sm">
                        Added on {new Date(developer.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                      Developer
                    </Badge>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveDeveloper(developer.id)}
                      disabled={removeDeveloperMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">No additional developers have been added yet.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DeveloperManagement;
