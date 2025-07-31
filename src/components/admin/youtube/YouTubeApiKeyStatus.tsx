import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, Loader2, CheckCircle, XCircle, Lightbulb } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import QuotaResetButton from './QuotaResetButton';

const YouTubeApiKeyStatus = () => {
  const [newApiKey, setNewApiKey] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

  // Fetch existing API keys from platform_api_keys
  const { data: apiKeys, refetch, isLoading } = useQuery({
    queryKey: ['youtubeApiKeysStatus'],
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
          description: "The provided API key is not valid or doesn't have access to YouTube Data API v3",
          variant: "destructive"
        });
        return;
      }

      // Check if key already exists
      const { data: existingKey } = await supabase
        .from('platform_api_keys')
        .select('id')
        .eq('provider', 'youtube')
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
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: newApiKey.trim(),
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          error_count: 0,
          source_module: 'admin_manual',
          notes: 'Manually added YouTube API key'
        });

      if (error) throw error;

      setNewApiKey('');
      refetch();
      
      toast({
        title: "Success",
        description: "Valid API key added successfully"
      });
    } catch (error: any) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add API key",
        variant: "destructive"
      });
    } finally {
      setIsAdding(false);
      setIsValidating(false);
    }
  };

  const handleDeleteApiKey = async (keyId: string) => {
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

  const isProcessing = isAdding || isValidating;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <CheckCircle className="w-5 h-5 mr-2" />
            API Key Status
          </div>
          <QuotaResetButton />
        </CardTitle>
        <CardDescription className="text-gray-300">
          Manage your active YouTube API keys
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add new API key */}
        <div className="space-y-2">
          <Label htmlFor="new-api-key" className="text-white">Add New API Key</Label>
          <div className="flex gap-2">
            <Input
              id="new-api-key"
              value={newApiKey}
              onChange={(e) => setNewApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="bg-white/10 border-white/20 text-white flex-1"
              disabled={isProcessing}
            />
            <Button 
              onClick={handleAddApiKey}
              disabled={isProcessing || !newApiKey.trim()}
              className="bg-green-600 hover:bg-green-700"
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
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-gray-400">
            API key will be validated before saving to ensure it's working correctly.
          </p>
        </div>

        {/* Existing API keys */}
        {isLoading ? (
          <div className="text-center py-4">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-white" />
            <p className="text-gray-300 mt-2">Loading API keys...</p>
          </div>
        ) : apiKeys && apiKeys.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-white font-medium">Active API Keys:</h4>
            {apiKeys.map((key) => (
              <div key={key.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center space-x-3">
                  <span className="text-white font-mono text-sm">
                    {key.api_key.substring(0, 8)}...{key.api_key.substring(key.api_key.length - 4)}
                  </span>
                  <Badge 
                    variant="default" 
                    className={
                      Math.round((key.daily_quota_used / key.daily_quota_limit) * 100) >= 95 
                        ? "bg-red-600" 
                        : Math.round((key.daily_quota_used / key.daily_quota_limit) * 100) >= 80 
                          ? "bg-yellow-600" 
                          : "bg-green-600"
                    }
                  >
                    {Math.round((key.daily_quota_used / key.daily_quota_limit) * 100)}% used
                  </Badge>
                  {key.error_count > 0 && (
                    <Badge variant="destructive">
                      {key.error_count} errors
                    </Badge>
                  )}
                  {key.daily_quota_used >= key.daily_quota_limit * 0.95 && (
                    <Badge variant="destructive">
                      Over Quota
                    </Badge>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteApiKey(key.id)}
                  disabled={deletingKeyId === key.id}
                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                >
                  {deletingKeyId === key.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </Button>
              </div>
            ))}
            <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-blue-400 text-sm font-medium mb-1">
                <Lightbulb className="h-4 w-4 inline mr-1" />
                Quota Management Tips:
              </p>
              <ul className="text-blue-300 text-xs space-y-1">
                <li>• YouTube API quotas reset daily at midnight Pacific Time</li>
                <li>• Each API key has a default quota of 10,000 units per day</li>
                <li>• Keys over 95% quota are automatically skipped until reset</li>
                <li>• Use the "Reset API Quotas" button above for manual reset (testing only)</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <XCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-300">No active API keys found</p>
            <p className="text-gray-400 text-sm">Add an API key above to get started</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default YouTubeApiKeyStatus;
