import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { 
  Youtube, 
  RefreshCw, 
  CheckCircle2, 
  XCircle,
  Settings
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface YouTubeRotationConfig {
  enabled: boolean;
  provider: string;
}

const YouTubeApiRotationToggle = () => {
  const [config, setConfig] = useState<YouTubeRotationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [rotationStatus, setRotationStatus] = useState<{
    total_keys: number;
    active_keys: number;
    last_rotation: string | null;
  } | null>(null);

  useEffect(() => {
    loadConfig();
    loadRotationStatus();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      
      // Try to get YouTube rotation config
      const { data, error } = await supabase
        .from('rotation_config')
        .select('config_value')
        .eq('config_key', 'youtube_api_rotation')
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setConfig(data.config_value as unknown as YouTubeRotationConfig);
      } else {
        // Create default config if it doesn't exist
        const defaultConfig: YouTubeRotationConfig = {
          enabled: false,
          provider: 'youtube'
        };
        
        const { error: insertError } = await supabase
          .from('rotation_config')
          .insert({
            config_key: 'youtube_api_rotation',
            config_value: defaultConfig as unknown as any
          });

        if (insertError) throw insertError;
        setConfig(defaultConfig);
      }
    } catch (error) {
      console.error('Error loading YouTube rotation config:', error);
      toast({
        title: "Error",
        description: "Failed to load YouTube API rotation configuration",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadRotationStatus = async () => {
    try {
      // Get YouTube API keys count
      const { data: youtubeKeys, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube');

      if (error) throw error;

      const total = youtubeKeys?.length || 0;
      const active = youtubeKeys?.filter(key => key.status === 'active').length || 0;
      
      // Get last rotation from logs
      const { data: lastRotation } = await supabase
        .from('api_key_rotation_log')
        .select('rotation_triggered_at')
        .order('rotation_triggered_at', { ascending: false })
        .limit(1)
        .single();

      setRotationStatus({
        total_keys: total,
        active_keys: active,
        last_rotation: lastRotation?.rotation_triggered_at || null
      });
    } catch (error) {
      console.error('Error loading rotation status:', error);
    }
  };

  const toggleRotation = async () => {
    if (!config) return;
    
    setToggling(true);
    try {
      const newConfig = { ...config, enabled: !config.enabled };
      
      const { error } = await supabase
        .from('rotation_config')
        .update({ config_value: newConfig as unknown as any })
        .eq('config_key', 'youtube_api_rotation');

      if (error) throw error;

      setConfig(newConfig);
      toast({
        title: newConfig.enabled ? "YouTube API Rotation Enabled" : "YouTube API Rotation Disabled",
        description: `YouTube API key rotation is now ${newConfig.enabled ? 'enabled' : 'disabled'}`,
      });

      // Optionally trigger rotation service
      if (newConfig.enabled) {
        try {
          await supabase.functions.invoke('api-rotation-automation', {
            body: { 
              operation: 'start_youtube_rotation',
              provider: 'youtube'
            }
          });
        } catch (rotationError) {
          console.error('Error starting YouTube rotation:', rotationError);
        }
      }
    } catch (error) {
      console.error('Error toggling YouTube rotation:', error);
      toast({
        title: "Error",
        description: "Failed to toggle YouTube API rotation",
        variant: "destructive"
      });
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-zinc-800 border border-zinc-700 p-4">
        <div className="flex items-center justify-center py-4">
          <RefreshCw className="w-5 h-5 animate-spin text-white mr-2" />
          <span className="text-white">Loading YouTube rotation settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-800 border border-zinc-700 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Youtube className="w-5 h-5 text-red-400" />
          <div>
            <h3 className="text-white font-medium">YouTube API Rotation</h3>
            <p className="text-gray-400 text-sm">Automatically rotate YouTube API keys to manage quota limits</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge className={config?.enabled ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>
            {config?.enabled ? 'ENABLED' : 'DISABLED'}
          </Badge>
          <Switch
            checked={config?.enabled || false}
            onCheckedChange={toggleRotation}
            disabled={toggling}
            className="data-[state=checked]:bg-red-600"
          />
        </div>
      </div>

      {/* Status Information */}
      {rotationStatus && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
          <div className="bg-zinc-900 p-3 border border-zinc-700">
            <div className="text-white font-bold text-xl">
              {rotationStatus.active_keys}/{rotationStatus.total_keys}
            </div>
            <div className="text-gray-400 text-xs">Active YouTube Keys</div>
          </div>
          <div className="bg-zinc-900 p-3 border border-zinc-700">
            <div className="flex items-center gap-2">
              {config?.enabled ? (
                <CheckCircle2 className="w-4 h-4 text-green-400" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" />
              )}
              <span className={`font-bold text-lg ${config?.enabled ? 'text-green-400' : 'text-red-400'}`}>
                {config?.enabled ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="text-gray-400 text-xs">Rotation Status</div>
          </div>
          <div className="bg-zinc-900 p-3 border border-zinc-700">
            <div className="text-white font-bold text-sm">
              {rotationStatus.last_rotation 
                ? new Date(rotationStatus.last_rotation).toLocaleDateString()
                : 'Never'
              }
            </div>
            <div className="text-gray-400 text-xs">Last Rotation</div>
          </div>
        </div>
      )}

      {/* Configuration Details */}
      {config?.enabled && (
        <div className="bg-zinc-900 p-3 border border-zinc-700 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white font-medium">Rotation Configuration</span>
            <Settings className="w-4 h-4 text-gray-400" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            <div className="text-gray-300">
              <span className="text-gray-400">Provider:</span> YouTube Data API v3
            </div>
            <div className="text-gray-300">
              <span className="text-gray-400">Auto-failover:</span> Enabled
            </div>
            <div className="text-gray-300">
              <span className="text-gray-400">Quota monitoring:</span> Real-time
            </div>
            <div className="text-gray-300">
              <span className="text-gray-400">Error recovery:</span> Automatic
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={loadRotationStatus}
          className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
        >
          <RefreshCw className="w-3 h-3 mr-1" />
          Refresh Status
        </Button>
        {config?.enabled && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              supabase.functions.invoke('force-api-key-rotation', {
                body: { provider: 'youtube' }
              }).then(() => {
                toast({
                  title: "Rotation Triggered",
                  description: "YouTube API key rotation has been manually triggered"
                });
                loadRotationStatus();
              }).catch((error) => {
                console.error('Error triggering rotation:', error);
                toast({
                  title: "Error",
                  description: "Failed to trigger rotation",
                  variant: "destructive"
                });
              });
            }}
            className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
          >
            <Youtube className="w-3 h-3 mr-1" />
            Force Rotate Now
          </Button>
        )}
      </div>
    </div>
  );
};

export default YouTubeApiRotationToggle;