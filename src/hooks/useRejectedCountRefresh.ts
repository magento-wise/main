import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

/**
 * Custom hook that provides a global way to refresh the rejected count
 * This can be used by any component that needs to update the rejected count
 * after performing delete or restore operations
 */
export const useRejectedCountRefresh = () => {
  const { user } = useAuth();

  const refreshRejectedCount = useCallback(async () => {
    if (!user) return;

    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Count rejected articles and previews for the current user's customer
      const [articlesResponse, previewsResponse] = await Promise.all([
        supabase
          .from('articles')
          .select('id', {
            count: 'exact',
            head: true
          })
          .eq('user_id', customer.user_id)
          .eq('status', 'rejected'),
        supabase
          .from('article_previews')
          .select('id', {
            count: 'exact',
            head: true
          })
          .eq('user_id', user.id)
          .eq('status', 'rejected')
      ]);

      const articlesCount = articlesResponse.count || 0;
      const previewsCount = previewsResponse.count || 0;
      const totalCount = articlesCount + previewsCount;

      console.log('🔄 Rejected Count Refreshed:', {
        articlesCount,
        previewsCount,
        totalCount,
        customerId: customer.id,
        userId: user.id,
        debug: 'Count hook executing'
      });

      // Dispatch a custom event to notify SystemHealthIndicator
      window.dispatchEvent(new CustomEvent('rejectedCountUpdated', {
        detail: { count: totalCount }
      }));

      return totalCount;
    } catch (error) {
      console.error('Error refreshing rejected count:', error);
      return 0;
    }
  }, [user]);

  return { refreshRejectedCount };
}; 