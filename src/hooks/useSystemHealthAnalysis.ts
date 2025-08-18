import { useState, useEffect } from 'react';
import { systemHealthMonitor, SystemHealthStatus, UsageAnalysis } from '@/services/SystemHealthMonitor';
import { useMemoryManager, useMountedRef } from '@/utils/memoryManagement';

export interface SystemHealthAnalysis {
  status: SystemHealthStatus;
  usageAnalysis: UsageAnalysis | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

export const useSystemHealthAnalysis = (): SystemHealthAnalysis => {
  const [status, setStatus] = useState<SystemHealthStatus>({
    apiKeysStatus: 'healthy',
    promptSystemStatus: 'healthy',
    youtubeUsageStatus: 'healthy',
    lastChecked: new Date(),
    alerts: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const memoryManager = useMemoryManager();
  const isMountedRef = useMountedRef();

  useEffect(() => {
    // Start the system health monitor
    systemHealthMonitor.start();

    // Subscribe to status updates with mount check
    const unsubscribe = systemHealthMonitor.subscribe((newStatus) => {
      if (isMountedRef.current) {
        setStatus(newStatus);
        setIsLoading(false);
        setError(null);
      }
    });

    // Initial loading state
    if (isMountedRef.current) {
      setIsLoading(true);
    }

    // Register cleanup with memory manager
    memoryManager.addSubscription('system-health-monitor', () => {
      console.log('🧹 useSystemHealthAnalysis: Cleaning up system health monitor subscription');
      unsubscribe();
      systemHealthMonitor.stop();
    });

    // Cleanup is handled automatically by useMemoryManager
  }, [memoryManager, isMountedRef]);

  const refresh = () => {
    if (isMountedRef.current) {
      setIsLoading(true);
      setError(null);
      // The monitor will automatically trigger updates
    }
  };

  return {
    status,
    usageAnalysis: status.usageAnalysis || null,
    isLoading,
    error,
    refresh
  };
};

// Hook specifically for usage analysis data
export const useUsageAnalysis = () => {
  const { usageAnalysis, isLoading, error, refresh } = useSystemHealthAnalysis();

  return {
    analysis: usageAnalysis,
    isLoading,
    error,
    refresh,
    // Convenience getters
    totalQuotaUsed: usageAnalysis?.totalQuotaUsed || 0,
    totalCalls: usageAnalysis?.totalCalls || 0,
    successRate: usageAnalysis?.successRate || 100,
    avgResponseTime: usageAnalysis?.avgResponseTime || 0,
    topConsumers: usageAnalysis?.topConsumers || [],
    trendAnalysis: usageAnalysis?.trendAnalysis || {
      hourlyTrend: 'stable' as const,
      dailyProjection: 0,
      weeklyProjection: 0
    },
    anomalies: usageAnalysis?.anomalies || [],
    quotaEfficiency: usageAnalysis?.quotaEfficiency || 0
  };
};

// Hook for system health alerts
export const useSystemHealthAlerts = () => {
  const { status, isLoading, error, refresh } = useSystemHealthAnalysis();

  const criticalAlerts = status.alerts.filter(alert => alert.type === 'critical');
  const warningAlerts = status.alerts.filter(alert => alert.type === 'high');
  const infoAlerts = status.alerts.filter(alert => alert.type === 'medium' || alert.type === 'low');

  const overallStatus = status.apiKeysStatus === 'critical' || 
                       status.promptSystemStatus === 'critical' || 
                       status.youtubeUsageStatus === 'critical' 
                       ? 'critical'
                       : status.apiKeysStatus === 'warning' || 
                         status.promptSystemStatus === 'warning' || 
                         status.youtubeUsageStatus === 'warning'
                       ? 'warning' 
                       : 'healthy';

  return {
    alerts: status.alerts,
    criticalAlerts,
    warningAlerts,
    infoAlerts,
    overallStatus,
    apiKeysStatus: status.apiKeysStatus,
    promptSystemStatus: status.promptSystemStatus,
    youtubeUsageStatus: status.youtubeUsageStatus,
    lastChecked: status.lastChecked,
    isLoading,
    error,
    refresh
  };
};