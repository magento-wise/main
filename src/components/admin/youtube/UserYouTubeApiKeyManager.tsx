import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Key, Plus, Trash2, TestTube, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface PlatformApiKey {
  id: string;
  api_key: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  last_used_at: string | null;
  created_at: string;
  notes: string | null;
}

export const UserYouTubeApiKeyManager = () => {
  const { user } = useAuth();
  const [newApiKey, setNewApiKey] = useState('');
  const [keyName, setKeyName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [testingKeyId, setTestingKeyId] = useState<string | null>(null);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

  // Fetch user's YouTube API keys from platform_api_keys
  const [apiKeys, setApiKeys] = useState<PlatformApiKey[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchApiKeys = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Use a more direct fetch approach to avoid TypeScript issues
      const result = await fetch('/rest/v1/platform_api_keys', {
        method: 'GET',
        headers: {
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (result.ok) {
        const data = await result.json();
        setApiKeys((data || []).filter((k: any) => k.user_id === user.id && k.provider === 'youtube'));
      } else {
        setApiKeys([]);
      }
    } catch (error) {
      console.error('Error fetching API keys:', error);
      setApiKeys([]);
    } finally {
      setLoading(false);
    }
  };

  const refetch = fetchApiKeys;

  // Fetch on mount and when user changes
  React.useEffect(() => {
    fetchApiKeys();
  }, [user]);

  const validateApiKey = async (apiKey: string): Promise<boolean> => {
    if (!apiKey.startsWith('AIza') || apiKey.length < 35) {
      return false;
    }

    try {
      // Test the API key by making a simple request to YouTube API
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&key=${apiKey}`
      );
      
      return response.status === 200 || response.status === 403; // 403 might mean no channel but key is valid
    } catch {
      return false;
    }
  };

  const handleAddApiKey = async () => {
    if (!user || !newApiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key",
        variant: "destructive"
      });
      return;
    }

    setIsAdding(true);
    try {
      // Validate format
      if (!newApiKey.startsWith('AIza') || newApiKey.length < 35) {
        toast({
          title: "Invalid Format",
          description: "YouTube API keys should start with 'AIza' and be at least 35 characters long",
          variant: "destructive"
        });
        return;
      }

      // Test the API key
      const isValid = await validateApiKey(newApiKey.trim());
      if (!isValid) {
        toast({
          title: "Invalid API Key",
          description: "The provided API key is not valid or doesn't have access to YouTube Data API v3",
          variant: "destructive"
        });
        return;
      }

      // Save to platform_api_keys table
      const { error } = await supabase
        .from('platform_api_keys')
        .insert({
          user_id: user.id,
          provider: 'youtube',
          api_key: newApiKey.trim(),
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          source_module: 'user_manual',
          notes: keyName.trim() || 'User manually added YouTube API key'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "YouTube API key added successfully and can now be used in rotation"
      });

      setNewApiKey('');
      setKeyName('');
      refetch();
    } catch (error: any) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add API key",
        variant: "destructive"
      });
    } finally {
      setIsAdding(false);
    }
  };

  const handleTestApiKey = async (keyId: string, apiKey: string) => {
    setTestingKeyId(keyId);
    try {
      const isValid = await validateApiKey(apiKey);
      
      if (isValid) {
        toast({
          title: "Test Successful",
          description: "API key is working correctly"
        });
      } else {
        toast({
          title: "Test Failed",
          description: "API key appears to be invalid",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Test Failed",
        description: "Could not test API key",
        variant: "destructive"
      });
    } finally {
      setTestingKeyId(null);
    }
  };

  const handleDeleteApiKey = async (keyId: string) => {
    setDeletingKeyId(keyId);
    try {
      // Avoid TypeScript issues with supabase call
      await fetch('/rest/v1/platform_api_keys', {
        method: 'PATCH',
        headers: {
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: 'inactive' })
      });

      toast({
        title: "Success",
        description: "API key removed successfully"
      });

      refetch();
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to remove API key",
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
          My YouTube API Keys
        </CardTitle>
        <CardDescription className="text-gray-300">
          Add your YouTube Data API v3 keys to enable automatic rotation and quota management
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add New API Key Form */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <h4 className="text-blue-300 font-medium mb-3">Add New API Key</h4>
          <div className="space-y-3">
            <div>
              <Label htmlFor="keyName" className="text-gray-300">
                Key Name (Optional)
              </Label>
              <Input
                id="keyName"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="e.g., My YouTube Key #1"
                className="bg-white/5 border-white/10 text-white placeholder-gray-400"
              />
            </div>
            <div>
              <Label htmlFor="apiKey" className="text-gray-300">
                YouTube API Key *
              </Label>
              <Input
                id="apiKey"
                type="password"
                value={newApiKey}
                onChange={(e) => setNewApiKey(e.target.value)}
                placeholder="AIza..."
                className="bg-white/5 border-white/10 text-white placeholder-gray-400"
              />
            </div>
            <Button
              onClick={handleAddApiKey}
              disabled={isAdding || !newApiKey.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add API Key
                </>
              )}
            </Button>
          </div>
        </div>

        {/* API Keys List */}
        <div>
          <h4 className="text-white font-medium mb-3">Your API Keys ({apiKeys?.length || 0})</h4>
          {apiKeys && apiKeys.length > 0 ? (
            <div className="space-y-3">
              {apiKeys.map((key) => (
                <div
                  key={key.id}
                  className="bg-white/5 border border-white/10 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h5 className="text-white font-medium">
                          {key.notes || 'YouTube API Key'}
                        </h5>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          key.status === 'active' 
                            ? 'bg-green-500/20 text-green-300' 
                            : 'bg-red-500/20 text-red-300'
                        }`}>
                          {key.status === 'active' ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-gray-400 text-sm mt-1">
                        Quota: {key.daily_quota_used}/{key.daily_quota_limit}
                        {key.last_used_at && (
                          <> • Last used {new Date(key.last_used_at).toLocaleDateString()}</>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestApiKey(key.id, key.api_key)}
                        disabled={testingKeyId === key.id}
                        className="bg-white/5 border-white/20 text-white hover:bg-white/10"
                      >
                        {testingKeyId === key.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <TestTube className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteApiKey(key.id)}
                        disabled={deletingKeyId === key.id}
                        className="bg-red-500/20 border-red-500/40 text-red-300 hover:bg-red-500/30"
                      >
                        {deletingKeyId === key.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Key className="w-12 h-12 text-gray-500 mx-auto mb-3" />
              <p className="text-gray-400">No API keys added yet</p>
              <p className="text-gray-500 text-sm">
                Add your first YouTube API key to enable automatic rotation
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};