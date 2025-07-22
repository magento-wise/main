
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const useYouTubeApiKeyOperations = () => {
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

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

  const saveApiKey = async (apiKey: string, onSuccess: () => void, isSystemBackup: boolean = false) => {
    if (!apiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key",
        variant: "destructive"
      });
      return;
    }

    if (!apiKey.startsWith('AIza') || apiKey.length < 35) {
      toast({
        title: "Invalid Format",
        description: "YouTube API keys should start with 'AIza' and be at least 35 characters long",
        variant: "destructive"
      });
      return;
    }

    setIsValidating(true);
    setIsSaving(true);

    try {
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

      const { error } = await supabase
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: apiKey.trim(),
          daily_quota_limit: isSystemBackup ? 999999 : 10000, // Unlimited for system backup
          daily_quota_used: 0,
          error_count: 0,
          status: 'active',
          is_fallback: isSystemBackup,
          source_module: isSystemBackup ? 'admin_backup' : 'admin_manual',
          notes: isSystemBackup ? 'System backup API key with unlimited quota' : 'Manually added YouTube API key'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: isSystemBackup 
          ? "System backup YouTube API key saved successfully with unlimited quota"
          : "Valid YouTube API key saved successfully"
      });

      onSuccess();
    } catch (error: any) {
      console.error('Error saving API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save API key",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
      setIsValidating(false);
    }
  };

  const deleteApiKey = async (keyId: string, onSuccess: () => void) => {
    setDeletingKeyId(keyId);
    try {
      const { error } = await supabase
        .from('platform_api_keys')
        .update({ status: 'disabled' })
        .eq('id', keyId)
        .eq('provider', 'youtube');

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });

      onSuccess();
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete API key",
        variant: "destructive"
      });
    } finally {
      setDeletingKeyId(null);
    }
  };

  return {
    isValidating,
    isSaving,
    deletingKeyId,
    saveApiKey,
    deleteApiKey
  };
};
