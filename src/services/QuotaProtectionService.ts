import { supabase } from '@/integrations/supabase/client';
import { APICallLogger } from './APICallLogger';
import { QuotaOptimizer } from './QuotaOptimizer';
import { QuotaNotificationService } from './QuotaNotificationService';

export interface QuotaProtectionConfig {
  dailyQuotaLimit: number;
  warningThreshold: number; // Percentage (e.g., 75)
  criticalThreshold: number; // Percentage (e.g., 90)
  emergencyThreshold: number; // Percentage (e.g., 95)
  enableAutomaticProtection: boolean;
  enableBackgroundFetching: boolean;
  rateLimitCallsPerMinute: number;
  priorityCallsOnly: boolean;
}

export interface ProtectionAction {
  id: string;
  timestamp: Date;
  action: 'warning' | 'disable_background' | 'rate_limit' | 'emergency_stop' | 'manual_override';
  reason: string;
  quotaUsed: number;
  quotaLimit: number;
  percentage: number;
  userId?: string;
}

export class QuotaProtectionService {
  private static instance: QuotaProtectionService;
  private apiCallLogger: APICallLogger;
  private quotaOptimizer: QuotaOptimizer;
  private config: QuotaProtectionConfig;
  private protectionActions: ProtectionAction[] = [];
  private isEmergencyMode = false;
  private lastProtectionCheck = new Date();

  constructor() {
    this.apiCallLogger = APICallLogger.getInstance();
    this.quotaOptimizer = QuotaOptimizer.getInstance();
    this.config = {
      dailyQuotaLimit: 10000, // Default - will be loaded from system_config
      warningThreshold: 75,
      criticalThreshold: 90,
      emergencyThreshold: 95,
      enableAutomaticProtection: true,
      enableBackgroundFetching: true,
      rateLimitCallsPerMinute: 60,
      priorityCallsOnly: false
    };
    this.loadConfiguration();
  }

  static getInstance(): QuotaProtectionService {
    if (!QuotaProtectionService.instance) {
      QuotaProtectionService.instance = new QuotaProtectionService();
    }
    return QuotaProtectionService.instance;
  }

  private async loadConfiguration(): Promise<void> {
    try {
      const { data: configs, error } = await supabase
        .from('system_config')
        .select('*')
        .in('key', [
          'max_daily_quota_percent',
          'background_youtube_fetching_enabled',
          'rate_limit_calls_per_minute',
          'quota_warning_threshold',
          'quota_critical_threshold',
          'quota_emergency_threshold'
        ]);

      if (!error && configs) {
        configs.forEach(config => {
          switch (config.key) {
            case 'max_daily_quota_percent':
              this.config.dailyQuotaLimit = parseInt(config.value) * 100; // Convert percentage to actual limit
              break;
            case 'background_youtube_fetching_enabled':
              this.config.enableBackgroundFetching = config.value === 'true';
              break;
            case 'rate_limit_calls_per_minute':
              this.config.rateLimitCallsPerMinute = parseInt(config.value);
              break;
            case 'quota_warning_threshold':
              this.config.warningThreshold = parseInt(config.value);
              break;
            case 'quota_critical_threshold':
              this.config.criticalThreshold = parseInt(config.value);
              break;
            case 'quota_emergency_threshold':
              this.config.emergencyThreshold = parseInt(config.value);
              break;
          }
        });
      }
    } catch (error) {
      console.error('Failed to load quota protection configuration:', error);
    }
  }

  async checkQuotaStatus(): Promise<{
    currentUsage: number;
    percentage: number;
    status: 'healthy' | 'warning' | 'critical' | 'emergency';
    actionsRequired: string[];
    protectionActive: boolean;
  }> {
    try {
      const currentUsage = await this.apiCallLogger.getTotalQuotaUsage('today');
      const percentage = (currentUsage / this.config.dailyQuotaLimit) * 100;
      
      let status: 'healthy' | 'warning' | 'critical' | 'emergency' = 'healthy';
      const actionsRequired: string[] = [];
      let protectionActive = false;

      // Determine status and required actions
      if (percentage >= this.config.emergencyThreshold) {
        status = 'emergency';
        actionsRequired.push('Emergency quota protection activated');
        protectionActive = true;
        
        if (this.config.enableAutomaticProtection) {
          await this.activateEmergencyProtection(currentUsage, percentage);
        }
      } else if (percentage >= this.config.criticalThreshold) {
        status = 'critical';
        actionsRequired.push('Disable background fetching');
        actionsRequired.push('Enable priority calls only');
        protectionActive = true;
        
        if (this.config.enableAutomaticProtection) {
          await this.activateCriticalProtection(currentUsage, percentage);
        }
      } else if (percentage >= this.config.warningThreshold) {
        status = 'warning';
        actionsRequired.push('Monitor usage closely');
        actionsRequired.push('Consider rate limiting');
        
        if (this.config.enableAutomaticProtection) {
          await this.activateWarningProtection(currentUsage, percentage);
        }
      }

      this.lastProtectionCheck = new Date();

      return {
        currentUsage,
        percentage,
        status,
        actionsRequired,
        protectionActive
      };
    } catch (error) {
      console.error('Error checking quota status:', error);
      return {
        currentUsage: 0,
        percentage: 0,
        status: 'healthy',
        actionsRequired: ['Error checking quota status'],
        protectionActive: false
      };
    }
  }

  private async activateWarningProtection(quotaUsed: number, percentage: number): Promise<void> {
    const action: ProtectionAction = {
      id: `warning-${Date.now()}`,
      timestamp: new Date(),
      action: 'warning',
      reason: `Quota usage reached warning threshold (${percentage.toFixed(1)}%)`,
      quotaUsed,
      quotaLimit: this.config.dailyQuotaLimit,
      percentage
    };

    this.protectionActions.push(action);
    await this.logProtectionAction(action);

    // Send notification to users
    const notificationService = QuotaNotificationService.getInstance();
    await notificationService.sendQuotaWarning(quotaUsed, this.config.dailyQuotaLimit, percentage);
  }

  private async activateCriticalProtection(quotaUsed: number, percentage: number): Promise<void> {
    // Disable background fetching
    await this.disableBackgroundFetching();
    
    // Enable priority calls only
    await this.enablePriorityCallsOnly();

    const action: ProtectionAction = {
      id: `critical-${Date.now()}`,
      timestamp: new Date(),
      action: 'disable_background',
      reason: `Critical quota threshold reached (${percentage.toFixed(1)}%) - Background fetching disabled`,
      quotaUsed,
      quotaLimit: this.config.dailyQuotaLimit,
      percentage
    };

    this.protectionActions.push(action);
    await this.logProtectionAction(action);
    
    // Send notification to users
    const notificationService = QuotaNotificationService.getInstance();
    await notificationService.sendQuotaCritical(quotaUsed, this.config.dailyQuotaLimit, percentage);
    await notificationService.sendProtectionActivated('Critical', action.reason);
  }

  private async activateEmergencyProtection(quotaUsed: number, percentage: number): Promise<void> {
    this.isEmergencyMode = true;
    
    // Stop all non-essential API calls
    await this.disableBackgroundFetching();
    await this.enablePriorityCallsOnly();
    
    // Activate circuit breaker
    await this.quotaOptimizer.activateCircuitBreaker();

    const action: ProtectionAction = {
      id: `emergency-${Date.now()}`,
      timestamp: new Date(),
      action: 'emergency_stop',
      reason: `Emergency quota threshold reached (${percentage.toFixed(1)}%) - All non-essential API calls stopped`,
      quotaUsed,
      quotaLimit: this.config.dailyQuotaLimit,
      percentage
    };

    this.protectionActions.push(action);
    await this.logProtectionAction(action);
    
    // Send emergency notifications
    const notificationService = QuotaNotificationService.getInstance();
    await notificationService.sendQuotaEmergency(quotaUsed, this.config.dailyQuotaLimit, percentage);
    await notificationService.sendProtectionActivated('Emergency', action.reason);
  }

  private async disableBackgroundFetching(): Promise<void> {
    try {
      await supabase
        .from('system_config')
        .upsert({
          key: 'background_youtube_fetching_enabled',
          value: 'false',
          description: 'Automatically disabled due to quota protection',
          updated_at: new Date().toISOString()
        });

      this.config.enableBackgroundFetching = false;
      console.log('🛡️ QuotaProtection: Background fetching disabled');
    } catch (error) {
      console.error('Failed to disable background fetching:', error);
    }
  }

  private async enablePriorityCallsOnly(): Promise<void> {
    try {
      await supabase
        .from('system_config')
        .upsert({
          key: 'priority_calls_only',
          value: 'true',
          description: 'Automatically enabled due to quota protection',
          updated_at: new Date().toISOString()
        });

      this.config.priorityCallsOnly = true;
      console.log('🛡️ QuotaProtection: Priority calls only mode enabled');
    } catch (error) {
      console.error('Failed to enable priority calls only:', error);
    }
  }

  private async logProtectionAction(action: ProtectionAction): Promise<void> {
    try {
      await supabase
        .from('quota_protection_logs')
        .insert([{
          action_id: action.id,
          timestamp: action.timestamp.toISOString(),
          action_type: action.action,
          reason: action.reason,
          quota_used: action.quotaUsed,
          quota_limit: action.quotaLimit,
          percentage: action.percentage,
          user_id: action.userId
        }]);
    } catch (error) {
      console.error('Failed to log protection action:', error);
    }
  }

  private async sendExternalAlert(alertData: any): Promise<void> {
    // Placeholder for external alerting integration
    // This could integrate with Slack, email, PagerDuty, etc.
    console.log('📧 External alert would be sent:', alertData);
  }

  async manualOverride(userId: string, reason: string): Promise<void> {
    const action: ProtectionAction = {
      id: `override-${Date.now()}`,
      timestamp: new Date(),
      action: 'manual_override',
      reason: `Manual override by user: ${reason}`,
      quotaUsed: await this.apiCallLogger.getTotalQuotaUsage('today'),
      quotaLimit: this.config.dailyQuotaLimit,
      percentage: 0, // Will be calculated
      userId
    };

    action.percentage = (action.quotaUsed / action.quotaLimit) * 100;

    // Reset emergency mode
    this.isEmergencyMode = false;
    
    // Re-enable background fetching
    await supabase
      .from('system_config')
      .upsert({
        key: 'background_youtube_fetching_enabled',
        value: 'true',
        description: `Re-enabled by manual override: ${reason}`,
        updated_at: new Date().toISOString()
      });

    // Disable priority calls only
    await supabase
      .from('system_config')
      .upsert({
        key: 'priority_calls_only',
        value: 'false',
        description: `Disabled by manual override: ${reason}`,
        updated_at: new Date().toISOString()
      });

    this.protectionActions.push(action);
    await this.logProtectionAction(action);
    
    // Send notification about override
    const notificationService = QuotaNotificationService.getInstance();
    await notificationService.sendProtectionDisabled(`Manual override by user: ${reason}`);
    
    console.log(`🔓 QuotaProtection: Manual override activated by ${userId}: ${reason}`);
  }

  async getProtectionHistory(limit: number = 50): Promise<ProtectionAction[]> {
    try {
      const { data, error } = await supabase
        .from('quota_protection_logs')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Failed to fetch protection history:', error);
        return this.protectionActions.slice(-limit);
      }

      return data?.map(log => ({
        id: log.action_id,
        timestamp: new Date(log.timestamp),
        action: log.action_type,
        reason: log.reason,
        quotaUsed: log.quota_used,
        quotaLimit: log.quota_limit,
        percentage: log.percentage,
        userId: log.user_id
      })) || [];
    } catch (error) {
      console.error('Error fetching protection history:', error);
      return this.protectionActions.slice(-limit);
    }
  }

  isProtectionActive(): boolean {
    return this.isEmergencyMode || this.config.priorityCallsOnly;
  }

  getConfiguration(): QuotaProtectionConfig {
    return { ...this.config };
  }

  async updateConfiguration(newConfig: Partial<QuotaProtectionConfig>): Promise<void> {
    this.config = { ...this.config, ...newConfig };
    
    // Save to database
    const configUpdates = Object.entries(newConfig).map(([key, value]) => {
      let dbKey = '';
      switch (key) {
        case 'dailyQuotaLimit':
          dbKey = 'max_daily_quota_percent';
          value = Math.round((value as number) / 100); // Convert to percentage
          break;
        case 'enableBackgroundFetching':
          dbKey = 'background_youtube_fetching_enabled';
          value = value ? 'true' : 'false';
          break;
        case 'rateLimitCallsPerMinute':
          dbKey = 'rate_limit_calls_per_minute';
          break;
        case 'warningThreshold':
          dbKey = 'quota_warning_threshold';
          break;
        case 'criticalThreshold':
          dbKey = 'quota_critical_threshold';
          break;
        case 'emergencyThreshold':
          dbKey = 'quota_emergency_threshold';
          break;
      }
      
      if (dbKey) {
        return {
          key: dbKey,
          value: value.toString(),
          description: `Updated by QuotaProtectionService`,
          updated_at: new Date().toISOString()
        };
      }
      return null;
    }).filter(Boolean);

    if (configUpdates.length > 0) {
      await supabase
        .from('system_config')
        .upsert(configUpdates);
    }
  }

  // Method to check if a specific API call should be allowed
  async shouldAllowApiCall(functionName: string, priority: 'low' | 'medium' | 'high' = 'medium'): Promise<{
    allowed: boolean;
    reason?: string;
    retryAfter?: number;
  }> {
    const quotaStatus = await this.checkQuotaStatus();
    
    // Always allow high priority calls unless in emergency mode
    if (priority === 'high' && !this.isEmergencyMode) {
      return { allowed: true };
    }
    
    // Block low priority calls if protection is active
    if (priority === 'low' && quotaStatus.protectionActive) {
      return {
        allowed: false,
        reason: 'Low priority calls blocked due to quota protection',
        retryAfter: 3600 // Retry after 1 hour
      };
    }
    
    // Block all calls in emergency mode except critical system functions
    if (this.isEmergencyMode && !this.isCriticalFunction(functionName)) {
      return {
        allowed: false,
        reason: 'Emergency quota protection active - only critical functions allowed',
        retryAfter: 7200 // Retry after 2 hours
      };
    }
    
    return { allowed: true };
  }

  private isCriticalFunction(functionName: string): boolean {
    const criticalFunctions = [
      'getChannelInfo', // For basic channel validation
      'validateApiKey', // For system health checks
      'getVideoBasicInfo' // For minimal video validation
    ];
    
    return criticalFunctions.includes(functionName);
  }
}