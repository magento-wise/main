import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export interface ApiKeyInfo {
  id: string;
  api_provider: string;
  api_name?: string;
  is_active: boolean;
  last_used_at?: string;
  usage_count: number;
  created_at: string;
}

export const useBannerApiKeys = () => {
  const { user } = useAuth();
  const [apiKeys, setApiKeys] = useState<ApiKeyInfo[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchApiKeys = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('openai_api_keys')
        .select('id, api_key, notes, status, last_used_at, daily_quota_used, created_at')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform data to match the expected interface
      const transformedData = data?.map(key => ({
        id: key.id,
        api_provider: 'openai',
        api_name: key.notes || 'OpenAI API Key',
        is_active: key.status === 'active',
        last_used_at: key.last_used_at,
        usage_count: key.daily_quota_used || 0,
        created_at: key.created_at
      })) || [];
      
      setApiKeys(transformedData);
    } catch (error) {
      console.error('Error fetching API keys:', error);
      toast({
        title: "Error",
        description: "Failed to load API keys",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const saveApiKey = async (apiKey: string, name?: string) => {
    if (!user || !apiKey.trim()) return false;

    try {
      setLoading(true);
      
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

      // Save the API key
      const { error } = await supabase
        .from('openai_api_keys')
        .upsert([{
          user_id: user.id,
          api_key: apiKey,
          notes: name || 'OpenAI API Key',
          status: 'active',
          priority: 1
        }], {
          onConflict: 'user_id,api_key'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "OpenAI API key saved and verified successfully"
      });

      await fetchApiKeys();
      return true;
    } catch (error) {
      console.error('Error saving API key:', error);
      toast({
        title: "Error",
        description: "Failed to save API key",
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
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
      console.error('Error testing API key:', error);
      return false;
    }
  };

  const testExistingApiKey = async (keyId: string): Promise<boolean> => {
    try {
      setLoading(true);
      
      // Get the API key
      const { data, error } = await supabase
        .from('openai_api_keys')
        .select('api_key')
        .eq('id', keyId)
        .single();

      if (error) throw error;

      const isValid = await testApiKey(data.api_key);
      
      if (isValid) {
        toast({
          title: "Connection Successful",
          description: "Your OpenAI API key is working correctly"
        });
      } else {
        toast({
          title: "Connection Failed",
          description: "Your OpenAI API key appears to be invalid",
          variant: "destructive"
        });
      }

      return isValid;
    } catch (error) {
      console.error('Error testing existing API key:', error);
      toast({
        title: "Test Failed",
        description: "Could not test API key connection",
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deleteApiKey = async (keyId: string) => {
    if (!user) return;

    try {
      setLoading(true);
      const { error } = await supabase
        .from('openai_api_keys')
        .update({ status: 'disabled' })
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key removed successfully"
      });

      await fetchApiKeys();
    } catch (error) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: "Failed to remove API key",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const hasValidApiKey = (): boolean => {
    return apiKeys.some(key => key.is_active);
  };

  useEffect(() => {
    fetchApiKeys();
  }, [user]);

  return {
    apiKeys,
    loading,
    fetchApiKeys,
    saveApiKey,
    testExistingApiKey,
    deleteApiKey,
    hasValidApiKey
  };
};