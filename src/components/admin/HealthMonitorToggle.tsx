import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Activity, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface HealthMonitorToggleProps {
  className?: string;
}

export const HealthMonitorToggle: React.FC<HealthMonitorToggleProps> = ({ className }) => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadHealthMonitorStatus();
  }, []);

  const loadHealthMonitorStatus = async () => {
    try {
      setLoading(true);
      
      // Check system config for monitoring setting
      const { data: systemConfig, error } = await supabase
        .from('system_config')
        .select('enable_auto_monitoring')
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setIsEnabled(systemConfig?.enable_auto_monitoring !== false);
    } catch (error) {
      console.error('Error loading health monitor status:', error);
      toast({
        title: "Error",
        description: "Failed to load health monitor status",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleHealthMonitor = async (enabled: boolean) => {
    try {
      setUpdating(true);
      
      const { error } = await supabase
        .from('system_config')
        .update({ enable_auto_monitoring: enabled })
        .eq('id', (await supabase.from('system_config').select('id').limit(1).single()).data?.id);

      if (error) throw error;

      setIsEnabled(enabled);
      toast({
        title: enabled ? "Health Monitor Enabled" : "Health Monitor Disabled",
        description: `System health monitoring is now ${enabled ? 'enabled' : 'disabled'}`,
      });

      // Reload the page to apply changes immediately
      setTimeout(() => {
        window.location.reload();
      }, 1000);

    } catch (error) {
      console.error('Error toggling health monitor:', error);
      toast({
        title: "Error",
        description: "Failed to update health monitor status",
        variant: "destructive"
      });
    } finally {
      setUpdating(false);
    }
  };

  const getStatusIcon = () => {
    if (loading) return <Activity className="w-4 h-4 animate-spin" />;
    if (isEnabled) return <CheckCircle className="w-4 h-4 text-green-500" />;
    return <XCircle className="w-4 h-4 text-red-500" />;
  };

  const getStatusText = () => {
    if (loading) return "Loading...";
    return isEnabled ? "Enabled" : "Disabled";
  };

  const getStatusColor = () => {
    if (loading) return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    return isEnabled 
      ? "bg-green-500/20 text-green-300 border-green-500/30" 
      : "bg-red-500/20 text-red-300 border-red-500/30";
  };

  if (loading) {
    return (
      <Card className={`bg-zinc-800 border-zinc-700 ${className}`}>
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Activity className="w-5 h-5 animate-spin" />
            Health Monitor Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-gray-400">Loading health monitor status...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`bg-zinc-800 border-zinc-700 ${className}`}>
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Health Monitor Control
        </CardTitle>
        <CardDescription className="text-gray-400">
          Control system health monitoring and alerts
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className={getStatusColor()}>
              {getStatusIcon()}
              <span className="ml-2">{getStatusText()}</span>
            </Badge>
          </div>
          <Switch
            checked={isEnabled}
            onCheckedChange={toggleHealthMonitor}
            disabled={updating}
          />
        </div>
        
        <div className="text-sm text-gray-400 space-y-2">
          <p>
            <strong>When Enabled:</strong> System monitors YouTube API keys, quota usage, and generates alerts for issues.
          </p>
          <p>
            <strong>When Disabled:</strong> No health monitoring or alerts will be generated. Useful when rotation is disabled.
          </p>
        </div>

        {updating && (
          <div className="flex items-center gap-2 text-yellow-400">
            <Activity className="w-4 h-4 animate-spin" />
            <span className="text-sm">Updating health monitor status...</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 