
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Key, Activity } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import CustomAlert from '@/components/ui/custom-alert';

interface YouTubeAPIKey {
  id: string;
  api_key: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  is_active: boolean;
  last_used_at: string;
  error_count: number;
  created_at: string;
}

const YouTubeAPIKeyManager = () => {
  const [apiKeys, setApiKeys] = useState<YouTubeAPIKey[]>([]);
  const [newApiKey, setNewApiKey] = useState('');
  const [newQuotaLimit, setNewQuotaLimit] = useState(10000);
  const [isLoading, setIsLoading] = useState(false);
  
  // Custom alert state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'info' as const,
    id: ''
  });

  useEffect(() => {
    fetchApiKeys();
  }, []);

  const fetchApiKeys = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApiKeys(data || []);
    } catch (error: any) {
      console.error('Error fetching API keys:', error);
      toast({
        title: "Error",
        description: "Failed to fetch API keys",
        variant: "destructive"
      });
    }
  };

  const addApiKey = async () => {
    if (!newApiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .insert({
          api_key: newApiKey.trim(),
          daily_quota_limit: newQuotaLimit,
          is_active: true
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key added successfully"
      });

      setNewApiKey('');
      setNewQuotaLimit(10000);
      fetchApiKeys();
    } catch (error: any) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add API key",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleApiKeyStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `API key ${!currentStatus ? 'activated' : 'deactivated'}`
      });

      fetchApiKeys();
    } catch (error: any) {
      console.error('Error updating API key status:', error);
      toast({
        title: "Error",
        description: "Failed to update API key status",
        variant: "destructive"
      });
    }
  };

  const showAlert = (title: string, message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info', id?: string) => {
    setAlertConfig({ title, message, type, id: id || '' });
    setAlertOpen(true);
  };

    const confirmDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });

      fetchApiKeys();
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete API key",
        variant: "destructive"
      });
    }
  };

  const deleteApiKey = async (id: string) => {
    showAlert('Delete API Key', 'Are you sure you want to delete this API key?', 'warning', id);
  };

  const resetQuotaUsage = async (id: string) => {
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .update({ daily_quota_used: 0, error_count: 0 })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Quota usage reset successfully"
      });

      fetchApiKeys();
    } catch (error: any) {
      console.error('Error resetting quota:', error);
      toast({
        title: "Error",
        description: "Failed to reset quota usage",
        variant: "destructive"
      });
    }
  };

  const getQuotaPercentage = (used: number, limit: number) => {
    return Math.round((used / limit) * 100);
  };

  const getQuotaStatus = (percentage: number) => {
    if (percentage >= 90) return 'destructive';
    if (percentage >= 70) return 'secondary';
    return 'default';
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return key;
    return key.substring(0, 4) + '...' + key.substring(key.length - 4);
  };

  return (
    <div className="space-y-6">
      {/* Add New API Key */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Plus className="w-5 h-5 mr-2" />
            Add YouTube API Key
          </CardTitle>
          <CardDescription className="text-gray-300">
            Add a new YouTube Data API v3 key for content monitoring
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="api-key" className="text-white">API Key</Label>
              <Input
                id="api-key"
                value={newApiKey}
                onChange={(e) => setNewApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quota-limit" className="text-white">Daily Quota Limit</Label>
              <Input
                id="quota-limit"
                type="number"
                value={newQuotaLimit}
                onChange={(e) => setNewQuotaLimit(Number(e.target.value))}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>
          <Button 
            onClick={addApiKey} 
            disabled={isLoading}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isLoading ? 'Adding...' : 'Add API Key'}
          </Button>
        </CardContent>
      </Card>

      {/* API Keys Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Key className="w-5 h-5 mr-2" />
            YouTube API Keys ({apiKeys.length})
          </CardTitle>
          <CardDescription className="text-gray-300">
            Manage your YouTube API keys and monitor their usage
          </CardDescription>
        </CardHeader>
        <CardContent>
          {apiKeys.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No API keys configured</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead className="text-gray-300">API Key</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Quota Usage</TableHead>
                    <TableHead className="text-gray-300">Errors</TableHead>
                    <TableHead className="text-gray-300">Last Used</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {apiKeys.map((key) => {
                    const quotaPercentage = getQuotaPercentage(key.daily_quota_used, key.daily_quota_limit);
                    return (
                      <TableRow key={key.id} className="border-white/10">
                        <TableCell className="text-white font-mono">
                          {maskApiKey(key.api_key)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Switch
                              checked={key.is_active}
                              onCheckedChange={() => toggleApiKeyStatus(key.id, key.is_active)}
                            />
                            <Badge variant={key.is_active ? "default" : "secondary"}>
                              {key.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <Badge variant={getQuotaStatus(quotaPercentage)}>
                              {quotaPercentage}%
                            </Badge>
                            <div className="text-xs text-gray-400">
                              {key.daily_quota_used.toLocaleString()} / {key.daily_quota_limit.toLocaleString()}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-white">
                          {key.error_count}
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {new Date(key.last_used_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => resetQuotaUsage(key.id)}
                              className="border-white/20 text-white hover:bg-white/10"
                            >
                              <Activity className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => deleteApiKey(key.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">API Key Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <p className="text-gray-400">Total Keys</p>
              <p className="text-2xl font-bold text-white">{apiKeys.length}</p>
            </div>
            <div>
              <p className="text-gray-400">Active Keys</p>
              <p className="text-2xl font-bold text-green-400">
                {apiKeys.filter(k => k.is_active).length}
              </p>
            </div>
            <div>
              <p className="text-gray-400">Total Quota Used</p>
              <p className="text-2xl font-bold text-blue-400">
                {apiKeys.reduce((sum, k) => sum + k.daily_quota_used, 0).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-gray-400">Total Errors</p>
              <p className="text-2xl font-bold text-red-400">
                {apiKeys.reduce((sum, k) => sum + k.error_count, 0)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Custom Alert */}
      <CustomAlert
        open={alertOpen}
        onOpenChange={setAlertOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={() => {
          if (alertConfig.id) {
            confirmDelete(alertConfig.id);
          }
        }}
      />
    </div>
  );
};

export default YouTubeAPIKeyManager;
