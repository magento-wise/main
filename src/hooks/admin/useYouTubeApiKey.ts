
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const useYouTubeApiKey = () => {
  const [apiKey, setApiKey] = useState('');
  const [isApiKeyValid, setIsApiKeyValid] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    checkExistingKeys();
  }, []);

  const checkExistingKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_api_keys')
        .select('id')
        .eq('provider', 'youtube')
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
      // Get current user ID
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error('No authenticated user found');
        return false;
      }

      // First save the key temporarily to test it via edge function
      const { data: tempKey, error: insertError } = await supabase
        .from('user_api_keys')
        .insert({
          user_id: user.id,
          api_key: key.trim(),
          api_provider: 'youtube',
          api_name: 'YouTube Data API v3',
          is_active: false // Keep inactive until validation passes
        })
        .select('id')
        .single();

      if (insertError || !tempKey) {
        console.error('Error inserting temp API key:', insertError);
        return false;
      }

      // Test the API key using the edge function
      const { data: testResult, error: testError } = await supabase.functions.invoke('test-api-key', {
        body: {
          keyId: tempKey.id,
          provider: 'youtube'
        }
      });

      // Clean up the temporary key
      await supabase
        .from('user_api_keys')
        .delete()
        .eq('id', tempKey.id);

      if (testError) {
        console.error('Edge function test error:', testError);
        return false;
      }

      console.log('YouTube API key test result:', testResult);
      return testResult?.valid === true;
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
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: apiKey.trim(),
          status: 'active',
          daily_quota_limit: 10000, // Default YouTube API quota
          daily_quota_used: 0,
          error_count: 0,
          source_module: 'admin_manual',
          notes: 'Manually added YouTube API key'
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
