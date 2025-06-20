
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const useYouTubeApiKey = () => {
  const [apiKey, setApiKey] = useState('');
  const [isApiKeyValid, setIsApiKeyValid] = useState(false);

  useEffect(() => {
    loadApiKey();
  }, []);

  const loadApiKey = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('api_key')
        .limit(1)
        .single();

      if (error) throw error;
      if (data?.api_key) {
        setApiKey(data.api_key);
        setIsApiKeyValid(true);
      }
    } catch (error) {
      console.error('Error loading API key:', error);
      toast({
        title: "Error",
        description: "Failed to load API key",
        variant: "destructive"
      });
    }
  };

  const saveApiKey = async () => {
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .upsert({ api_key: apiKey }, { onConflict: 'api_key' });

      if (error) throw error;
      setIsApiKeyValid(true);
      toast({
        title: "Success",
        description: "API key saved successfully",
      });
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
