
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { logAuditAction } from '@/utils/securityUtils';
import { supabase } from '@/integrations/supabase/client';

export const useUserActions = (refetch: () => Promise<any>) => {
  const navigate = useNavigate();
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

  const handleViewWorkflow = async (user: any) => {
    // Log workflow view attempt
    await logAuditAction(
      'USER_WORKFLOW_VIEW',
      'profiles',
      user.id,
      undefined,
      { userEmail: user.email, timestamp: new Date().toISOString() }
    );
    
    // Navigate to workflow monitor
    navigate(`/admin/users/${user.id}/workflow`);
  };

  const handleDeleteUser = async (user: any) => {
    if (!confirm(`Are you sure you want to delete user "${user.full_name || user.email}"? This action cannot be undone and will remove ALL related data including articles, settings, and transaction history.`)) {
      return;
    }

    try {
      console.log('🗑️ Starting user deletion process via edge function...');
      
      // Call the delete-user edge function instead of handling it client-side
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { userId: user.id }
      });

      if (error) {
        throw error;
      }

      if (!data.success) {
        throw new Error(data.error || 'Failed to delete user');
      }

      console.log('✅ User deletion completed successfully');
      
      // Log the deletion action
      await logAuditAction(
        'USER_DELETE_COMPLETE',
        'auth.users',
        user.id,
        { 
          userEmail: user.email, 
          userFullName: user.full_name,
          deletedAt: new Date().toISOString()
        },
        undefined
      );
      
      toast({
        title: "User Deleted",
        description: `User "${user.full_name || user.email}" and all related data have been successfully deleted.`,
      });

      // Refresh the user list
      await refetch();

    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast({
        title: "Delete Failed",
        description: error.message || "User not allowed",
        variant: "destructive"
      });
    }
  };

  return {
    isRefreshing,
    handleSyncUsers,
    handleViewUser,
    handleViewWorkflow,
    handleDeleteUser
  };
};
