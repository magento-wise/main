
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { logAuditAction } from '@/utils/securityUtils';
import { supabase } from '@/integrations/supabase/client';

export const useUserActions = (refetch: () => Promise<any>) => {
  const { toast } = useToast();
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  const handleDeleteUser = async (user: any) => {
    if (!confirm(`Are you sure you want to delete user "${user.full_name || user.email}"? This action cannot be undone.`)) {
      return;
    }

    try {
      // Delete from auth.users table (this will cascade to profiles and customers)
      const { error } = await supabase.auth.admin.deleteUser(user.id);
      
      if (error) {
        throw error;
      }

      // Log the deletion action
      await logAuditAction(
        'USER_DELETE',
        'auth.users',
        user.id,
        { userEmail: user.email, userFullName: user.full_name },
        undefined
      );

      toast({
        title: "User Deleted",
        description: `User ${user.email || user.full_name} has been deleted successfully`,
      });

      // Refresh the user list
      await refetch();
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to delete user",
        variant: "destructive"
      });
    }
  };

  return {
    isRefreshing,
    handleSyncUsers,
    handleViewUser,
    handleDeleteUser
  };
};
