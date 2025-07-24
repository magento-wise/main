import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Youtube, Plus, Trash2, ExternalLink, Loader2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { validateYouTubeApiKey } from '@/utils/apiValidation';

interface YouTubeApiKey {
  id: string;
  api_key: string;
  api_name: string;
  is_active: boolean;
  created_at: string;
  last_used_at?: string;
  usage_count: number;
}

export const YouTubeApiKeyManager = () => {
  const { user } = useAuth();
  const [apiKeys, setApiKeys] = useState<YouTubeApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newApiKey, setNewApiKey] = useState('');
  const [newApiName, setNewApiName] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadApiKeys();
    }
  }, [user]);

  const loadApiKeys = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform data to match the expected interface
      const transformedData = data?.map(key => ({
        id: key.id,
        api_key: key.api_key,
        api_name: key.notes || 'YouTube API Key',
        is_active: key.status === 'active',
        created_at: key.created_at,
        last_used_at: key.last_used_at,
        usage_count: key.daily_quota_used || 0
      })) || [];
      
      setApiKeys(transformedData);
    } catch (error) {
      console.error('Error loading YouTube API keys:', error);
      toast({
        title: "Error",
        description: "Failed to load YouTube API keys",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const saveApiKey = async () => {
    if (!newApiKey.trim() || !newApiName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both API key and a name",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      // Validate the API key
      const isValid = await validateYouTubeApiKey(newApiKey.trim());
      if (!isValid) {
        toast({
          title: "Invalid API Key",
          description: "The provided YouTube API key is not valid",
          variant: "destructive"
        });
        return;
      }

      // Save to database
      const { error } = await supabase
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: newApiKey.trim(),
          notes: newApiName.trim(),
          status: 'active',
          priority: 1
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "YouTube API key added successfully"
      });

      setNewApiKey('');
      setNewApiName('');
      setShowForm(false);
      await loadApiKeys();
    } catch (error: any) {
      console.error('Error saving YouTube API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save YouTube API key",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteApiKey = async (keyId: string) => {
    setDeleting(keyId);
    try {
      const { error } = await supabase
        .from('platform_api_keys')
        .update({ status: 'inactive' })
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "YouTube API key deleted successfully"
      });

      await loadApiKeys();
    } catch (error: any) {
      console.error('Error deleting YouTube API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete YouTube API key",
        variant: "destructive"
      });
    } finally {
      setDeleting(null);
    }
  };

  const toggleKeyVisibility = (keyId: string) => {
    setShowKeys(prev => ({
      ...prev,
      [keyId]: !prev[keyId]
    }));
  };

  const openGoogleConsole = () => {
    window.open('https://console.cloud.google.com/apis/credentials', '_blank', 'noopener,noreferrer');
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return key;
    return `${key.substring(0, 4)}•••••${key.substring(key.length - 4)}`;
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-white" />
            <span className="ml-2 text-white">Loading YouTube API keys...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Youtube className="w-6 h-6 text-red-400" />
            <div>
              <CardTitle className="text-white">YouTube Data API</CardTitle>
              <CardDescription className="text-gray-300">
                Manage your YouTube Data API v3 keys for video monitoring
              </CardDescription>
            </div>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            className="bg-red-600 hover:bg-red-700 text-white"
            disabled={saving}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add API Key
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {showForm && (
          <div className="p-4 bg-white/5 rounded-lg border border-white/10">
            <h4 className="text-white font-medium mb-4">Add New YouTube API Key</h4>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="api-name" className="text-white">API Key Name</Label>
                <Input
                  id="api-name"
                  value={newApiName}
                  onChange={(e) => setNewApiName(e.target.value)}
                  placeholder="e.g., My YouTube API Key"
                  className="bg-white/10 border-white/20 text-white mt-1"
                  disabled={saving}
                />
              </div>

              <div>
                <Label htmlFor="api-key" className="text-white">API Key</Label>
                <Input
                  id="api-key"
                  type="password"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  placeholder="AIza..."
                  className="bg-white/10 border-white/20 text-white mt-1"
                  disabled={saving}
                />
                <p className="text-xs text-gray-400 mt-1">
                  Your API key will be validated before saving
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  onClick={saveApiKey}
                  disabled={saving || !newApiKey.trim() || !newApiName.trim()}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Validating & Saving...
                    </>
                  ) : (
                    'Save API Key'
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  onClick={openGoogleConsole}
                  className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Get API Key
                </Button>
              </div>
            </div>
          </div>
        )}

        {apiKeys.length === 0 ? (
          <div className="text-center py-8">
            <Youtube className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400 mb-4">No YouTube API keys configured</p>
            <p className="text-sm text-gray-500">
              Add a YouTube Data API v3 key to enable video monitoring and channel analytics
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <h4 className="text-white font-medium">Your API Keys ({apiKeys.length})</h4>
            {apiKeys.map((key) => (
              <div key={key.id} className="p-4 bg-white/5 rounded-lg border border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-white font-medium">{key.api_name}</span>
                      <Badge 
                        variant={key.is_active ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {key.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center space-x-2 text-sm text-gray-400">
                      <span className="font-mono">
                        {showKeys[key.id] ? key.api_key : maskApiKey(key.api_key)}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleKeyVisibility(key.id)}
                        className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                      >
                        {showKeys[key.id] ? (
                          <EyeOff className="w-3 h-3" />
                        ) : (
                          <Eye className="w-3 h-3" />
                        )}
                      </Button>
                    </div>
                    
                    <div className="text-xs text-gray-500 mt-1">
                      Created: {new Date(key.created_at).toLocaleDateString()}
                      {key.last_used_at && (
                        <> • Last used: {new Date(key.last_used_at).toLocaleDateString()}</>
                      )}
                      • Usage: {key.usage_count || 0} requests
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteApiKey(key.id)}
                    disabled={deleting === key.id}
                    className="border-red-500/20 text-red-400 hover:bg-red-500/10"
                  >
                    {deleting === key.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <h4 className="text-blue-400 font-medium mb-2">Need an API Key?</h4>
          <p className="text-sm text-gray-300 mb-3">
            Get your YouTube Data API v3 key from Google Cloud Console. Make sure to enable the YouTube Data API v3 service for your project.
          </p>
          <Button
            variant="outline"
            onClick={openGoogleConsole}
            className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Open Google Cloud Console
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default YouTubeApiKeyManager;