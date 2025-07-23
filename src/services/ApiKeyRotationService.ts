import { supabase } from '@/integrations/supabase/client';

export interface RotationConfig {
  enabled: boolean;
  rotationIntervalMinutes: number;
  requestsPerRotation: number;
  quotaThresholdPercent: number;
  cooldownPeriodMinutes: number;
  maxErrorsBeforeSkip: number;
  enableAutoRotation: boolean;
  rotationStrategy: 'round_robin' | 'least_used' | 'random';
  [key: string]: any; // Make compatible with Json type
}

export interface ApiKeyStatus {
  id: string;
  provider: string;
  api_key: string;
  status: 'active' | 'disabled' | 'error' | 'quota_exceeded';
  daily_quota_used: number;
  daily_quota_limit: number;
  request_count: number;
  error_count: number;
  last_used_at: string | null;
  last_rotation_at: string | null;
  rotation_position: number;
  priority: number;
}

export interface RotationResult {
  success: boolean;
  rotated: boolean;
  fromKeyId?: string;
  toKeyId?: string;
  reason?: string;
  error?: string;
  nextKeyAvailable: boolean;
  [key: string]: any; // Make compatible with Json type
}

export interface RotationStats {
  activeKeys: number;
  disabledKeys: number;
  quotaExceededKeys: number;
  errorKeys: number;
  totalQuotaUsed: number;
  totalQuotaLimit: number;
  totalRequests: number;
  rotationsToday: number;
  lastRotationTime: string | null;
  currentActiveKey: string | null;
  rotationInProgress: boolean;
  healthScore: number;
}

/**
 * Complete API Key Rotation Automation System
 * Provides proactive, automatic rotation with multiple triggers and strategies
 */
export class ApiKeyRotationService {
  private static instance: ApiKeyRotationService;
  private static rotationInProgress = false;
  private static backgroundInterval: NodeJS.Timeout | null = null;
  private static config: RotationConfig = {
    enabled: true,
    rotationIntervalMinutes: 30,
    requestsPerRotation: 500,
    quotaThresholdPercent: 70,
    cooldownPeriodMinutes: 60,
    maxErrorsBeforeSkip: 10,
    enableAutoRotation: true,
    rotationStrategy: 'round_robin'
  };

  private constructor() {}

  static getInstance(): ApiKeyRotationService {
    if (!this.instance) {
      this.instance = new ApiKeyRotationService();
    }
    return this.instance;
  }

  // =================== MAIN ROTATION LOGIC ===================

  /**
   * Check all rotation triggers and rotate if needed
   */
  static async checkAndRotate(provider: string = 'youtube'): Promise<RotationResult[]> {
    if (this.rotationInProgress) {
      console.log('🔄 Rotation already in progress, skipping...');
      return [];
    }

    console.log('🔍 ApiKeyRotationService: Checking rotation triggers...');
    
    try {
      this.rotationInProgress = true;
      const results: RotationResult[] = [];
      
      // Get current configuration
      await this.loadConfiguration();
      
      if (!this.config.enabled) {
        console.log('⏸️ Rotation is disabled in configuration');
        return [];
      }

      const keys = await this.getHealthyKeys(provider);
      if (keys.length < 2) {
        console.log('⚠️ Need at least 2 keys for rotation');
        return [];
      }

      // Check all rotation triggers
      for (const key of keys.filter(k => k.status === 'active')) {
        const rotationNeeded = await this.shouldRotateKey(key);
        
        if (rotationNeeded.rotate) {
          const result = await this.performRotation(key, rotationNeeded.reason);
          results.push(result);
          
          // Only rotate one key per check to avoid chaos
          break;
        }
      }

      await this.logRotationCheck(results);
      return results;

    } catch (error: any) {
      console.error('❌ Error in checkAndRotate:', error);
      return [{ 
        success: false, 
        rotated: false, 
        error: error.message, 
        nextKeyAvailable: false 
      }];
    } finally {
      this.rotationInProgress = false;
    }
  }

  /**
   * Check if a key should be rotated based on multiple triggers
   */
  private static async shouldRotateKey(key: ApiKeyStatus): Promise<{ rotate: boolean; reason: string }> {
    const now = new Date();

    // 1. Time-based rotation (every 30 minutes)
    if (key.last_rotation_at) {
      const lastRotation = new Date(key.last_rotation_at);
      const minutesSinceRotation = (now.getTime() - lastRotation.getTime()) / (1000 * 60);
      
      if (minutesSinceRotation >= this.config.rotationIntervalMinutes) {
        return { 
          rotate: true, 
          reason: `Time-based rotation: ${minutesSinceRotation.toFixed(1)} minutes since last rotation` 
        };
      }
    }

    // 2. Request-based rotation (every 500 requests)
    if (key.request_count >= this.config.requestsPerRotation) {
      return { 
        rotate: true, 
        reason: `Request-based rotation: ${key.request_count} requests reached` 
      };
    }

    // 3. Quota-based rotation (at 70% usage)
    const quotaUsagePercent = (key.daily_quota_used / key.daily_quota_limit) * 100;
    if (quotaUsagePercent >= this.config.quotaThresholdPercent) {
      return { 
        rotate: true, 
        reason: `Quota-based rotation: ${quotaUsagePercent.toFixed(1)}% usage reached` 
      };
    }

    // 4. Health-based rotation (high error rate)
    if (key.error_count > 3) {
      return { 
        rotate: true, 
        reason: `Health-based rotation: ${key.error_count} errors detected` 
      };
    }

    return { rotate: false, reason: 'No rotation triggers met' };
  }

  /**
   * Perform the actual key rotation
   */
  private static async performRotation(currentKey: ApiKeyStatus, reason: string): Promise<RotationResult> {
    try {
      console.log(`🔄 Performing rotation from key ${currentKey.id.substring(0, 8)}...`);
      
      const nextKey = await this.getNextKeyInRotation(currentKey);
      if (!nextKey) {
        return { 
          success: false, 
          rotated: false, 
          error: 'No suitable next key found', 
          nextKeyAvailable: false 
        };
      }

      // Update rotation timestamps and reset counters
      await this.updateRotationState(currentKey.id, nextKey.id);
      
      // Log the rotation
      await this.logRotation(currentKey.id, nextKey.id, 'automatic', reason);
      
      console.log(`✅ Successfully rotated: ${currentKey.id.substring(0, 8)} → ${nextKey.id.substring(0, 8)}`);
      
      return {
        success: true,
        rotated: true,
        fromKeyId: currentKey.id,
        toKeyId: nextKey.id,
        reason: reason,
        nextKeyAvailable: true
      };

    } catch (error: any) {
      console.error('❌ Error performing rotation:', error);
      return { 
        success: false, 
        rotated: false, 
        error: error.message, 
        nextKeyAvailable: false 
      };
    }
  }

  // =================== KEY SELECTION LOGIC ===================

  /**
   * Get the next key in rotation sequence based on strategy
   */
  private static async getNextKeyInRotation(currentKey: ApiKeyStatus): Promise<ApiKeyStatus | null> {
    const availableKeys = await this.getHealthyKeys(currentKey.provider);
    const eligibleKeys = availableKeys.filter(key => 
      key.id !== currentKey.id && 
      key.status === 'active' &&
      key.error_count < this.config.maxErrorsBeforeSkip &&
      key.daily_quota_used < key.daily_quota_limit * 0.95 // Leave 5% buffer
    );

    if (eligibleKeys.length === 0) {
      console.warn('⚠️ No eligible keys for rotation');
      return null;
    }

    switch (this.config.rotationStrategy) {
      case 'round_robin':
        return this.getRoundRobinNext(currentKey, eligibleKeys);
      
      case 'least_used':
        return this.getLeastUsedKey(eligibleKeys);
      
      case 'random':
        return eligibleKeys[Math.floor(Math.random() * eligibleKeys.length)];
      
      default:
        return eligibleKeys[0];
    }
  }

  private static getRoundRobinNext(currentKey: ApiKeyStatus, eligibleKeys: ApiKeyStatus[]): ApiKeyStatus {
    // Sort by rotation position and find next in sequence
    const sortedKeys = eligibleKeys.sort((a, b) => a.rotation_position - b.rotation_position);
    const currentIndex = sortedKeys.findIndex(k => k.rotation_position > currentKey.rotation_position);
    
    return currentIndex >= 0 ? sortedKeys[currentIndex] : sortedKeys[0];
  }

  private static getLeastUsedKey(eligibleKeys: ApiKeyStatus[]): ApiKeyStatus {
    return eligibleKeys.reduce((least, current) => {
      const leastUsage = (least.daily_quota_used / least.daily_quota_limit) * 100;
      const currentUsage = (current.daily_quota_used / current.daily_quota_limit) * 100;
      return currentUsage < leastUsage ? current : least;
    });
  }

  // =================== DATABASE OPERATIONS ===================

  private static async getHealthyKeys(provider: string): Promise<ApiKeyStatus[]> {
    const { data, error } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', provider)
      .in('status', ['active', 'disabled'])
      .order('rotation_position', { ascending: true });

    if (error) throw error;
    
    return (data || []).map(key => ({
      id: key.id,
      provider: key.provider,
      api_key: key.api_key,
      status: key.status as 'active' | 'disabled' | 'error' | 'quota_exceeded',
      daily_quota_used: key.daily_quota_used || 0,
      daily_quota_limit: key.daily_quota_limit || 10000,
      request_count: key.request_count || 0,
      error_count: key.error_count || 0,
      last_used_at: key.last_used_at,
      last_rotation_at: key.last_rotation_at,
      rotation_position: key.rotation_position || 0,
      priority: key.priority || 5
    }));
  }

  private static async updateRotationState(fromKeyId: string, toKeyId: string): Promise<void> {
    const now = new Date().toISOString();
    
    // Update the key that's being rotated to
    await supabase
      .from('platform_api_keys')
      .update({ 
        last_rotation_at: now,
        status: 'active'
      })
      .eq('id', toKeyId);

    // Reset request count for the key being rotated from
    await supabase
      .from('platform_api_keys')
      .update({ request_count: 0 })
      .eq('id', fromKeyId);
  }

  private static async logRotation(fromKeyId: string, toKeyId: string, type: string, reason: string): Promise<void> {
    await supabase
      .from('api_key_rotation_log')
      .insert({
        rotation_type: type,
        from_key_id: fromKeyId,
        to_key_id: toKeyId,
        reason: reason,
        rotation_completed_at: new Date().toISOString(),
        success: true,
        metadata: { config: this.config, timestamp: new Date().toISOString() }
      });
  }

  // =================== BACKGROUND AUTOMATION ===================

  /**
   * Start background automation with configurable interval
   */
  static startBackgroundRotation(provider: string = 'youtube'): void {
    if (this.backgroundInterval) {
      console.log('🔄 Background rotation already running');
      return;
    }

    console.log(`🚀 Starting background rotation every ${this.config.rotationIntervalMinutes} minutes`);
    
    this.backgroundInterval = setInterval(async () => {
      try {
        console.log('⏰ Background rotation check triggered');
        await this.checkAndRotate(provider);
      } catch (error) {
        console.error('❌ Background rotation error:', error);
      }
    }, this.config.rotationIntervalMinutes * 60 * 1000);

    // Also check immediately
    setTimeout(() => this.checkAndRotate(provider), 5000);
  }

  /**
   * Stop background automation
   */
  static stopBackgroundRotation(): void {
    if (this.backgroundInterval) {
      clearInterval(this.backgroundInterval);
      this.backgroundInterval = null;
      console.log('⏹️ Background rotation stopped');
    }
  }

  // =================== CONFIGURATION & MONITORING ===================

  private static async loadConfiguration(): Promise<void> {
    try {
      // Try to get config from rotation_config table first
      const { data: rotationData, error: rotationError } = await supabase
        .from('rotation_config')
        .select('config_value')
        .eq('config_key', 'api_key_rotation')
        .single();

      if (!rotationError && rotationData?.config_value) {
        // Safely merge configuration
        const configValue = rotationData.config_value as any;
        if (configValue && typeof configValue === 'object') {
          Object.assign(this.config, configValue);
        }
        return;
      }

      console.log('📝 Using default rotation configuration');
    } catch (error) {
      console.warn('⚠️ Could not load rotation config, using defaults:', error);
    }
  }

  static async updateConfiguration(newConfig: Partial<RotationConfig>): Promise<void> {
    // Safely merge configuration
    Object.assign(this.config, newConfig);
    
    try {
      // Try rotation_config table first
      const { error } = await supabase
        .from('rotation_config')
        .upsert({
          config_key: 'api_key_rotation',
          config_value: this.config,
          description: 'API Key Rotation Configuration'
        });

      if (error) {
        console.warn('⚠️ Could not save rotation config to database:', error);
      } else {
        console.log('✅ Rotation configuration updated successfully');
      }
    } catch (error) {
      console.warn('⚠️ Error saving rotation config:', error);
    }

    // Restart background automation with new config
    if (this.backgroundInterval) {
      this.stopBackgroundRotation();
      this.startBackgroundRotation();
    }
  }

  static async getRotationStats(provider: string = 'youtube'): Promise<RotationStats> {
    const keys = await this.getHealthyKeys(provider);
    
    // Get today's rotation count
    const today = new Date().toISOString().split('T')[0];
    const { data: rotations } = await supabase
      .from('api_key_rotation_log')
      .select('*')
      .gte('rotation_completed_at', today)
      .eq('success', true);

    const activeKeys = keys.filter(k => k.status === 'active');
    const currentActiveKey = activeKeys.find(k => k.last_used_at) || activeKeys[0];

    return {
      activeKeys: activeKeys.length,
      disabledKeys: keys.filter(k => k.status === 'disabled').length,
      quotaExceededKeys: keys.filter(k => k.status === 'quota_exceeded').length,
      errorKeys: keys.filter(k => k.status === 'error').length,
      totalQuotaUsed: keys.reduce((sum, k) => sum + k.daily_quota_used, 0),
      totalQuotaLimit: keys.reduce((sum, k) => sum + k.daily_quota_limit, 0),
      totalRequests: keys.reduce((sum, k) => sum + k.request_count, 0),
      rotationsToday: rotations?.length || 0,
      lastRotationTime: rotations?.[0]?.rotation_completed_at || null,
      currentActiveKey: currentActiveKey?.id || null,
      rotationInProgress: this.rotationInProgress,
      healthScore: this.calculateHealthScore(keys)
    };
  }

  private static calculateHealthScore(keys: ApiKeyStatus[]): number {
    if (keys.length === 0) return 0;
    
    const activeKeys = keys.filter(k => k.status === 'active');
    const healthyKeys = activeKeys.filter(k => k.error_count < 3 && k.daily_quota_used < k.daily_quota_limit * 0.8);
    
    return Math.round((healthyKeys.length / keys.length) * 100);
  }

  // =================== UTILITY METHODS ===================

  private static async logRotationCheck(results: RotationResult[]): Promise<void> {
    try {
      await supabase
        .from('system_health_checks')
        .insert({
          check_type: 'api_key_rotation_check',
          status: results.length > 0 ? 'rotated' : 'no_rotation_needed',
          details: {
            rotations_performed: results.length,
            success_count: results.filter(r => r.success).length,
            error_count: results.filter(r => !r.success).length,
            timestamp: new Date().toISOString()
          },
          recommendations: results.some(r => !r.success) ? ['Check API key health'] : []
        });
    } catch (error) {
      console.warn('⚠️ Could not log rotation check:', error);
    }
  }

  /**
   * Force immediate rotation for testing/manual intervention
   */
  static async forceRotation(provider: string = 'youtube'): Promise<RotationResult> {
    const keys = await this.getHealthyKeys(provider);
    const activeKey = keys.find(k => k.status === 'active');
    
    if (!activeKey) {
      return { 
        success: false, 
        rotated: false, 
        error: 'No active key found', 
        nextKeyAvailable: false 
      };
    }

    return this.performRotation(activeKey, 'Manual force rotation');
  }
}

// Auto-start background rotation when service loads (only in browser)
if (typeof window !== 'undefined') {
  // Start after a short delay to ensure service is fully initialized
  setTimeout(() => {
    ApiKeyRotationService.startBackgroundRotation();
  }, 10000); // 10 seconds delay
}