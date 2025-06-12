
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Clock, KeyRound, Settings } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ProcessingQueueItem {
  id: string;
  video_title: string;
  status: string;
  priority: number;
  scheduled_for: string;
  client_id: string;
  customer_name?: string;
  customer_email?: string;
}

const YouTubeSystem = () => {
  const [apiKey, setApiKey] = useState('');
  const [isApiKeyValid, setIsApiKeyValid] = useState(false);
  const [isMonitoringEnabled, setIsMonitoringEnabled] = useState(true);
  const [monitoringInterval, setMonitoringInterval] = useState(6);
  const [processingQueue, setProcessingQueue] = useState<ProcessingQueueItem[]>([]);

  useEffect(() => {
    // Load API key and system settings on component mount
    loadApiKey();
    loadSystemSettings();
    fetchProcessingQueue();
  }, []);

  const loadApiKey = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('api_key')
        .limit(1)
        .single();

      if (error) throw error;
      if (data?.api_key) {
        setApiKey(data.api_key);
        setIsApiKeyValid(true);
      }
    } catch (error) {
      console.error('Error loading API key:', error);
      toast({
        title: "Error",
        description: "Failed to load API key",
        variant: "destructive"
      });
    }
  };

  const loadSystemSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select('monitoring_interval_hours, enable_auto_monitoring')
        .limit(1)
        .single();

      if (error) throw error;
      if (data) {
        setMonitoringInterval(data.monitoring_interval_hours || 6);
        setIsMonitoringEnabled(data.enable_auto_monitoring || true);
      }
    } catch (error) {
      console.error('Error loading system settings:', error);
      toast({
        title: "Error",
        description: "Failed to load system settings",
        variant: "destructive"
      });
    }
  };

  const saveApiKey = async () => {
    try {
      const { error } = await supabase
        .from('youtube_api_keys')
        .upsert({ api_key: apiKey }, { onConflict: 'api_key' });

      if (error) throw error;
      setIsApiKeyValid(true);
      toast({
        title: "Success",
        description: "API key saved successfully",
      });
    } catch (error) {
      console.error('Error saving API key:', error);
      toast({
        title: "Error",
        description: "Failed to save API key",
        variant: "destructive"
      });
    }
  };

  const updateSystemSettings = async () => {
    try {
      const { error } = await supabase
        .from('system_config')
        .update({
          monitoring_interval_hours: monitoringInterval,
          enable_auto_monitoring: isMonitoringEnabled
        })
        .eq('id', (await supabase.from('system_config').select('id').limit(1).single()).data?.id);

      if (error) throw error;
      toast({
        title: "Success",
        description: "System settings updated successfully",
      });
    } catch (error) {
      console.error('Error updating system settings:', error);
      toast({
        title: "Error",
        description: "Failed to update system settings",
        variant: "destructive"
      });
    }
  };

  const fetchProcessingQueue = async () => {
    try {
      // First, get the content queue items
      const { data: queueData, error: queueError } = await supabase
        .from('content_queue')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (queueError) throw queueError;

      // Then get customer data separately and combine
      const queueWithCustomers: ProcessingQueueItem[] = [];
      
      if (queueData && queueData.length > 0) {
        for (const item of queueData) {
          let customerName = 'Unknown';
          let customerEmail = 'Unknown';
          
          if (item.client_id) {
            // Try customers table first
            const { data: customerData } = await supabase
              .from('customers')
              .select('full_name, email')
              .eq('id', item.client_id)
              .single();
            
            if (customerData) {
              customerName = customerData.full_name || 'Unknown';
              customerEmail = customerData.email || 'Unknown';
            } else {
              // Try clients table as fallback
              const { data: clientData } = await supabase
                .from('clients')
                .select('name, email')
                .eq('id', item.client_id)
                .single();
              
              if (clientData) {
                customerName = clientData.name || 'Unknown';
                customerEmail = clientData.email || 'Unknown';
              }
            }
          }
          
          queueWithCustomers.push({
            ...item,
            customer_name: customerName,
            customer_email: customerEmail
          });
        }
      }
      
      setProcessingQueue(queueWithCustomers);
    } catch (error) {
      console.error('Error fetching processing queue:', error);
      toast({
        title: "Error",
        description: "Failed to fetch processing queue",
        variant: "destructive"
      });
    }
  };

  const totalQueueLength = processingQueue.length;
  const completedItems = processingQueue.filter(item => item.status === 'completed').length;
  const errorItems = processingQueue.filter(item => item.status === 'error').length;

  return (
    <div className="space-y-6">
      {/* API Key Management */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <KeyRound className="w-5 h-5 mr-2" />
            YouTube API Key
          </CardTitle>
          <CardDescription className="text-gray-300">
            Manage your YouTube API key for content monitoring
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="api-key" className="text-white">API Key</Label>
            <Input
              id="api-key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              type="password"
            />
          </div>
          <Button onClick={saveApiKey} disabled={!apiKey} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
            {isApiKeyValid ? 'Update API Key' : 'Save API Key'}
          </Button>
        </CardContent>
      </Card>

      {/* Processing Queue Overview */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Clock className="w-5 h-5 mr-2" />
            Processing Queue Overview
          </CardTitle>
          <CardDescription className="text-gray-300">
            Monitor content processing status and customer queue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {processingQueue.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No items in processing queue</p>
            ) : (
              <div className="space-y-3">
                {processingQueue.slice(0, 10).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          item.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                          item.status === 'processing' ? 'bg-blue-500/20 text-blue-400' :
                          item.status === 'error' ? 'bg-red-500/20 text-red-400' :
                          'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {item.status}
                        </span>
                        <div>
                          <p className="text-white font-medium">{item.video_title || 'Untitled'}</p>
                          <p className="text-gray-400 text-sm">{item.customer_name}</p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-white text-sm">Priority: {item.priority}</p>
                      <p className="text-gray-400 text-xs">
                        {item.scheduled_for ? new Date(item.scheduled_for).toLocaleDateString() : 'Not scheduled'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Monitoring Controls */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            Monitoring Controls
          </CardTitle>
          <CardDescription className="text-gray-300">
            Adjust system-wide content monitoring settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="monitoring-enabled" className="text-white">Enable Auto Monitoring</Label>
            <Switch
              id="monitoring-enabled"
              checked={isMonitoringEnabled}
              onCheckedChange={(checked) => setIsMonitoringEnabled(checked)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="monitoring-interval" className="text-white">Monitoring Interval (hours)</Label>
            <Input
              id="monitoring-interval"
              type="number"
              value={monitoringInterval}
              onChange={(e) => setMonitoringInterval(Number(e.target.value))}
            />
          </div>
          <Button onClick={updateSystemSettings} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
            Update Settings
          </Button>
        </CardContent>
      </Card>

      {/* Statistics */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">System Statistics</CardTitle>
          <CardDescription className="text-gray-300">
            Overview of content processing statistics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-gray-400">Total in Queue</p>
              <p className="text-2xl font-bold text-white">{totalQueueLength}</p>
            </div>
            <div>
              <p className="text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-green-400">{completedItems}</p>
            </div>
            <div>
              <p className="text-gray-400">Errors</p>
              <p className="text-2xl font-bold text-red-400">{errorItems}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default YouTubeSystem;
