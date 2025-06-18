
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Users, UserCheck, UserX, Mail, Calendar, Shield, RefreshCw } from 'lucide-react';
import { logAuditAction, validateOwnerAccess } from '@/utils/securityUtils';

const UserManagement = () => {
  const { toast } = useToast();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch all users with security validation
  const { data: users, isLoading, error, refetch } = useQuery({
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

  const handleSyncUsers = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      toast({
        title: "Users Synced",
        description: "User list has been refreshed successfully",
      });
    } catch (error) {
      toast({
        title: "Sync Failed",
        description: "Failed to refresh user list",
        variant: "destructive"
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleViewUser = async (user: any) => {
    // Log user access attempt
    await logAuditAction(
      'USER_VIEW_ATTEMPT',
      'profiles',
      user.id,
      undefined,
      { userEmail: user.email, timestamp: new Date().toISOString() }
    );
    
    toast({
      title: "User Details",
      description: `Viewing details for ${user.email || user.full_name}`,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading users...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-red-400">Error loading users: {error.message}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Security Warning Banner */}
      <Card className="bg-yellow-500/10 border-yellow-500/20">
        <CardContent className="flex items-center space-x-3 py-4">
          <Shield className="h-5 w-5 text-yellow-400" />
          <div>
            <p className="text-yellow-400 font-medium">Security Enhanced</p>
            <p className="text-yellow-300 text-sm">All user data access is logged and monitored</p>
          </div>
        </CardContent>
      </Card>

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">User Management</h2>
          <p className="text-gray-300">Manage platform users and their access</p>
        </div>
        <Button
          onClick={handleSyncUsers}
          disabled={isRefreshing}
          className="bg-purple-600 hover:bg-purple-700 text-white"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          Sync Users
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Total Users</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{users?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Profile Users</CardTitle>
            <UserCheck className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {users?.filter(u => u.type === 'profile' || u.type === 'customer').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Customer Users</CardTitle>
            <UserX className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {users?.filter(u => u.type === 'customer').length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">All Users</CardTitle>
          <CardDescription className="text-gray-300">
            Platform users from profiles and customers tables
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">User</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Email</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Type</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Company</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Created</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users?.map((user) => (
                  <tr key={user.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        {user.avatar_url ? (
                          <img 
                            src={user.avatar_url} 
                            alt={user.full_name || 'User'} 
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <Users className="w-4 h-4 text-purple-400" />
                          </div>
                        )}
                        <div>
                          <div className="text-white font-medium">
                            {user.full_name || user.username || 'Unknown User'}
                          </div>
                          <div className="text-gray-400 text-sm">
                            ID: {user.id.slice(0, 8)}...
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="text-white text-sm">
                          {user.email || 'No email'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge className={
                        user.type === 'customer' 
                          ? 'bg-green-500/20 text-green-400' 
                          : 'bg-blue-500/20 text-blue-400'
                      }>
                        {user.type}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-white text-sm">
                        {user.company || 'N/A'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-400 text-sm">
                          {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                        onClick={() => handleViewUser(user)}
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
                {(!users || users.length === 0) && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No users found in the system
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagement;
