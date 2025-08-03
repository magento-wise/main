import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface GoogleApiKeyStatus {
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
  model_preference: string;
  project_id: string | null;
}

export const useGoogleApiKeys = () => {
  const [apiKeys, setApiKeys] = useState<GoogleApiKeyStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadApiKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('google_api_keys')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      const keysWithStatus: GoogleApiKeyStatus[] = (data || []).map(key => {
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
          notes: key.notes,
          model_preference: key.model_preference,
          project_id: key.project_id
        };
      });

      setApiKeys(keysWithStatus);
    } catch (error) {
      console.error('Error loading Google API keys:', error);
      toast({
        title: "Error",
        description: "Failed to load Google API keys",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addApiKey = async (apiKey: string, notes?: string, modelPreference = 'gemini-pro', projectId?: string) => {
    try {
      const { error } = await supabase
        .from('google_api_keys')
        .insert({
          api_key: apiKey,
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          error_count: 0,
          model_preference: modelPreference,
          project_id: projectId,
          notes: notes || 'Manually added Google API key'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Google API key added successfully"
      });

      await loadApiKeys();
      return true;
    } catch (error) {
      console.error('Error adding Google API key:', error);
      toast({
        title: "Error",
        description: "Failed to add Google API key",
        variant: "destructive"
      });
      return false;
    }
  };

  const deleteApiKey = async (keyId: string) => {
    try {
      const { error } = await supabase
        .from('google_api_keys')
        .update({ status: 'disabled' })
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Google API key disabled successfully"
      });

      await loadApiKeys();
      return true;
    } catch (error) {
      console.error('Error deleting Google API key:', error);
      toast({
        title: "Error",
        description: "Failed to disable Google API key",
        variant: "destructive"
      });
      return false;
    }
  };

  useEffect(() => {
    loadApiKeys();
  }, []);

  return {
    apiKeys,
    isLoading,
    refreshKeys: loadApiKeys,
    addApiKey,
    deleteApiKey
  };
};