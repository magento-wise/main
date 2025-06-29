
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Key, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const ApiKeyManagement = () => {
  const [apiKey, setApiKey] = useState('');
  const [isSavingApiKey, setIsSavingApiKey] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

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

  const saveApiKey = async () => {
    if (!apiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key",
        variant: "destructive"
      });
      return;
    }

    setIsSavingApiKey(true);
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .insert({
          api_key: apiKey.trim(),
          daily_quota_limit: 10000,
          is_active: true
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "YouTube API key saved successfully"
      });

      setApiKey('');
      refetchApiKeys();
    } catch (error: any) {
      console.error('Error saving API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save API key",
        variant: "destructive"
      });
    } finally {
      setIsSavingApiKey(false);
    }
  };

  const deleteApiKey = async (keyId: string) => {
    setDeletingKeyId(keyId);
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .update({ is_active: false })
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });

      refetchApiKeys();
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

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Key className="w-5 h-5 mr-2" />
          YouTube API Key Setup
        </CardTitle>
        <CardDescription className="text-gray-300">
          Add your YouTube Data API v3 key to enable video monitoring
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2 space-y-2">
            <Label htmlFor="youtube-api-key" className="text-white">YouTube API Key</Label>
            <Input
              id="youtube-api-key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
          <div className="flex items-end">
            <Button 
              onClick={saveApiKey} 
              disabled={isSavingApiKey || !apiKey.trim()}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              {isSavingApiKey ? 'Saving...' : 'Save API Key'}
            </Button>
          </div>
        </div>
        
        {/* Show existing API keys */}
        {apiKeysData && apiKeysData.length > 0 && (
          <div className="mt-4">
            <h4 className="text-white font-medium mb-2">Active API Keys:</h4>
            <div className="space-y-2">
              {apiKeysData.map((key) => (
                <div key={key.id} className="flex items-center justify-between p-2 bg-white/5 rounded">
                  <div className="flex items-center space-x-3">
                    <span className="text-white font-mono text-sm">
                      {key.api_key.substring(0, 8)}...{key.api_key.substring(key.api_key.length - 4)}
                    </span>
                    <Badge variant={key.is_active ? "default" : "secondary"}>
                      {Math.round((key.daily_quota_used / key.daily_quota_limit) * 100)}% used
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteApiKey(key.id)}
                    disabled={deletingKeyId === key.id}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="text-sm text-gray-400">
          <p>Need an API key? Get one from the <a href="https://console.cloud.google.com/apis/dashboard" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Google Cloud Console</a></p>
          <p>Make sure to enable the YouTube Data API v3 for your project.</p>
        </div>
      </CardContent>
    </Card>
  );
};
