import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, Loader2, CheckCircle, XCircle, AlertTriangle, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import QuotaResetButton from './QuotaResetButton';

const YouTubeApiKeyStatus = () => {
  const [newApiKey, setNewApiKey] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

  // Fetch existing API keys
  const { data: apiKeys, refetch, isLoading } = useQuery({
    queryKey: ['youtubeApiKeysStatus'],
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

  const validateYouTubeApiKey = async (key: string): Promise<boolean> => {
    try {
      const testUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&type=video&maxResults=1&key=${key}`;
      const response = await fetch(testUrl);
      
      if (response.ok) {
        return true;
      } else {
        const errorData = await response.json();
        console.error('YouTube API validation error:', errorData);
        return false;
      }
    } catch (error) {
      console.error('Error validating YouTube API key:', error);
      return false;
    }
  };

  const handleAddApiKey = async () => {
    if (!newApiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key",
        variant: "destructive"
      });
      return;
    }

    // Basic format validation
    if (!newApiKey.startsWith('AIza') || newApiKey.length < 35) {
      toast({
        title: "Invalid Format",
        description: "YouTube API keys should start with 'AIza' and be at least 35 characters long",
        variant: "destructive"
      });
      return;
    }

    setIsValidating(true);
    setIsAdding(true);

    try {
      // Validate the API key
      console.log('Validating YouTube API key...');
      const isValid = await validateYouTubeApiKey(newApiKey.trim());
      
      if (!isValid) {
        toast({
          title: "Invalid API Key",
          description: "The provided API key is not valid or doesn't have access to YouTube Data API v3. Please ensure you have enabled the YouTube Data API v3 in your Google Cloud Console.",
          variant: "destructive"
        });
        return;
      }

      // Check if key already exists
      const { data: existingKey } = await supabase
        .from('youtube_api_keys')
        .select('id')
        .eq('api_key', newApiKey.trim())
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
          api_key: newApiKey.trim(),
          is_active: true,
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          error_count: 0
        });

      if (error) throw error;

      setNewApiKey('');
      refetch();
      
      toast({
        title: "Success",
        description: "Valid API key added successfully. Channel validation should now work properly."
      });
    } catch (error: any) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add API key",
        variant: "destructive"
      });
    } finally {
      setIsValidating(false);
      setIsAdding(false);
    }
  };

  const handleDeleteApiKey = async (keyId: string) => {
    setDeletingKeyId(keyId);
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .delete()
        .eq('id', keyId);

      if (error) throw error;

      refetch();
      toast({
        title: "Success",
        description: "API key deleted successfully"
      });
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

  const getStatusBadge = (key: any) => {
    if (key.error_count > 5) {
      return <Badge variant="destructive">Error Prone</Badge>;
    } else if (key.daily_quota_used > key.daily_quota_limit * 0.8) {
      return <Badge variant="secondary">High Usage</Badge>;
    } else {
      return <Badge variant="default">Active</Badge>;
    }
  };

  const getQuotaPercentage = (key: any) => {
    return Math.round((key.daily_quota_used / key.daily_quota_limit) * 100);
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading API Keys...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* API Key Management */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Add YouTube API Key
          </CardTitle>
          <CardDescription className="text-gray-300">
            Add your YouTube Data API v3 key to enable channel validation and monitoring
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="new-api-key" className="text-white">YouTube API Key</Label>
            <Input
              id="new-api-key"
              value={newApiKey}
              onChange={(e) => setNewApiKey(e.target.value)}
              placeholder="AIzaSy..."
              type="password"
              className="bg-white/10 border-white/20 text-white"
              disabled={isValidating || isAdding}
            />
            <p className="text-xs text-gray-400">
              Get your API key from the{' '}
              <a 
                href="https://console.cloud.google.com/apis/credentials" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 underline flex items-center gap-1"
              >
                Google Cloud Console
                <ExternalLink className="w-3 h-3" />
              </a>
              . Make sure to enable the YouTube Data API v3.
            </p>
          </div>
          <Button 
            onClick={handleAddApiKey} 
            disabled={!newApiKey.trim() || isValidating || isAdding}
            className="w-full bg-green-600 hover:bg-green-700 text-white"
          >
            {isValidating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Validating...
              </>
            ) : isAdding ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              'Add API Key'
            )}
          </Button>
        </CardContent>
      </Card>

      {/* API Keys List */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            Active API Keys ({apiKeys?.length || 0})
          </CardTitle>
          <CardDescription className="text-gray-300">
            Manage your YouTube API keys and monitor usage
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!apiKeys || apiKeys.length === 0 ? (
            <div className="text-center py-8">
              <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">No API Keys Found</h3>
              <p className="text-gray-400 mb-4">
                You need to add at least one YouTube API key to enable channel validation.
              </p>
              <div className="text-sm text-gray-500 space-y-2">
                <p>• Get your API key from Google Cloud Console</p>
                <p>• Enable YouTube Data API v3</p>
                <p>• Add the key above to get started</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {apiKeys.map((key) => (
                <div key={key.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-white font-mono text-sm">
                        {key.api_key.substring(0, 10)}...{key.api_key.substring(key.api_key.length - 4)}
                      </span>
                      {getStatusBadge(key)}
                    </div>
                    <div className="text-xs text-gray-400 space-y-1">
                      <p>Quota: {key.daily_quota_used} / {key.daily_quota_limit} ({getQuotaPercentage(key)}%)</p>
                      <p>Errors: {key.error_count || 0}</p>
                      <p>Last used: {key.last_used_at ? new Date(key.last_used_at).toLocaleDateString() : 'Never'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <QuotaResetButton keyId={key.id} onReset={refetch} />
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteApiKey(key.id)}
                      disabled={deletingKeyId === key.id}
                    >
                      {deletingKeyId === key.id ? (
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
        </CardContent>
      </Card>
    </div>
  );
};

export default YouTubeApiKeyStatus;
