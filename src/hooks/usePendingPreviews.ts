
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export const usePendingPreviews = (customerId?: string) => {
  const { user } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [newSinceLastVisit, setNewSinceLastVisit] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadPendingCounts = useCallback(async () => {
    if (!user || !customerId) {
      setLoading(false);
      return;
    }

    try {
      // Get total pending previews
      const { data: pendingData, error: pendingError } = await supabase
        .from('article_previews')
        .select('id', { count: 'exact' })
        .eq('customer_id', customerId)
        .eq('status', 'pending');

      if (pendingError) {
        console.error('Error fetching pending previews:', pendingError);
        throw pendingError;
      }

      // Get user's last login to compare
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('last_login')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) {
        console.error('Error fetching profile data:', profileError);
        // Don't throw here, just continue without new count
      }

      // Get previews created since last login
      if (profileData?.last_login) {
        const { data: newData, error: newError } = await supabase
          .from('article_previews')
          .select('id', { count: 'exact' })
          .eq('customer_id', customerId)
          .eq('status', 'pending')
          .gte('created_at', profileData.last_login);

        if (newError) {
          console.error('Error fetching new previews:', newError);
        } else {
          setNewSinceLastVisit(newData?.length || 0);
        }
      }

      setPendingCount(pendingData?.length || 0);
    } catch (error) {
      console.error('Error loading pending preview counts:', error);
      setPendingCount(0);
      setNewSinceLastVisit(0);
    } finally {
      setLoading(false);
    }
  }, [user, customerId]);

  useEffect(() => {
    loadPendingCounts();

    // Set up real-time subscription for preview changes
    if (customerId && user) {
      const channel = supabase
        .channel(`preview-changes-${customerId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'article_previews',
            filter: `customer_id=eq.${customerId}`
          },
          () => {
            loadPendingCounts();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [loadPendingCounts, customerId, user]);

  return {
    pendingCount,
    newSinceLastVisit,
    loading,
    refresh: loadPendingCounts
  };
};
