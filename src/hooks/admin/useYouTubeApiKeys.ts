import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface YouTubeApiKeyStatus {
  id: string;
  is_active: boolean;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_used_at: string | null;
  status: 'active' | 'disabled' | 'failed' | 'rate_limited';
  quota_percentage: number;
  api_key: string;
  notes: string | null;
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
        
        return {
          id: key.id,
          is_active: key.status === 'active',
          daily_quota_used: key.daily_quota_used,
          daily_quota_limit: key.daily_quota_limit,
          error_count: key.error_count,
          last_used_at: key.last_used_at,
          status: key.status as 'active' | 'disabled' | 'failed' | 'rate_limited',
          quota_percentage: quotaPercentage,
          api_key: key.api_key,
          notes: key.notes
        };
      });

      setApiKeys(keysWithStatus);
    } catch (error) {
      console.error('Error loading YouTube API keys:', error);
      toast({
        title: "Error",
        description: "Failed to load YouTube API keys",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addApiKey = async (apiKey: string, notes?: string) => {
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .insert({
          api_key: apiKey,
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          error_count: 0,
          notes: notes || 'Manually added YouTube API key'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "YouTube API key added successfully"
      });

      await loadApiKeys();
      return true;
    } catch (error) {
      console.error('Error adding YouTube API key:', error);
      toast({
        title: "Error",
        description: "Failed to add YouTube API key",
        variant: "destructive"
      });
      return false;
    }
  };

  const deleteApiKey = async (keyId: string) => {
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .update({ status: 'disabled' })
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "YouTube API key disabled successfully"
      });

      await loadApiKeys();
      return true;
    } catch (error) {
      console.error('Error deleting YouTube API key:', error);
      toast({
        title: "Error",
        description: "Failed to disable YouTube API key",
        variant: "destructive"
      });
      return false;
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
    refreshKeys: loadApiKeys,
    addApiKey,
    deleteApiKey
  };
};