import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface OpenAIApiKeyStatus {
  id: string;
  is_active: boolean;
  daily_quota_used: number;
  daily_quota_limit: number;
  monthly_quota_used: number;
  monthly_quota_limit: number | null;
  error_count: number;
  last_used_at: string | null;
  status: 'active' | 'disabled' | 'failed' | 'rate_limited';
  quota_percentage: number;
  api_key: string;
  notes: string | null;
  model_preference: string;
}

export const useOpenAIApiKeys = () => {
  const [apiKeys, setApiKeys] = useState<OpenAIApiKeyStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadApiKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('openai_api_keys')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      const keysWithStatus: OpenAIApiKeyStatus[] = (data || []).map(key => {
        const quotaPercentage = (key.daily_quota_used / key.daily_quota_limit) * 100;
        
        return {
          id: key.id,
          is_active: key.status === 'active',
          daily_quota_used: key.daily_quota_used,
          daily_quota_limit: key.daily_quota_limit,
          monthly_quota_used: key.monthly_quota_used,
          monthly_quota_limit: key.monthly_quota_limit,
          error_count: key.error_count,
          last_used_at: key.last_used_at,
          status: key.status as 'active' | 'disabled' | 'failed' | 'rate_limited',
          quota_percentage: quotaPercentage,
          api_key: key.api_key,
          notes: key.notes,
          model_preference: key.model_preference
        };
      });

      setApiKeys(keysWithStatus);
    } catch (error) {
      console.error('Error loading OpenAI API keys:', error);
      toast({
        title: "Error",
        description: "Failed to load OpenAI API keys",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const testApiKey = async (apiKey: string): Promise<boolean> => {
    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      return response.ok;
    } catch (error) {
      console.error('Error testing OpenAI API key:', error);
      return false;
    }
  };

  const addApiKey = async (apiKey: string, notes?: string, modelPreference = 'gpt-4o-mini') => {
    try {
      // Test the API key first
      const isValid = await testApiKey(apiKey);
      if (!isValid) {
        toast({
          title: "Invalid API Key",
          description: "The provided OpenAI API key is not valid",
          variant: "destructive"
        });
        return false;
      }

      const { error } = await supabase
        .from('openai_api_keys')
        .insert({
          api_key: apiKey,
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          monthly_quota_used: 0,
          error_count: 0,
          model_preference: modelPreference,
          notes: notes || 'Manually added OpenAI API key'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "OpenAI API key added and verified successfully"
      });

      await loadApiKeys();
      return true;
    } catch (error) {
      console.error('Error adding OpenAI API key:', error);
      toast({
        title: "Error",
        description: "Failed to add OpenAI API key",
        variant: "destructive"
      });
      return false;
    }
  };

  const deleteApiKey = async (keyId: string) => {
    try {
      const { error } = await supabase
        .from('openai_api_keys')
        .update({ status: 'disabled' })
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "OpenAI API key disabled successfully"
      });

      await loadApiKeys();
      return true;
    } catch (error) {
      console.error('Error deleting OpenAI API key:', error);
      toast({
        title: "Error",
        description: "Failed to disable OpenAI API key",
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
    deleteApiKey,
    testApiKey
  };
};