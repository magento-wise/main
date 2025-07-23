import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  RefreshCw, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Activity,
  Settings,
  AlertTriangle,
  Play,
  Pause,
  Zap
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface RotationStatus {
  total_keys: number;
  active_keys: number;
  total_quota_used: number;
  total_quota_limit: number;
  rotations_24h: number;
  last_rotation: string | null;
  system_health: string;
}

interface RotationConfig {
  enabled: boolean;
  time_based_rotation_minutes: number;
  quota_threshold_percentage: number;
  request_count_threshold: number;
  error_threshold: number;
  auto_recovery_enabled: boolean;
  load_balancing_enabled: boolean;
  rotation_strategy: string;
}

interface RotationLog {
  id: string;
  rotation_type: string;
  from_key_id: string | null;
  to_key_id: string;
  reason: string;
  rotation_triggered_at: string;
  success: boolean;
}

const ApiRotationAutomationDashboard = () => {
  const [status, setStatus] = useState<RotationStatus | null>(null);
  const [config, setConfig] = useState<RotationConfig | null>(null);
  const [recentLogs, setRecentLogs] = useState<RotationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
    
    // Refresh data every 30 seconds
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load rotation status
      await loadRotationStatus();
      
      // Load configuration
      await loadRotationConfig();
      
      // Load recent rotation logs
      await loadRecentLogs();
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast({
        title: "Error",
        description: "Failed to load rotation dashboard data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadRotationStatus = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('api-rotation-automation', {
        body: { operation: 'get_rotation_status' }
      });

      if (error) throw error;
      setStatus(data);
    } catch (error) {
      console.error('Error loading rotation status:', error);
    }
  };

  const loadRotationConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('rotation_config')
        .select('config_value')
        .eq('config_key', 'api_key_rotation')
        .single();

      if (error) throw error;
      setConfig(data.config_value as unknown as RotationConfig);
    } catch (error) {
      console.error('Error loading rotation config:', error);
    }
  };

  const loadRecentLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('api_key_rotation_log')
        .select('*')
        .order('rotation_triggered_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setRecentLogs(data || []);
    } catch (error) {
      console.error('Error loading rotation logs:', error);
    }
  };

  const triggerOperation = async (operation: string, label: string) => {
    setOperationLoading(operation);
    try {
      const { data, error } = await supabase.functions.invoke('api-rotation-automation', {
        body: { operation }
      });

      if (error) throw error;

      toast({
        title: "Operation Completed",
        description: data.message || `${label} completed successfully`,
      });

      // Refresh data after operation
      await loadDashboardData();
    } catch (error) {
      console.error(`Error running ${operation}:`, error);
      toast({
        title: "Operation Failed",
        description: `Failed to run ${label}`,
        variant: "destructive"
      });
    } finally {
      setOperationLoading(null);
    }
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy': return 'text-green-400';
      case 'warning': return 'text-orange-400';
      case 'error': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getRotationTypeColor = (type: string) => {
    switch (type) {
      case 'time_based': return 'bg-blue-500/20 text-blue-400';
      case 'quota_based': return 'bg-orange-500/20 text-orange-400';
      case 'request_based': return 'bg-purple-500/20 text-purple-400';
      case 'error_based': return 'bg-red-500/20 text-red-400';
      case 'auto_recovery': return 'bg-green-500/20 text-green-400';
      case 'manual': return 'bg-gray-500/20 text-gray-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  const formatRotationType = (type: string) => {
    return type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const toggleAutomation = async () => {
    if (!config) return;
    
    setOperationLoading('toggle_automation');
    try {
      const newConfig = { ...config, enabled: !config.enabled };
      
      const { error } = await supabase
        .from('rotation_config')
        .update({ config_value: newConfig })
        .eq('config_key', 'api_key_rotation');

      if (error) throw error;

      setConfig(newConfig);
      toast({
        title: config.enabled ? "Automation Disabled" : "Automation Enabled",
        description: `API key rotation automation is now ${config.enabled ? 'disabled' : 'enabled'}`,
      });
    } catch (error) {
      console.error('Error toggling automation:', error);
      toast({
        title: "Error",
        description: "Failed to toggle automation",
        variant: "destructive"
      });
    } finally {
      setOperationLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-zinc-800 border border-zinc-700 p-4">
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="w-6 h-6 animate-spin text-white mr-2" />
          <span className="text-white">Loading rotation dashboard...</span>
        </div>
      </div>
    );
  }

  const quotaPercentage = status ? (status.total_quota_used / status.total_quota_limit) * 100 : 0;

  return (
    <div className="bg-zinc-800 border border-zinc-700 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-medium flex items-center">
          <Activity className="w-5 h-5 mr-2" />
          API Key Rotation Automation
        </h3>
        <div className="flex items-center gap-2">
          {config && (
            <Button
              size="sm"
              variant={config.enabled ? "destructive" : "default"}
              onClick={toggleAutomation}
              disabled={operationLoading === 'toggle_automation'}
              className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
            >
              {operationLoading === 'toggle_automation' ? (
                <RefreshCw className="w-3 h-3 animate-spin mr-1" />
              ) : config.enabled ? (
                <Pause className="w-3 h-3 mr-1" />
              ) : (
                <Play className="w-3 h-3 mr-1" />
              )}
              {config.enabled ? 'Disable' : 'Enable'}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={loadDashboardData}
            disabled={loading}
            className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
          >
            <RefreshCw className={`w-3 h-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Status Overview */}
      {status && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div className="bg-zinc-900 p-3 border border-zinc-700">
            <div className="text-white font-bold text-xl">{status.active_keys}/{status.total_keys}</div>
            <div className="text-gray-400 text-xs">Active Keys</div>
          </div>
          <div className="bg-zinc-900 p-3 border border-zinc-700">
            <div className="text-white font-bold text-xl">{quotaPercentage.toFixed(1)}%</div>
            <div className="text-gray-400 text-xs">Quota Used</div>
          </div>
          <div className="bg-zinc-900 p-3 border border-zinc-700">
            <div className="text-white font-bold text-xl">{status.rotations_24h}</div>
            <div className="text-gray-400 text-xs">Rotations (24h)</div>
          </div>
          <div className="bg-zinc-900 p-3 border border-zinc-700">
            <div className={`font-bold text-xl ${getHealthColor(status.system_health)}`}>
              {status.system_health}
            </div>
            <div className="text-gray-400 text-xs">System Health</div>
          </div>
        </div>
      )}

      {/* Automation Status */}
      {config && (
        <div className="bg-zinc-900 p-3 border border-zinc-700 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white font-medium">Automation Status</span>
            <Badge className={config.enabled ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>
              {config.enabled ? 'ENABLED' : 'DISABLED'}
            </Badge>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <div className="text-gray-300">
              <span className="text-gray-400">Time-based:</span> {config.time_based_rotation_minutes}m
            </div>
            <div className="text-gray-300">
              <span className="text-gray-400">Quota threshold:</span> {config.quota_threshold_percentage}%
            </div>
            <div className="text-gray-300">
              <span className="text-gray-400">Request threshold:</span> {config.request_count_threshold}
            </div>
            <div className="text-gray-300">
              <span className="text-gray-400">Strategy:</span> {config.rotation_strategy}
            </div>
          </div>
        </div>
      )}

      {/* Manual Controls */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        <Button
          size="sm"
          variant="outline"
          onClick={() => triggerOperation('time_based_rotation', 'Time-based rotation')}
          disabled={operationLoading === 'time_based_rotation'}
          className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
        >
          {operationLoading === 'time_based_rotation' ? (
            <RefreshCw className="w-3 h-3 animate-spin mr-1" />
          ) : (
            <Clock className="w-3 h-3 mr-1" />
          )}
          Time Rotation
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => triggerOperation('quota_based_rotation', 'Quota-based rotation')}
          disabled={operationLoading === 'quota_based_rotation'}
          className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
        >
          {operationLoading === 'quota_based_rotation' ? (
            <RefreshCw className="w-3 h-3 animate-spin mr-1" />
          ) : (
            <Activity className="w-3 h-3 mr-1" />
          )}
          Quota Rotation
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => triggerOperation('request_based_rotation', 'Request-based rotation')}
          disabled={operationLoading === 'request_based_rotation'}
          className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
        >
          {operationLoading === 'request_based_rotation' ? (
            <RefreshCw className="w-3 h-3 animate-spin mr-1" />
          ) : (
            <Zap className="w-3 h-3 mr-1" />
          )}
          Request Rotation
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => triggerOperation('auto_recovery', 'Auto-recovery')}
          disabled={operationLoading === 'auto_recovery'}
          className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
        >
          {operationLoading === 'auto_recovery' ? (
            <RefreshCw className="w-3 h-3 animate-spin mr-1" />
          ) : (
            <CheckCircle2 className="w-3 h-3 mr-1" />
          )}
          Auto Recovery
        </Button>
      </div>

      <div className="flex gap-2 mb-4">
        <Button
          variant="outline"
          onClick={() => triggerOperation('force_rotation', 'Force rotation')}
          disabled={operationLoading === 'force_rotation'}
          className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600 flex-1"
        >
          {operationLoading === 'force_rotation' ? (
            <RefreshCw className="w-3 h-3 animate-spin mr-1" />
          ) : (
            <RotateCcw className="w-3 h-3 mr-1" />
          )}
          Force Rotation Now
        </Button>
      </div>

      {/* Recent Rotation Activity */}
      <div className="bg-zinc-900 p-3 border border-zinc-700">
        <h4 className="text-white font-medium mb-2 flex items-center">
          <Activity className="w-4 h-4 mr-2" />
          Recent Rotation Activity
        </h4>
        {recentLogs.length > 0 ? (
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {log.success ? (
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                  ) : (
                    <XCircle className="w-3 h-3 text-red-400" />
                  )}
                  <Badge className={getRotationTypeColor(log.rotation_type)}>
                    {formatRotationType(log.rotation_type)}
                  </Badge>
                  <span className="text-gray-300">{log.reason}</span>
                </div>
                <span className="text-gray-400">
                  {new Date(log.rotation_triggered_at).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-gray-400 text-sm py-2">No recent rotation activity</div>
        )}
      </div>
    </div>
  );
};

export default ApiRotationAutomationDashboard;