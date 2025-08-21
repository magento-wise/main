import { useEffect, useState } from 'react';
import { systemHealthMonitor, type SystemHealthStatus } from '@/services/SystemHealthMonitor';
import type { SystemAlert } from '@/components/alerts/SystemHealthAlert';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

export function useSystemHealth() {
  const { user } = useAuth();
  const [status, setStatus] = useState<SystemHealthStatus>({
    apiKeysStatus: 'healthy',
    promptSystemStatus: 'healthy',
    lastChecked: new Date(),
    alerts: []
  });
  
  const [activeAlerts, setActiveAlerts] = useState<SystemAlert[]>([]);
  const [isHealthMonitorEnabled, setIsHealthMonitorEnabled] = useState(true);

  useEffect(() => {
    // Only start monitoring for admin user
    if (user?.email !== 'yacov@ygl.co.il') return;
    
    // Check if health monitoring should be disabled
    const checkHealthMonitorStatus = async () => {
      try {
        // Check if YouTube rotation is disabled
        const { data: rotationConfig } = await supabase
          .from('rotation_config')
          .select('config_value')
          .eq('config_key', 'youtube_api_rotation')
          .single();

        const configValue = rotationConfig?.config_value as { enabled?: boolean } | null;
        if (configValue?.enabled === false) {
          console.log('🚀 Health monitor disabled - YouTube rotation is disabled');
          setIsHealthMonitorEnabled(false);
          return;
        }

        // Check system config for monitoring setting
        const { data: systemConfig } = await supabase
          .from('system_config')
          .select('enable_auto_monitoring')
          .limit(1)
          .single();

        if (systemConfig?.enable_auto_monitoring === false) {
          console.log('🚀 Health monitor disabled - auto monitoring is disabled');
          setIsHealthMonitorEnabled(false);
          return;
        }

        setIsHealthMonitorEnabled(true);
      } catch (error) {
        console.error('Error checking health monitor status:', error);
        setIsHealthMonitorEnabled(true); // Default to enabled if check fails
      }
    };

    checkHealthMonitorStatus();
  }, [user?.email]);

  useEffect(() => {
    // Only start monitoring if enabled and for admin user
    if (user?.email !== 'yacov@ygl.co.il' || !isHealthMonitorEnabled) {
      console.log('🚀 Health monitor not started - disabled or not admin user');
      return;
    }
    
    // Start monitoring
    systemHealthMonitor.start();
    
    // Subscribe to status updates
    const unsubscribe = systemHealthMonitor.subscribe((newStatus) => {
      setStatus(newStatus);
      
      // Add new alerts to active alerts - only for admin
      if (newStatus.alerts.length > 0) {
        setActiveAlerts(prev => {
          const existingIds = new Set(prev.map(alert => alert.id));
          const newAlerts = newStatus.alerts.filter(alert => !existingIds.has(alert.id));
          return [...prev, ...newAlerts];
        });
      }
    });

    return () => {
      unsubscribe();
      systemHealthMonitor.stop();
    };
  }, [user?.email, isHealthMonitorEnabled]);

  const dismissAlert = (id: string) => {
    setActiveAlerts(prev => prev.filter(alert => alert.id !== id));
  };

  const dismissAllAlerts = () => {
    setActiveAlerts([]);
  };

  return {
    status,
    activeAlerts,
    dismissAlert,
    dismissAllAlerts,
    isHealthy: status.apiKeysStatus === 'healthy' && status.promptSystemStatus === 'healthy',
    isHealthMonitorEnabled
  };
}