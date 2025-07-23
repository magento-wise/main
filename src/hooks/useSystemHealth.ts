import { useEffect, useState } from 'react';
import { systemHealthMonitor, type SystemHealthStatus } from '@/services/SystemHealthMonitor';
import type { SystemAlert } from '@/components/alerts/SystemHealthAlert';
import { useAuth } from './useAuth';

export function useSystemHealth() {
  const { user } = useAuth();
  const [status, setStatus] = useState<SystemHealthStatus>({
    apiKeysStatus: 'healthy',
    promptSystemStatus: 'healthy',
    lastChecked: new Date(),
    alerts: []
  });
  
  const [activeAlerts, setActiveAlerts] = useState<SystemAlert[]>([]);

  useEffect(() => {
    // Only start monitoring for admin user
    if (user?.email !== 'yacov@ygl.co.il') return;
    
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
  }, [user?.email]);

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
    isHealthy: status.apiKeysStatus === 'healthy' && status.promptSystemStatus === 'healthy'
  };
}