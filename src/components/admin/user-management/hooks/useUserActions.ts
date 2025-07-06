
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
      // Get customer ID for this user - use maybeSingle to handle cases where no customer exists
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (customerError) {
        console.error('Error fetching customer:', customerError);
        // Continue with deletion even if customer lookup fails
      }

      console.log('Deleting user:', user.id, 'with customer:', customer?.id);

      // Delete all related data in correct order to handle foreign key constraints
      
      // 1. Delete user-specific data (handle errors individually)
      try {
        await supabase.from('user_generation_stats').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete user_generation_stats:', err);
      }

      try {
        await supabase.from('user_limit_overrides').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete user_limit_overrides:', err);
      }

      try {
        await supabase.from('token_transactions').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete token_transactions:', err);
      }

      try {
        await supabase.from('ai_service_usage').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete ai_service_usage:', err);
      }

      try {
        await supabase.from('user_api_keys').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete user_api_keys:', err);
      }

      try {
        await supabase.from('user_banner_settings').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete user_banner_settings:', err);
      }

      try {
        await supabase.from('article_previews').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete article_previews:', err);
      }

      try {
        await supabase.from('notifications').delete().eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete notifications:', err);
      }

      // 2. Delete customer-related data if customer exists
      if (customer?.id) {
        try {
          await supabase.from('article_banners').delete().eq('customer_id', customer.id);
        } catch (err) {
          console.error('Failed to delete article_banners:', err);
        }

        try {
          await supabase.from('seo_keywords').delete().eq('customer_id', customer.id);
        } catch (err) {
          console.error('Failed to delete seo_keywords:', err);
        }

        try {
          await supabase.from('support_tickets').delete().eq('customer_id', customer.id);
        } catch (err) {
          console.error('Failed to delete support_tickets:', err);
        }

        try {
          await supabase.from('reviews').delete().eq('customer_id', customer.id);
        } catch (err) {
          console.error('Failed to delete reviews:', err);
        }

        try {
          await supabase.from('platform_connections').delete().eq('customer_id', customer.id);
        } catch (err) {
          console.error('Failed to delete platform_connections:', err);
        }

        try {
          await supabase.from('articles').delete().eq('customer_id', customer.id);
        } catch (err) {
          console.error('Failed to delete articles:', err);
        }
        
        // Delete customer record
        try {
          await supabase.from('customers').delete().eq('id', customer.id);
        } catch (err) {
          console.error('Failed to delete customer:', err);
        }
      }

      // 3. Delete profile
      try {
        const { error } = await supabase
          .from('profiles')
          .delete()
          .eq('id', user.id);
        
        if (error) {
          console.error('Error deleting profile:', error);
        }
      } catch (err) {
        console.error('Failed to delete profile:', err);
      }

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
