import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export interface PreviewLimits {
  can_preview: boolean;
  previews_used: number;
  previews_limit: number;
  reset_time: string;
}

export const useBannerPreviewLimits = () => {
  const { user } = useAuth();
  const [limits, setLimits] = useState<PreviewLimits | null>(null);
  const [loading, setLoading] = useState(false);

  const checkLimits = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase.rpc('check_daily_preview_limit', {
        p_user_id: user.id
      });

      if (error) throw error;
      
      if (data && data.length > 0) {
        setLimits(data[0]);
      }
    } catch (error) {
      console.error('Error checking preview limits:', error);
      toast({
        title: "Error",
        description: "Failed to check preview limits",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const incrementUsage = async () => {
    if (!user) return false;

    try {
      // Get customer_id
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      const { data, error } = await supabase.rpc('increment_preview_usage', {
        p_user_id: user.id,
        p_customer_id: customerData.id
      });

      if (error) throw error;

      if (data) {
        // Refresh limits after increment
        await checkLimits();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error incrementing preview usage:', error);
      toast({
        title: "Error",
        description: "Failed to track preview usage",
        variant: "destructive"
      });
      return false;
    }
  };

  const getTimeUntilReset = () => {
    if (!limits?.reset_time) return null;
    
    const resetTime = new Date(limits.reset_time);
    const now = new Date();
    const diff = resetTime.getTime() - now.getTime();
    
    if (diff <= 0) return "Available now";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  useEffect(() => {
    checkLimits();
  }, [user]);

  return {
    limits,
    loading,
    checkLimits,
    incrementUsage,
    getTimeUntilReset
  };
};