
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export const usePendingPreviews = (customerId?: string) => {
  const { user } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [newSinceLastVisit, setNewSinceLastVisit] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadPendingCounts = async () => {
    if (!user || !customerId) return;

    try {
      // Get total pending previews
      const { data: pendingData, error: pendingError } = await supabase
        .from('article_previews')
        .select('id', { count: 'exact' })
        .eq('customer_id', customerId)
        .eq('status', 'pending');

      if (pendingError) throw pendingError;

      // Get user's last login to compare
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('last_login')
        .eq('id', user.id)
        .single();

      if (profileError) throw profileError;

      // Get previews created since last login
      if (profileData?.last_login) {
        const { data: newData, error: newError } = await supabase
          .from('article_previews')
          .select('id', { count: 'exact' })
          .eq('customer_id', customerId)
          .eq('status', 'pending')
          .gte('created_at', profileData.last_login);

        if (newError) throw newError;
        setNewSinceLastVisit(newData?.length || 0);
      }

      setPendingCount(pendingData?.length || 0);
    } catch (error) {
      console.error('Error loading pending preview counts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingCounts();

    // Set up real-time subscription for preview changes
    if (customerId) {
      const channel = supabase
        .channel('preview-changes')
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
  }, [user, customerId]);

  return {
    pendingCount,
    newSinceLastVisit,
    loading,
    refresh: loadPendingCounts
  };
};
