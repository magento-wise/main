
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
    if (!confirm(`Are you sure you want to delete user "${user.full_name || user.email}"? This action cannot be undone and will remove ALL related data including articles, settings, and transaction history.`)) {
      return;
    }

    try {
      // Get customer ID for this user
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      // Delete all related data in correct order to handle foreign key constraints
      
      // 1. Delete user-specific data
      await supabase.from('user_generation_stats').delete().eq('user_id', user.id);
      await supabase.from('user_limit_overrides').delete().eq('user_id', user.id);
      await supabase.from('token_transactions').delete().eq('user_id', user.id);
      await supabase.from('ai_service_usage').delete().eq('user_id', user.id);
      await supabase.from('user_api_keys').delete().eq('user_id', user.id);
      await supabase.from('user_banner_settings').delete().eq('user_id', user.id);
      await supabase.from('article_previews').delete().eq('user_id', user.id);
      await supabase.from('notifications').delete().eq('user_id', user.id);

      // 2. Delete customer-related data if customer exists
      if (customer?.id) {
        await supabase.from('article_banners').delete().eq('customer_id', customer.id);
        await supabase.from('seo_keywords').delete().eq('customer_id', customer.id);
        await supabase.from('support_tickets').delete().eq('customer_id', customer.id);
        await supabase.from('reviews').delete().eq('customer_id', customer.id);
        await supabase.from('platform_connections').delete().eq('customer_id', customer.id);
        
        // Delete articles (this will also handle article_banners via foreign key)
        await supabase.from('articles').delete().eq('customer_id', customer.id);
        
        // Delete customer record
        await supabase.from('customers').delete().eq('id', customer.id);
      }

      // 3. Delete profile
      await supabase.from('profiles').delete().eq('id', user.id);

      // 4. Finally delete from auth.users
      const { error } = await supabase.auth.admin.deleteUser(user.id);
      
      if (error) {
        throw error;
      }

      // Log the deletion action
      await logAuditAction(
        'USER_DELETE_COMPLETE',
        'auth.users',
        user.id,
        { 
          userEmail: user.email, 
          userFullName: user.full_name,
          customerId: customer?.id,
          deletedAt: new Date().toISOString()
        },
        undefined
      );

      toast({
        title: "User Completely Deleted",
        description: `User ${user.email || user.full_name} and all related data has been permanently deleted`,
      });

      // Refresh the user list
      await refetch();
      
    } catch (error: any) {
      console.error('Error deleting user and related data:', error);
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to completely delete user and related data",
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
