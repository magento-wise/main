import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bug, 
  Database, 
  Key, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const YouTubeDebugPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState('api-keys');
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [systemConfig, setSystemConfig] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadDebugData();
  }, []);

  const loadDebugData = async () => {
    setLoading(true);
    try {
      // Load API Keys
      const { data: keysData, error: keysError } = await supabase
        .from('external_api_keys')
        .select('*')
        .eq('provider', 'youtube');

      if (keysError) {
        console.error('Error loading API keys:', keysError);
      } else {
        setApiKeys(keysData || []);
      }

      // Load Channels
      const { data: channelsData, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*');

      if (channelsError) {
        console.error('Error loading channels:', channelsError);
      } else {
        setChannels(channelsData || []);
      }

      // Load System Config
      const { data: configData, error: configError } = await supabase
        .from('system_config')
        .select('*')
        .single();

      if (configError) {
        console.error('Error loading system config:', configError);
      } else {
        setSystemConfig(configData);
      }

    } catch (error) {
      console.error('Error loading debug data:', error);
    } finally {
      setLoading(false);
    }
  };

  const testApiKey = async (keyId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('validate-youtube-channel', {
        body: { keyId }
      });

      if (error) {
        toast({
          title: "API Key Test Failed",
          description: error.message,
          variant: "destructive"
        });
      } else {
        toast({
          title: "API Key Test Successful",
          description: "Key is working correctly",
        });
      }
    } catch (error: any) {
      toast({
        title: "API Key Test Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getApiKeyStatus = (key: any) => {
    if (!key.last_used_at) return 'Never Used';
    const lastUsed = new Date(key.last_used_at);
    const now = new Date();
    const diffHours = (now.getTime() - lastUsed.getTime()) / (1000 * 60 * 60);
    
    if (diffHours < 1) return 'Used Recently';
    if (diffHours < 24) return 'Used Today';
    if (diffHours < 168) return 'Used This Week';
    return 'Used Long Ago';
  };

  const getChannelStatus = (channel: any) => {
    if (!channel.active_status) return 'Inactive';
    if (!channel.monitoring_enabled) return 'Paused';
    if (channel.monitoring_status === 'error') return 'Error';
    return 'Active';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bug className="h-5 w-5" />
          YouTube Debug Panel
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="api-keys">API Keys</TabsTrigger>
            <TabsTrigger value="channels">Channels</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>

          <TabsContent value="api-keys" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">YouTube API Keys</h3>
              <Button onClick={loadDebugData} disabled={loading} size="sm">
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
            
            <div className="space-y-3">
              {apiKeys.map((key) => (
                <Card key={key.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Key className="h-4 w-4" />
                        <span className="font-medium">{key.key_name || 'Unnamed Key'}</span>
                        <Badge variant={key.is_valid ? "default" : "destructive"}>
                          {key.is_valid ? 'Valid' : 'Invalid'}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>Status: {getApiKeyStatus(key)}</p>
                        <p>Usage Count: {key.usage_count || 0}</p>
                        <p>Last Used: {key.last_used_at ? 
                          new Date(key.last_used_at).toLocaleString('he-IL') : 
                          'Never'
                        }</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => testApiKey(key.id)}
                      size="sm"
                      variant="outline"
                    >
                      Test Key
                    </Button>
                  </div>
                </Card>
              ))}
              
              {apiKeys.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No YouTube API keys found
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="channels" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">YouTube Channels</h3>
              <Button onClick={loadDebugData} disabled={loading} size="sm">
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
            
            <div className="space-y-3">
              {channels.map((channel) => (
                <Card key={channel.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium">{channel.channel_name}</span>
                        <Badge 
                          variant={getChannelStatus(channel) === 'Active' ? "default" : "secondary"}
                          className={
                            getChannelStatus(channel) === 'Active' ? 'bg-green-100 text-green-800' :
                            getChannelStatus(channel) === 'Error' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }
                        >
                          {getChannelStatus(channel)}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>Channel ID: {channel.channel_id}</p>
                        <p>Subscribers: {channel.subscriber_count?.toLocaleString() || 'N/A'}</p>
                        <p>Last Check: {channel.last_checked_at ? 
                          new Date(channel.last_checked_at).toLocaleString('he-IL') : 
                          'Never'
                        }</p>
                        <p>Articles Generated: {channel.articles_generated || 0}</p>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
              
              {channels.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No YouTube channels found
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="system" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">System Configuration</h3>
              <Button onClick={loadDebugData} disabled={loading} size="sm">
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
            
            {systemConfig ? (
              <Card className="p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Monitoring Enabled</p>
                    <p className="font-medium">{systemConfig.monitoring_enabled ? 'Yes' : 'No'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Interval (hours)</p>
                    <p className="font-medium">{systemConfig.monitoring_interval_hours || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Active Channels</p>
                    <p className="font-medium">{systemConfig.active_channels_count || 0}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Last Global Check</p>
                    <p className="font-medium">
                      {systemConfig.last_global_check ? 
                        new Date(systemConfig.last_global_check).toLocaleString('he-IL') : 
                        'Never'
                      }
                    </p>
                  </div>
                </div>
              </Card>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No system configuration found
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default YouTubeDebugPanel; 