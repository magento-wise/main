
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

  const handleSaveApiKey = (apiKey: string) => {
    saveApiKey(apiKey, () => {
      refetchApiKeys();
    });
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
      <CardContent className="space-y-4">
        <YouTubeApiKeyForm
          onSave={handleSaveApiKey}
          isValidating={isValidating}
          isSaving={isSaving}
        />
        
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
