import { ApiKeyService } from './ApiKeyService';
import { getPromptMonitorDashboard } from '@/lib/prompt-system/prompt-monitoring';
import type { SystemAlert, AlertType } from '@/components/alerts/SystemHealthAlert';

export interface SystemHealthStatus {
  apiKeysStatus: 'healthy' | 'warning' | 'critical';
  promptSystemStatus: 'healthy' | 'warning' | 'critical';
  lastChecked: Date;
  alerts: SystemAlert[];
}

class SystemHealthMonitorService {
  private checkInterval: NodeJS.Timeout | null = null;
  private listeners: ((status: SystemHealthStatus) => void)[] = [];
  private lastStatus: SystemHealthStatus = {
    apiKeysStatus: 'healthy',
    promptSystemStatus: 'healthy',
    lastChecked: new Date(),
    alerts: []
  };

  start() {
    if (this.checkInterval) return;
    
    // Initial check
    this.performHealthCheck();
    
    // Set up interval (every 30 seconds)
    this.checkInterval = setInterval(() => {
      this.performHealthCheck();
    }, 30000);
  }

  stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  subscribe(callback: (status: SystemHealthStatus) => void) {
    this.listeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private async performHealthCheck() {
    try {
      const alerts: SystemAlert[] = [];
      
      // Check API key health
      const apiKeyStatus = await this.checkApiKeyHealth();
      if (apiKeyStatus.alerts.length > 0) {
        alerts.push(...apiKeyStatus.alerts);
      }
      
      // Check prompt system health
      const promptStatus = await this.checkPromptSystemHealth();
      if (promptStatus.alerts.length > 0) {
        alerts.push(...promptStatus.alerts);
      }
      
      const newStatus: SystemHealthStatus = {
        apiKeysStatus: apiKeyStatus.status,
        promptSystemStatus: promptStatus.status,
        lastChecked: new Date(),
        alerts
      };
      
      // Only notify if there are new alerts or status changes
      if (this.hasStatusChanged(newStatus)) {
        this.lastStatus = newStatus;
        this.notifyListeners(newStatus);
      }
      
    } catch (error) {
      console.error('SystemHealthMonitor: Health check failed:', error);
      
      const errorAlert: SystemAlert = {
        id: `system-error-${Date.now()}`,
        type: 'high',
        title: 'System Monitor Error',
        message: 'Failed to perform health check. Please check system logs.',
        timestamp: new Date(),
        autoDissmiss: true,
        dismissTime: 30
      };
      
      this.notifyListeners({
        apiKeysStatus: 'warning',
        promptSystemStatus: 'warning',
        lastChecked: new Date(),
        alerts: [errorAlert]
      });
    }
  }

  private async checkApiKeyHealth(): Promise<{ status: 'healthy' | 'warning' | 'critical', alerts: SystemAlert[] }> {
    try {
      const stats = await ApiKeyService.getUsageStats();
      const alerts: SystemAlert[] = [];
      let status: 'healthy' | 'warning' | 'critical' = 'healthy';
      
      for (const providerStats of stats) {
        const usagePercent = (providerStats.total_usage / providerStats.total_limit) * 100;
        
        // Critical: No active keys or usage > 90%
        if (providerStats.active_keys === 0) {
          alerts.push({
            id: `api-critical-${providerStats.provider}-${Date.now()}`,
            type: 'critical',
            title: 'API Keys Exhausted',
            message: `All ${providerStats.provider} API keys are inactive. Service may be disrupted.`,
            timestamp: new Date()
          });
          status = 'critical';
        } else if (usagePercent > 90) {
          alerts.push({
            id: `api-critical-usage-${providerStats.provider}-${Date.now()}`,
            type: 'critical',
            title: 'API Usage Critical',
            message: `${providerStats.provider} usage at ${Math.round(usagePercent)}%. Keys may be rate limited soon.`,
            timestamp: new Date()
          });
          status = 'critical';
        }
        // Warning: Usage > 75% or high error count
        else if (usagePercent > 75) {
          alerts.push({
            id: `api-warning-usage-${providerStats.provider}-${Date.now()}`,
            type: 'high',
            title: 'High API Usage',
            message: `${providerStats.provider} usage at ${Math.round(usagePercent)}%. Monitor closely.`,
            timestamp: new Date(),
            autoDissmiss: true,
            dismissTime: 30
          });
          if (status === 'healthy') status = 'warning';
        } else if (providerStats.error_keys > 0) {
          alerts.push({
            id: `api-warning-errors-${providerStats.provider}-${Date.now()}`,
            type: 'high',
            title: 'API Key Errors',
            message: `${providerStats.error_keys} ${providerStats.provider} keys have errors. Check key status.`,
            timestamp: new Date(),
            autoDissmiss: true,
            dismissTime: 30
          });
          if (status === 'healthy') status = 'warning';
        }
      }
      
      return { status, alerts };
    } catch (error) {
      return {
        status: 'critical',
        alerts: [{
          id: `api-check-error-${Date.now()}`,
          type: 'critical',
          title: 'API Key Check Failed',
          message: 'Unable to check API key status. System may be unstable.',
          timestamp: new Date()
        }]
      };
    }
  }

  private async checkPromptSystemHealth(): Promise<{ status: 'healthy' | 'warning' | 'critical', alerts: SystemAlert[] }> {
    try {
      const promptData = getPromptMonitorDashboard();
      const alerts: SystemAlert[] = [];
      let status: 'healthy' | 'warning' | 'critical' = 'healthy';
      
      // Critical: Recent violations with high confidence
      if (promptData.recentViolations >= 5) {
        alerts.push({
          id: `prompt-critical-${Date.now()}`,
          type: 'critical',
          title: 'Hardcoded Prompts Detected',
          message: `${promptData.recentViolations} recent hardcoded prompt violations. Hierarchical system bypassed.`,
          timestamp: new Date()
        });
        status = 'critical';
      }
      // Warning: Some violations or high average confidence
      else if (promptData.recentViolations > 0) {
        alerts.push({
          id: `prompt-warning-${Date.now()}`,
          type: 'high',
          title: 'Prompt System Violations',
          message: `${promptData.recentViolations} recent prompt violations detected. Monitor prompt usage.`,
          timestamp: new Date(),
          autoDissmiss: true,
          dismissTime: 30
        });
        if (status === 'healthy') status = 'warning';
      }
      
      return { status, alerts };
    } catch (error) {
      return {
        status: 'warning',
        alerts: [{
          id: `prompt-check-error-${Date.now()}`,
          type: 'high',
          title: 'Prompt System Check Failed',
          message: 'Unable to check prompt system status.',
          timestamp: new Date(),
          autoDissmiss: true,
          dismissTime: 30
        }]
      };
    }
  }

  private hasStatusChanged(newStatus: SystemHealthStatus): boolean {
    // Check if there are new alerts
    if (newStatus.alerts.length > 0) return true;
    
    // Check if status levels changed
    return (
      newStatus.apiKeysStatus !== this.lastStatus.apiKeysStatus ||
      newStatus.promptSystemStatus !== this.lastStatus.promptSystemStatus
    );
  }

  private notifyListeners(status: SystemHealthStatus) {
    this.listeners.forEach(callback => {
      try {
        callback(status);
      } catch (error) {
        console.error('SystemHealthMonitor: Listener error:', error);
      }
    });
  }
}

export const systemHealthMonitor = new SystemHealthMonitorService();