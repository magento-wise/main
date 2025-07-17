import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { CircleCheck, CircleAlert, CircleX, Youtube } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const SystemHealthIndicator: React.FC = () => {
  const [systemConfig, setSystemConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Update system health check first
        await supabase.functions.invoke('system-health-update');
        
        // Fetch system config
        const configResponse = await supabase
          .from('system_config')
          .select('enable_auto_monitoring, last_global_check')
          .order('id', { ascending: false })
          .limit(1)
          .single();

        if (configResponse.error) throw configResponse.error;
        setSystemConfig(configResponse.data);

      } catch (error) {
        console.error('Error fetching system health data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    
    // Set up interval to update every 5 minutes
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  const getHealthStatus = () => {
    if (!systemConfig || !systemConfig.last_global_check) return 'unknown';
    
    const isAutoMonitoringEnabled = systemConfig.enable_auto_monitoring;
    const lastCheck = new Date(systemConfig.last_global_check);
    const now = new Date();
    const hoursSinceLastCheck = (now.getTime() - lastCheck.getTime()) / (1000 * 60 * 60);
    
    if (!isAutoMonitoringEnabled) return 'disabled';
    if (hoursSinceLastCheck > 48) return 'error';
    if (hoursSinceLastCheck > 24) return 'warning';
    return 'healthy';
  };

  const status = getHealthStatus();
  
  const getStatusConfig = () => {
    switch (status) {
      case 'healthy':
        return {
          icon: CircleCheck,
          color: 'bg-green-500/20 text-green-300 border-green-500/30',
          text: 'Monitoring Active'
        };
      case 'warning':
        return {
          icon: CircleAlert,
          color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
          text: 'Check Delayed'
        };
      case 'error':
        return {
          icon: CircleX,
          color: 'bg-red-500/20 text-red-300 border-red-500/30',
          text: 'System Issue'
        };
      case 'disabled':
        return {
          icon: CircleX,
          color: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
          text: 'Monitoring Off'
        };
      default:
        return {
          icon: CircleAlert,
          color: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
          text: 'Unknown'
        };
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-3">
        <Badge variant="outline" className="bg-gray-500/20 text-gray-300 border-gray-500/30 backdrop-blur-sm">
          Loading...
        </Badge>
      </div>
    );
  }

  const statusConfig = getStatusConfig();
  const Icon = statusConfig.icon;

  return (
    <div className="flex items-center gap-3">
      <Badge 
        variant="outline" 
        className={`${statusConfig.color} backdrop-blur-sm flex items-center gap-2`}
      >
        <Icon className="w-3 h-3" />
        {statusConfig.text}
      </Badge>
      
      <Badge 
        variant="outline" 
        className="bg-blue-500/20 text-blue-300 border-blue-500/30 backdrop-blur-sm flex items-center gap-2"
      >
        <Youtube className="w-3 h-3" />
        YouTube Monitor
      </Badge>
    </div>
  );
};