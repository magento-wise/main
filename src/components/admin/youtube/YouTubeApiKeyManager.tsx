
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Key, RefreshCw, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useYouTubeApiKeyOperations } from '@/hooks/admin/useYouTubeApiKeyOperations';
import { YouTubeApiKeyForm } from './YouTubeApiKeyForm';
import { YouTubeApiKeyList } from './YouTubeApiKeyList';
import { YouTubeApiKeyHelp } from './YouTubeApiKeyHelp';
import { toast } from '@/hooks/use-toast';
import { useState } from 'react';

export const YouTubeApiKeyManager = () => {
  const { isValidating, isSaving, deletingKeyId, saveApiKey, deleteApiKey } = useYouTubeApiKeyOperations();
  const [syncing, setSyncing] = useState(false);

  // Fetch YouTube API keys from platform_api_keys
  const { data: apiKeysData, refetch: refetchApiKeys } = useQuery({
    queryKey: ['youtubeApiKeys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  const handleSaveApiKey = (apiKey: string, isSystemBackup: boolean = false) => {
    saveApiKey(apiKey, () => {
      refetchApiKeys();
    }, isSystemBackup);
  };

  const handleDeleteApiKey = (keyId: string) => {
    deleteApiKey(keyId, () => {
      refetchApiKeys();
    });
  };

  const syncFromUserApiKeys = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-youtube-keys-from-secrets');

      if (error) throw error;

      toast({
        title: "Sync Successful",
        description: data.message || `Synced ${data.syncedCount || 0} YouTube API keys from secrets`,
      });

      // Refresh the API keys list
      await refetchApiKeys();
    } catch (error: any) {
      console.error('Error syncing YouTube API keys:', error);
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync YouTube API keys from secrets",
        variant: "destructive"
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Key className="w-5 h-5 mr-2" />
          YouTube API Key Management
        </CardTitle>
        <CardDescription className="text-gray-300 flex items-center justify-between">
          <span>Manage YouTube Data API v3 keys for video monitoring and content generation</span>
          <Button
            onClick={syncFromUserApiKeys}
            disabled={syncing}
            variant="outline"
            size="sm"
            className="bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border-blue-600/40"
          >
            {syncing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Sync from AI Tools
              </>
            )}
          </Button>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-4">
          <h4 className="text-orange-300 font-medium mb-2">System Backup API Keys</h4>
          <p className="text-orange-200/70 text-sm mb-3">
            Add unlimited quota backup keys for system-wide use when user keys are exhausted.
          </p>
          <YouTubeApiKeyForm
            onSave={(apiKey) => handleSaveApiKey(apiKey, true)}
            isValidating={isValidating}
            isSaving={isSaving}
            buttonText="Add System Backup Key"
            buttonClassName="bg-orange-600 hover:bg-orange-700"
          />
        </div>

        <div>
          <h4 className="text-white font-medium mb-3">Regular API Keys</h4>
          <YouTubeApiKeyForm
            onSave={(apiKey) => handleSaveApiKey(apiKey, false)}
            isValidating={isValidating}
            isSaving={isSaving}
          />
        </div>
        
        <YouTubeApiKeyList
          apiKeys={(apiKeysData || []).map(key => ({
            ...key,
            is_active: key.status === 'active'
          }))}
          onDelete={handleDeleteApiKey}
          deletingKeyId={deletingKeyId}
        />
        
        <YouTubeApiKeyHelp />
      </CardContent>
    </Card>
  );
};
