import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface BillingPlan {
  id: string;
  name: string;
  price_usd: number;
  description: string;
  scan_frequency_minutes: number;
  max_channels: number;
  max_articles_per_month: number;
  max_users: number;
  active: boolean;
}

interface UserLimits {
  max_channels: number;
  max_articles_per_month: number;
  scan_frequency_minutes: number;
  plan_name: string;
}

export const useBillingPlan = () => {
  const { user } = useAuth();
  const [userLimits, setUserLimits] = useState<UserLimits | null>(null);
  const [availablePlans, setAvailablePlans] = useState<BillingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchUserLimits();
      fetchAvailablePlans();
    }
  }, [user]);

  const fetchUserLimits = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .rpc('get_user_effective_limits', { p_user_id: user.id });

      if (error) {
        console.error('Error fetching user limits:', error);
        setError(error.message);
        return;
      }

      if (data && data.length > 0) {
        setUserLimits(data[0]);
      } else {
        // Fallback to free plan limits
        setUserLimits({
          max_channels: 2,
          max_articles_per_month: 10,
          scan_frequency_minutes: 720,
          plan_name: 'Free'
        });
      }
      
      setError(null);
    } catch (err) {
      console.error('Error in fetchUserLimits:', err);
      setError('Failed to fetch user limits');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailablePlans = async () => {
    try {
      const { data, error } = await supabase
        .from('billing_plans')
        .select('*')
        .eq('active', true)
        .order('price_usd');

      if (error) {
        console.error('Error fetching available plans:', error);
        return;
      }

      setAvailablePlans(data || []);
    } catch (err) {
      console.error('Error in fetchAvailablePlans:', err);
    }
  };

  const checkChannelLimit = async (): Promise<boolean> => {
    if (!user || !userLimits) return false;

    try {
      // Get user's customer ID
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customerData) {
        console.error('Customer not found');
        return false;
      }

      // Count current channels
      const { count, error } = await supabase
        .from('youtube_channels')
        .select('*', { count: 'exact' })
        .eq('user_id', customerData.user_id);

      if (error) {
        console.error('Error counting channels:', error);
        return false;
      }

      return (count || 0) < userLimits.max_channels;
    } catch (err) {
      console.error('Error checking channel limit:', err);
      return false;
    }
  };

  const checkArticleLimit = async (): Promise<{ canCreate: boolean; used: number; limit: number }> => {
    if (!user || !userLimits) {
      return { canCreate: false, used: 0, limit: 0 };
    }

    try {
      // Get user's customer ID
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customerData) {
        return { canCreate: false, used: 0, limit: userLimits.max_articles_per_month };
      }

      // Count current month's articles
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { count, error } = await supabase
        .from('articles')
        .select('*', { count: 'exact' })
        .eq('user_id', customerData.user_id)
        .gte('created_at', startOfMonth.toISOString());

      if (error) {
        console.error('Error counting articles:', error);
        return { canCreate: false, used: 0, limit: userLimits.max_articles_per_month };
      }

      const used = count || 0;
      return {
        canCreate: used < userLimits.max_articles_per_month,
        used,
        limit: userLimits.max_articles_per_month
      };
    } catch (err) {
      console.error('Error checking article limit:', err);
      return { canCreate: false, used: 0, limit: userLimits.max_articles_per_month };
    }
  };

  const getNextScanTime = (): Date | null => {
    if (!userLimits) return null;
    
    return new Date(Date.now() + userLimits.scan_frequency_minutes * 60 * 1000);
  };

  const formatScanFrequency = (): string => {
    if (!userLimits) return 'Unknown';
    
    const minutes = userLimits.scan_frequency_minutes;
    if (minutes >= 1440) return `${Math.floor(minutes / 1440)} days`;
    if (minutes >= 60) return `${Math.floor(minutes / 60)} hours`;
    return `${minutes} minutes`;
  };

  return {
    userLimits,
    availablePlans,
    loading,
    error,
    checkChannelLimit,
    checkArticleLimit,
    getNextScanTime,
    formatScanFrequency,
    refreshLimits: fetchUserLimits,
  };
};