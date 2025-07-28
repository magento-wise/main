
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const useYouTubeApiKeyOperations = () => {
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

  // Legacy function for backward compatibility
  const validateYouTubeApiKey = async (key: string): Promise<boolean> => {
    const result = await testYouTubeKeyWithQuota(key);
    return result.isValid;
  };

  const testYouTubeKey = async (apiKey: string): Promise<boolean> => {
    // Legacy function for backward compatibility - keep existing behavior
    return await validateYouTubeApiKey(apiKey);
  };

  const testYouTubeKeyWithQuota = async (apiKey: string): Promise<{
    isValid: boolean;
    reason?: string;
    quotaExceeded?: boolean;
  }> => {
    try {
      // Use the recommended YouTube API endpoint for key testing
      const testUrl = `https://www.googleapis.com/youtube/v3/videos?chart=mostPopular&maxResults=1&regionCode=US&key=${apiKey.trim()}`;
      
      const response = await fetch(testUrl);
      const timestamp = new Date().toISOString();
      
      if (response.ok) {
        const data = await response.json();
        
        // Validate response structure
        if (data.items && Array.isArray(data.items)) {
          return {
            isValid: true,
            quotaExceeded: false
          };
        } else {
          return {
            isValid: false,
            reason: 'Unexpected API response format',
            quotaExceeded: false
          };
        }
      } else {
        const errorData = await response.json().catch(() => null);
        
        // Enhanced error classification following the new rules
        if (response.status === 403) {
          if (errorData?.error?.message?.includes('quota') || 
              errorData?.error?.errors?.[0]?.reason === 'quotaExceeded') {
            return {
              isValid: true, // Key is valid but quota exceeded
              reason: 'Daily quota exceeded',
              quotaExceeded: true
            };
          } else {
            return {
              isValid: false,
              reason: 'Invalid API key or YouTube API not enabled',
              quotaExceeded: false
            };
          }
        } else if (response.status === 400) {
          const errorMessage = errorData?.error?.message || '';
          // Don't mark as failed for "No filter selected" errors - these are configuration issues, not invalid keys
          if (errorMessage.includes('No filter selected') || errorMessage.includes('filter')) {
            return {
              isValid: true, // Key is valid, just a filter configuration issue
              reason: 'Filter configuration issue (key is valid)',
              quotaExceeded: false
            };
          } else {
            return {
              isValid: false,
              reason: 'Invalid API key format or malformed request',
              quotaExceeded: false
            };
          }
        } else {
          // For other HTTP errors, be more conservative - likely temporary issues
          return {
            isValid: true,
            reason: `Key likely valid (temporary issue): HTTP ${response.status}`,
            quotaExceeded: false
          };
        }
      }
    } catch (error) {
      return {
        isValid: false,
        reason: `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        quotaExceeded: false
      };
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
    deleteApiKey,
    testYouTubeKey,
    testYouTubeKeyWithQuota
  };
};
