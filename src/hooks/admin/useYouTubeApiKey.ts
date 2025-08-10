
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { ApiKeyService } from '@/services/ApiKeyService';
import { useAuth } from '@/hooks/useAuth';

export const useYouTubeApiKey = () => {
  const { user } = useAuth();
  const [apiKey, setApiKey] = useState('');
  const [isApiKeyValid, setIsApiKeyValid] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    checkExistingKeys();
  }, []);

  const checkExistingKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('id')
        .eq('status', 'active')
        .limit(1);

      if (error) throw error;
      setIsApiKeyValid(data && data.length > 0);
    } catch (error) {
      console.error('Error checking existing keys:', error);
    }
  };

  const validateYouTubeApiKey = async (key: string): Promise<boolean> => {
    try {
      // Test YouTube API key directly
      const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&key=${key}`);
      
      if (response.ok) {
        return true;
      }
      
      // Even if mine=true fails, try a basic quota test
      const testResponse = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=1&q=test&key=${key}`);
      return testResponse.ok;
    } catch (error) {
      console.error('Error validating YouTube API key:', error);
      return false;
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

    // Basic format validation for YouTube API keys
    if (!apiKey.startsWith('AIza') || apiKey.length < 35) {
      toast({
        title: "Invalid Format",
        description: "YouTube API keys should start with 'AIza' and be at least 35 characters long",
        variant: "destructive"
      });
      return;
    }

    setIsValidating(true);

    try {
      // Validate the API key by testing it
      console.log('Validating YouTube API key...');
      const isValid = await validateYouTubeApiKey(apiKey.trim());
      
      if (!isValid) {
        toast({
          title: "Invalid API Key",
          description: "The provided API key is not valid or doesn't have access to YouTube Data API v3",
          variant: "destructive"
        });
        return;
      }

      // Check if this API key already exists in youtube_api_keys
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
          provider: 'youtube',
          status: 'active',
          daily_quota_limit: 10000, // Default YouTube API quota
          daily_quota_used: 0,
          error_count: 0,
          priority: 1,
          notes: 'Manually added YouTube API key',
          user_id: user?.id
        });

      if (error) throw error;

      setApiKey('');
      setIsApiKeyValid(true);
      
      toast({
        title: "Success",
        description: "Valid API key added successfully",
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
    } finally {
      setIsValidating(false);
    }
  };

  return {
    apiKey,
    setApiKey,
    isApiKeyValid,
    isValidating,
    saveApiKey
  };
};
