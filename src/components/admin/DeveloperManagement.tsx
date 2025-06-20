
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { UserPlus, Trash2, Shield } from 'lucide-react';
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
  const [newDeveloperPassword, setNewDeveloperPassword] = useState('');
  const [isAdding, setIsAdding] = useState(false);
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

  // Add new developer mutation
  const addDeveloperMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      console.log('Adding new developer:', email);
      
      // First create the auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true
      });
      
      if (authError) {
        console.error('Error creating auth user:', authError);
        throw authError;
      }
      
      console.log('Auth user created:', authData.user?.id);
      
      // Then add to developer_accounts table
      const { data, error } = await supabase
        .from('developer_accounts')
        .insert({
          user_id: authData.user!.id,
          email: email,
          added_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single();
      
      if (error) {
        console.error('Error adding to developer_accounts:', error);
        throw error;
      }
      
      console.log('Developer account created:', data);
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Developer Added",
        description: "New developer account has been created successfully."
      });
      setNewDeveloperEmail('');
      setNewDeveloperPassword('');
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
        description: "Developer account has been removed successfully."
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
    
    if (!newDeveloperEmail || !newDeveloperPassword) {
      toast({
        title: "Validation Error",
        description: "Please provide both email and password.",
        variant: "destructive"
      });
      return;
    }
    
    if (newDeveloperPassword.length < 6) {
      toast({
        title: "Validation Error",
        description: "Password must be at least 6 characters long.",
        variant: "destructive"
      });
      return;
    }
    
    setIsAdding(true);
    addDeveloperMutation.mutate({
      email: newDeveloperEmail,
      password: newDeveloperPassword
    });
    setIsAdding(false);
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
      {/* Add New Developer */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <UserPlus className="w-5 h-5 mr-2" />
            Add New Developer
          </CardTitle>
          <CardDescription className="text-gray-300">
            Grant developer access to another user. They will have access to all developer menu functions.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleAddDeveloper} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="developerEmail" className="text-white">Email Address</Label>
                <Input
                  id="developerEmail"
                  type="email"
                  placeholder="developer@example.com"
                  value={newDeveloperEmail}
                  onChange={(e) => setNewDeveloperEmail(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="developerPassword" className="text-white">Password</Label>
                <Input
                  id="developerPassword"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={newDeveloperPassword}
                  onChange={(e) => setNewDeveloperPassword(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                  minLength={6}
                  required
                />
              </div>
            </div>
            
            <Button
              type="submit"
              disabled={isAdding || addDeveloperMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isAdding || addDeveloperMutation.isPending ? 'Adding...' : 'Add Developer'}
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
