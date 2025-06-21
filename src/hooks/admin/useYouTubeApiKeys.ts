
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface YouTubeApiKeyStatus {
  id: string;
  name?: string;
  is_active: boolean;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_used_at: string | null;
  last_error_at: string | null;
  status: 'healthy' | 'warning' | 'error' | 'disabled';
  quota_percentage: number;
}

export const useYouTubeApiKeys = () => {
  const [apiKeys, setApiKeys] = useState<YouTubeApiKeyStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadApiKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      const keysWithStatus: YouTubeApiKeyStatus[] = (data || []).map(key => {
        const quotaPercentage = (key.daily_quota_used / key.daily_quota_limit) * 100;
        
        let status: YouTubeApiKeyStatus['status'] = 'healthy';
        
        if (!key.is_active) {
          status = 'disabled';
        } else if (key.error_count > 5 || quotaPercentage >= 95) {
          status = 'error';
        } else if (key.error_count > 2 || quotaPercentage >= 80) {
          status = 'warning';
        }

        return {
          id: key.id,
          name: key.name,
          is_active: key.is_active,
          daily_quota_used: key.daily_quota_used,
          daily_quota_limit: key.daily_quota_limit,
          error_count: key.error_count,
          last_used_at: key.last_used_at,
          last_error_at: key.last_error_at,
          status,
          quota_percentage: quotaPercentage
        };
      });

      setApiKeys(keysWithStatus);
    } catch (error) {
      console.error('Error loading YouTube API keys:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApiKeys();
    // Refresh every 30 seconds
    const interval = setInterval(loadApiKeys, 30000);
    return () => clearInterval(interval);
  }, []);

  return {
    apiKeys,
    isLoading,
    refreshKeys: loadApiKeys
  };
};
