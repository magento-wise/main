import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Youtube, 
  Plus, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  Key,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface YouTubeKey {
  id: string;
  api_key: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_used_at: string | null;
  created_at: string;
}

export const YouTubeKeyManager = () => {
  const [keys, setKeys] = useState<YouTubeKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    quotaExceeded: 0,
    failed: 0,
    disabled: 0
  });

  const loadKeys = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('user_id', customer.user_id)
        .eq('provider', 'youtube')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setKeys(data || []);
      
      // Calculate stats
      const stats = {
        total: data?.length || 0,
        active: data?.filter(k => k.status === 'active').length || 0,
        quotaExceeded: data?.filter(k => k.status === 'quota_exceeded').length || 0,
        failed: data?.filter(k => k.status === 'failed').length || 0,
        disabled: data?.filter(k => k.status === 'disabled').length || 0
      };
      setStats(stats);

    } catch (error: any) {
      console.error('Error loading keys:', error);
      toast({
        title: "Error loading keys",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const addNewKey = async () => {
    if (!newKey.trim()) {
      toast({
        title: "Invalid key",
        description: "Please enter a valid YouTube API key",
        variant: "destructive"
      });
      return;
    }

    setIsAdding(true);
    try {
      // Test the key first
      const testResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?chart=mostPopular&maxResults=1&regionCode=US&key=${newKey.trim()}`,
        { method: 'GET' }
      );

      if (!testResponse.ok) {
        throw new Error('Invalid or non-working YouTube API key');
      }

      // Add to database
      const { error } = await supabase
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: newKey.trim(),
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          error_count: 0,
          priority: 1
        });

      if (error) throw error;

      toast({
        title: "Key added successfully",
        description: "New YouTube API key has been added and activated",
      });

      setNewKey('');
      loadKeys();

    } catch (error: any) {
      console.error('Error adding key:', error);
      toast({
        title: "Failed to add key",
        description: error.message || "Invalid or non-working API key",
        variant: "destructive"
      });
    } finally {
      setIsAdding(false);
    }
  };

  const deleteKey = async (keyId: string) => {
    try {
      const { error } = await supabase
        .from('platform_api_keys')
        .delete()
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Key deleted",
        description: "YouTube API key has been removed",
      });

      loadKeys();

    } catch (error: any) {
      console.error('Error deleting key:', error);
      toast({
        title: "Error deleting key",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const runFix = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/fix-youtube-api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "YouTube Keys Fixed",
          description: result.message,
        });
        
        loadKeys();
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (error: any) {
      console.error('YouTube key fix failed:', error);
      
      toast({
        title: "Fix Failed",
        description: error.message || 'Failed to fix YouTube API keys',
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKeys();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="default" className="bg-green-500">Active</Badge>;
      case 'quota_exceeded':
        return <Badge variant="secondary" className="bg-orange-500">Quota Exceeded</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      case 'disabled':
        return <Badge variant="outline">Disabled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          YouTube API Key Manager
        </CardTitle>
        <CardDescription>
          Manage your YouTube API keys to ensure content generation works properly
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <Youtube className="h-6 w-6 mx-auto mb-2 text-blue-600" />
            <div className="text-lg font-bold">{stats.total}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Keys</div>
          </div>
          
          <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <CheckCircle className="h-6 w-6 mx-auto mb-2 text-green-600" />
            <div className="text-lg font-bold">{stats.active}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Active</div>
          </div>
          
          <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
            <AlertTriangle className="h-6 w-6 mx-auto mb-2 text-orange-600" />
            <div className="text-lg font-bold">{stats.quotaExceeded}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Quota Exceeded</div>
          </div>
          
          <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <AlertTriangle className="h-6 w-6 mx-auto mb-2 text-red-600" />
            <div className="text-lg font-bold">{stats.failed}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Failed</div>
          </div>
          
          <div className="text-center p-3 bg-gray-50 dark:bg-gray-900/20 rounded-lg">
            <Key className="h-6 w-6 mx-auto mb-2 text-gray-600" />
            <div className="text-lg font-bold">{stats.disabled}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Disabled</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button 
            onClick={loadKeys} 
            disabled={loading}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
          
          <Button 
            onClick={runFix}
            disabled={loading}
            variant="outline"
            size="sm"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Run Fix
          </Button>
        </div>

        {/* Add New Key */}
        <div className="space-y-2">
          <h4 className="font-medium">Add New YouTube API Key</h4>
          <div className="flex gap-2">
            <Input
              placeholder="AIzaSy..."
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              className="flex-1"
            />
            <Button 
              onClick={addNewKey}
              disabled={isAdding || !newKey.trim()}
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              {isAdding ? 'Adding...' : 'Add Key'}
            </Button>
          </div>
          <p className="text-xs text-gray-500">
            Get your YouTube API key from{' '}
            <a 
              href="https://console.cloud.google.com/apis/credentials" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-500 hover:underline"
            >
              Google Cloud Console
            </a>
          </p>
        </div>

        {/* Alerts */}
        {stats.active === 0 && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              No active YouTube API keys found. This will prevent article generation from YouTube channels.
              {stats.quotaExceeded > 0 && ` ${stats.quotaExceeded} keys have exceeded their daily quota.`}
            </AlertDescription>
          </Alert>
        )}

        {stats.quotaExceeded > 0 && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {stats.quotaExceeded} YouTube API keys have exceeded their daily quota. 
              Consider adding more keys or waiting for quota reset (usually at midnight Pacific time).
            </AlertDescription>
          </Alert>
        )}

        {/* Keys List */}
        <div className="space-y-2">
          <h4 className="font-medium">Your YouTube API Keys</h4>
          {keys.length === 0 ? (
            <p className="text-sm text-gray-500">No YouTube API keys found</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {keys.map((key) => (
                <div key={key.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Key className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-mono truncate">
                        {key.api_key.substring(0, 8)}...{key.api_key.substring(key.api_key.length - 4)}
                      </span>
                      {getStatusBadge(key.status)}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>Quota: {key.daily_quota_used}/{key.daily_quota_limit}</span>
                      <span>Errors: {key.error_count}</span>
                      <span>Created: {new Date(key.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <Button
                    onClick={() => deleteKey(key.id)}
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}; 