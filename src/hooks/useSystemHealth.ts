import { useEffect, useState } from 'react';
import { systemHealthMonitor, type SystemHealthStatus } from '@/services/SystemHealthMonitor';
import type { SystemAlert } from '@/components/alerts/SystemHealthAlert';

export function useSystemHealth() {
  const [status, setStatus] = useState<SystemHealthStatus>({
    apiKeysStatus: 'healthy',
    promptSystemStatus: 'healthy',
    lastChecked: new Date(),
    alerts: []
  });
  
  const [activeAlerts, setActiveAlerts] = useState<SystemAlert[]>([]);

  useEffect(() => {
    // Start monitoring
    systemHealthMonitor.start();
    
    // Subscribe to status updates
    const unsubscribe = systemHealthMonitor.subscribe((newStatus) => {
      setStatus(newStatus);
      
      // Add new alerts to active alerts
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
  }, []);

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