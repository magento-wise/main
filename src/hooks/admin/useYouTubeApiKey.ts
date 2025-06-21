
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const useYouTubeApiKey = () => {
  const [apiKey, setApiKey] = useState('');
  const [isApiKeyValid, setIsApiKeyValid] = useState(false);

  useEffect(() => {
    checkExistingKeys();
  }, []);

  const checkExistingKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('id')
        .eq('is_active', true)
        .limit(1);

      if (error) throw error;
      setIsApiKeyValid(data && data.length > 0);
    } catch (error) {
      console.error('Error checking existing keys:', error);
    }
  };

  const saveApiKey = async () => {
    if (!apiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid API key",
        variant: "destructive"
      });
      return;
    }

    try {
      // Check if this API key already exists
      const { data: existingKey } = await supabase
        .from('youtube_api_keys')
        .select('id')
        .eq('api_key', apiKey.trim())
        .single();

      if (existingKey) {
        toast({
          title: "Error",
          description: "This API key already exists",
          variant: "destructive"
        });
        return;
      }

      // Insert new API key
      const { error } = await supabase
        .from('youtube_api_keys')
        .insert({
          api_key: apiKey.trim(),
          is_active: true,
          daily_quota_limit: 10000, // Default YouTube API quota
          daily_quota_used: 0,
          error_count: 0
        });

      if (error) throw error;

      setApiKey('');
      setIsApiKeyValid(true);
      
      toast({
        title: "Success",
        description: "API key added successfully",
      });

      // Refresh the page to show updated status
      window.location.reload();
    } catch (error) {
      console.error('Error saving API key:', error);
      toast({
        title: "Error",
        description: "Failed to save API key",
        variant: "destructive"
      });
    }
  };

  return {
    apiKey,
    setApiKey,
    isApiKeyValid,
    saveApiKey
  };
};
