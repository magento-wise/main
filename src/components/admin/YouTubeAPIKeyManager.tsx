import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Plus, Trash2, CheckCircle, XCircle, AlertTriangle, Youtube } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface YouTubeAPIKey {
  id: string;
  api_key: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
}

export const YouTubeAPIKeyManager: React.FC = () => {
  const { user } = useAuth();
  const [apiKeys, setApiKeys] = useState<YouTubeAPIKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [keyName, setKeyName] = useState('');

  useEffect(() => {
    loadAPIKeys();
  }, []);

  const loadAPIKeys = async () => {
    setLoading(true);
    try {
      // Load from platform_api_keys table
      const { data, error } = await (supabase as any)
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApiKeys((data || []) as YouTubeAPIKey[]);
    } catch (error) {
      console.error('Error loading API keys:', error);
      toast({
        title: "Error",
        description: "Failed to load YouTube API keys",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const addAPIKey = async () => {
    if (!newKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid API key",
        variant: "destructive"
      });
      return;
    }

    if (!newKey.startsWith('AIzaSy')) {
      toast({
        title: "Error", 
        description: "Invalid YouTube API key format. Must start with 'AIzaSy'",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await (supabase as any)
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: newKey.trim(),
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          error_count: 0,
          priority: apiKeys.length + 1,
          source_module: 'manual_add',
          notes: keyName || 'Manually added YouTube API key'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key added successfully"
      });
      setNewKey('');
      setKeyName('');
      loadAPIKeys();
    } catch (error: any) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: `Failed to add API key: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteAPIKey = async (id: string) => {
    if (!confirm('Are you sure you want to delete this API key?')) return;

    setLoading(true);
    try {
      const { error } = await (supabase as any)
        .from('platform_api_keys')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });
      loadAPIKeys();
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: `Failed to delete API key: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleKeyStatus = async (id: string, currentStatus: string) => {
    setLoading(true);
    try {
      const newStatus = currentStatus === 'active' ? 'disabled' : 'active';
      
      const { error } = await (supabase as any)
        .from('platform_api_keys')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key updated successfully"
      });
      loadAPIKeys();
    } catch (error: any) {
      console.error('Error updating API key status:', error);
      toast({
        title: "Error",
        description: `Failed to update API key: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'disabled':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'disabled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  const maskAPIKey = (key: string) => {
    if (key.length <= 8) return key;
    return key.substring(0, 8) + '...' + key.substring(key.length - 4);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-red-900/20 to-red-800/20 border-red-500/30">
        <CardHeader>
          <CardTitle className="text-red-400 flex items-center">
            <Youtube className="w-5 h-5 mr-2" />
            YouTube API Key Manager
          </CardTitle>
          <CardDescription className="text-red-300">
            Manage YouTube API keys for content generation and channel analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="api-key" className="text-white">YouTube API Key</Label>
                <Input
                  id="api-key"
                  type="password"
                  placeholder="AIzaSy..."
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  className="mt-1 bg-gray-800 border-gray-600 text-white"
                />
              </div>
              <div>
                <Label htmlFor="key-name" className="text-white">Key Name (Optional)</Label>
                <Input
                  id="key-name"
                  type="text"
                  placeholder="Primary Key, Backup Key, etc."
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  className="mt-1 bg-gray-800 border-gray-600 text-white"
                />
              </div>
            </div>
            <Button 
              onClick={addAPIKey} 
              disabled={loading || !newKey.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              {loading ? 'Adding...' : 'Add YouTube API Key'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {apiKeys.length === 0 ? (
        <Alert className="bg-yellow-900/20 border-yellow-500/30">
          <AlertTriangle className="h-4 w-4 text-yellow-400" />
          <AlertDescription className="text-yellow-300">
            No YouTube API keys found. Please add at least one YouTube API key to enable content generation and channel analysis.
          </AlertDescription>
        </Alert>
      ) : (
        <Card className="bg-gradient-to-br from-gray-900/20 to-gray-800/20 border-gray-500/30">
          <CardHeader>
            <CardTitle className="text-white">Current YouTube API Keys</CardTitle>
            <CardDescription className="text-gray-300">
              {apiKeys.length} key(s) configured
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {apiKeys.map((key) => (
                <div key={key.id} className="flex items-center justify-between p-4 rounded-lg border border-gray-600 bg-gray-800/50">
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(key.status)}
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-sm text-gray-300">
                          {maskAPIKey(key.api_key)}
                        </span>
                        <Badge className={getStatusColor(key.status)}>
                          {key.status}
                        </Badge>
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Quota: {key.daily_quota_used}/{key.daily_quota_limit} | 
                        Errors: {key.error_count} | 
                        Added: {new Date(key.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleKeyStatus(key.id, key.status)}
                      disabled={loading}
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
                    >
                      {key.status === 'active' ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteAPIKey(key.id)}
                      disabled={loading}
                      className="border-red-600 text-red-400 hover:bg-red-900/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Alert className="bg-blue-900/20 border-blue-500/30">
        <Shield className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          YouTube API keys are required for channel analysis, video processing, and content generation. 
          Make sure to use valid API keys with sufficient quota.
        </AlertDescription>
      </Alert>
    </div>
  );
};