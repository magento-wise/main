
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Key } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useYouTubeApiKeyOperations } from '@/hooks/admin/useYouTubeApiKeyOperations';
import { YouTubeApiKeyForm } from './YouTubeApiKeyForm';
import { YouTubeApiKeyList } from './YouTubeApiKeyList';
import { YouTubeApiKeyHelp } from './YouTubeApiKeyHelp';

export const YouTubeApiKeyManager = () => {
  const { isValidating, isSaving, deletingKeyId, saveApiKey, deleteApiKey } = useYouTubeApiKeyOperations();

  // Fetch YouTube API keys
  const { data: apiKeysData, refetch: refetchApiKeys } = useQuery({
    queryKey: ['youtubeApiKeys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('*')
        .eq('is_active', true)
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

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Key className="w-5 h-5 mr-2" />
          YouTube API Key Management
        </CardTitle>
        <CardDescription className="text-gray-300">
          Manage YouTube Data API v3 keys for video monitoring and content generation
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
          apiKeys={apiKeysData || []}
          onDelete={handleDeleteApiKey}
          deletingKeyId={deletingKeyId}
        />
        
        <YouTubeApiKeyHelp />
      </CardContent>
    </Card>
  );
};
