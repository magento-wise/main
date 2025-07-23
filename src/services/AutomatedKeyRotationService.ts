import { supabase } from '@/integrations/supabase/client';

interface ApiKeyStatus {
  id: string;
  api_key: string;
  status: 'active' | 'disabled' | 'error' | 'quota_exceeded';
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_used_at: string | null;
  priority: number;
}

interface RotationResult {
  success: boolean;
  keyId?: string;
  error?: string;
  rotated: boolean;
  nextKeyAvailable: boolean;
}

export class AutomatedKeyRotationService {
  private static rotationInProgress = false;
  private static lastRotationTime = 0;
  private static ROTATION_COOLDOWN = 5000; // 5 seconds between rotations

  /**
   * Automatically handles API key rotation when current key fails
   */
  static async handleKeyFailure(failedKeyId: string, errorMessage: string): Promise<RotationResult> {
    console.log(`🔄 AutomatedKeyRotationService: Handling failure for key ${failedKeyId}`);

    // Prevent concurrent rotations
    if (this.rotationInProgress) {
      console.log('⏳ Rotation already in progress, skipping...');
      return { success: false, error: 'Rotation in progress', rotated: false, nextKeyAvailable: false };
    }

    // Respect cooldown period
    const now = Date.now();
    if (now - this.lastRotationTime < this.ROTATION_COOLDOWN) {
      console.log(`⏳ Rotation cooldown active, waiting ${this.ROTATION_COOLDOWN - (now - this.lastRotationTime)}ms`);
      return { success: false, error: 'Rotation cooldown active', rotated: false, nextKeyAvailable: false };
    }

    this.rotationInProgress = true;
    this.lastRotationTime = now;

    try {
      // Step 1: Mark the failed key as disabled
      await this.markKeyAsDisabled(failedKeyId, errorMessage);

      // Step 2: Find and activate the next available key
      const nextKey = await this.findNextAvailableKey();
      
      if (!nextKey) {
        console.log('❌ No available keys for rotation');
        
        // Try to reset quotas and find keys
        const resetResult = await this.attemptQuotaReset();
        if (resetResult.success) {
          const newKey = await this.findNextAvailableKey();
          if (newKey) {
            await this.activateKey(newKey.id);
            return { 
              success: true, 
              keyId: newKey.id, 
              rotated: true, 
              nextKeyAvailable: true 
            };
          }
        }
        
        return { 
          success: false, 
          error: 'No available keys after rotation attempt', 
          rotated: true, 
          nextKeyAvailable: false 
        };
      }

      // Step 3: Activate the next key
      await this.activateKey(nextKey.id);
      
      console.log(`✅ Successfully rotated to key: ${nextKey.id}`);
      
      return { 
        success: true, 
        keyId: nextKey.id, 
        rotated: true, 
        nextKeyAvailable: true 
      };

    } catch (error: any) {
      console.error('❌ Error during key rotation:', error);
      return { 
        success: false, 
        error: error.message, 
        rotated: false, 
        nextKeyAvailable: false 
      };
    } finally {
      this.rotationInProgress = false;
    }
  }

  /**
   * Automatically handles quota exhaustion
   */
  static async handleQuotaExhaustion(keyId: string): Promise<RotationResult> {
    console.log(`📊 AutomatedKeyRotationService: Handling quota exhaustion for key ${keyId}`);
    
    // Mark key as quota exceeded
    await this.markKeyAsQuotaExceeded(keyId);
    
    // Attempt rotation
    return this.handleKeyFailure(keyId, 'Quota exhausted');
  }

  /**
   * Proactively monitors and rotates keys that are approaching limits
   */
  static async proactiveRotation(): Promise<RotationResult[]> {
    console.log('🔍 AutomatedKeyRotationService: Running proactive rotation check');
    
    const results: RotationResult[] = [];
    
    try {
      const keys = await this.getAllYouTubeKeys();
      const activeKeys = keys.filter(k => k.status === 'active');
      
      for (const key of activeKeys) {
        const usagePercentage = (key.daily_quota_used / key.daily_quota_limit) * 100;
        
        // Rotate if usage is above 90% or if there are multiple errors
        if (usagePercentage > 90 || key.error_count > 3) {
          console.log(`🔄 Proactively rotating key ${key.id} (usage: ${usagePercentage.toFixed(1)}%, errors: ${key.error_count})`);
          
          const result = await this.handleKeyFailure(key.id, `Proactive rotation: ${usagePercentage.toFixed(1)}% usage`);
          results.push(result);
        }
      }
      
    } catch (error: any) {
      console.error('❌ Error during proactive rotation:', error);
      results.push({ 
        success: false, 
        error: error.message, 
        rotated: false, 
        nextKeyAvailable: false 
      });
    }
    
    return results;
  }

  /**
   * Automatically resets quotas for all keys (daily reset)
   */
  static async automatedQuotaReset(): Promise<{ success: boolean; message: string; keysReset: number }> {
    console.log('🔄 AutomatedKeyRotationService: Running automated quota reset');
    
    try {
      const { data, error } = await supabase.functions.invoke('reset-youtube-quotas');
      
      if (error) throw error;
      
      // Reactivate disabled keys that were disabled due to quota
      const { data: keys, error: fetchError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'disabled');
      
      if (fetchError) throw fetchError;
      
      let reactivatedCount = 0;
      
      for (const key of keys || []) {
        // Reactivate keys that don't have high error counts
        if (key.error_count < 5) {
          await supabase
            .from('platform_api_keys')
            .update({ 
              status: 'active',
              error_count: 0,
              daily_quota_used: 0,
              updated_at: new Date().toISOString()
            })
            .eq('id', key.id);
          
          reactivatedCount++;
        }
      }
      
      console.log(`✅ Quota reset complete. Reactivated ${reactivatedCount} keys`);
      
      return { 
        success: true, 
        message: data?.message || 'Quota reset successful', 
        keysReset: reactivatedCount 
      };
      
    } catch (error: any) {
      console.error('❌ Error during automated quota reset:', error);
      return { 
        success: false, 
        message: error.message, 
        keysReset: 0 
      };
    }
  }

  // Private helper methods
  private static async markKeyAsDisabled(keyId: string, reason: string): Promise<void> {
    // First get current error count
    const { data: currentKey } = await supabase
      .from('platform_api_keys')
      .select('error_count')
      .eq('id', keyId)
      .eq('provider', 'youtube')
      .single();

    await supabase
      .from('platform_api_keys')
      .update({ 
        status: 'disabled',
        error_count: (currentKey?.error_count || 0) + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', keyId)
      .eq('provider', 'youtube');
  }

  private static async markKeyAsQuotaExceeded(keyId: string): Promise<void> {
    await supabase
      .from('platform_api_keys')
      .update({ 
        status: 'quota_exceeded',
        updated_at: new Date().toISOString()
      })
      .eq('id', keyId)
      .eq('provider', 'youtube');
  }

  private static async findNextAvailableKey(): Promise<ApiKeyStatus | null> {
    const { data, error } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .in('status', ['disabled', 'active'])
      .lt('error_count', 5)
      .order('daily_quota_used', { ascending: true })
      .order('priority', { ascending: true })
      .order('last_used_at', { ascending: true, nullsFirst: true })
      .limit(1);

    if (error) throw error;
    
    // Filter out keys that have reached quota limits
    const availableKeys = (data || []).filter(key => 
      key.daily_quota_used < key.daily_quota_limit
    );
    
    return availableKeys[0] ? {
      id: availableKeys[0].id,
      api_key: availableKeys[0].api_key,
      status: availableKeys[0].status as 'active' | 'disabled' | 'error' | 'quota_exceeded',
      daily_quota_used: availableKeys[0].daily_quota_used,
      daily_quota_limit: availableKeys[0].daily_quota_limit,
      error_count: availableKeys[0].error_count,
      last_used_at: availableKeys[0].last_used_at,
      priority: availableKeys[0].priority
    } : null;
  }

  private static async activateKey(keyId: string): Promise<void> {
    await supabase
      .from('platform_api_keys')
      .update({ 
        status: 'active',
        updated_at: new Date().toISOString()
      })
      .eq('id', keyId)
      .eq('provider', 'youtube');
  }

  private static async getAllYouTubeKeys(): Promise<ApiKeyStatus[]> {
    const { data, error } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    return (data || []).map(key => ({
      id: key.id,
      api_key: key.api_key,
      status: key.status as 'active' | 'disabled' | 'error' | 'quota_exceeded',
      daily_quota_used: key.daily_quota_used,
      daily_quota_limit: key.daily_quota_limit,
      error_count: key.error_count,
      last_used_at: key.last_used_at,
      priority: key.priority
    }));
  }

  private static async attemptQuotaReset(): Promise<{ success: boolean; message: string }> {
    try {
      const { data, error } = await supabase.functions.invoke('reset-youtube-quotas');
      
      if (error) throw error;
      
      return { success: true, message: data?.message || 'Quota reset successful' };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  }

  /**
   * Get current rotation status and statistics
   */
  static async getRotationStatus(): Promise<{
    activeKeys: number;
    disabledKeys: number;
    quotaExceededKeys: number;
    errorKeys: number;
    totalQuotaUsed: number;
    totalQuotaLimit: number;
    rotationInProgress: boolean;
    lastRotationTime: number;
  }> {
    const keys = await this.getAllYouTubeKeys();
    
    const activeKeys = keys.filter(k => k.status === 'active').length;
    const disabledKeys = keys.filter(k => k.status === 'disabled').length;
    const quotaExceededKeys = keys.filter(k => k.status === 'quota_exceeded').length;
    const errorKeys = keys.filter(k => k.status === 'error').length;
    
    const totalQuotaUsed = keys.reduce((sum, k) => sum + (k.daily_quota_used || 0), 0);
    const totalQuotaLimit = keys.reduce((sum, k) => sum + (k.daily_quota_limit || 0), 0);
    
    return {
      activeKeys,
      disabledKeys,
      quotaExceededKeys,
      errorKeys,
      totalQuotaUsed,
      totalQuotaLimit,
      rotationInProgress: this.rotationInProgress,
      lastRotationTime: this.lastRotationTime
    };
  }
}

// Auto-start proactive monitoring (runs every 5 minutes)
if (typeof window !== 'undefined') {
  setInterval(async () => {
    try {
      await AutomatedKeyRotationService.proactiveRotation();
    } catch (error) {
      console.error('Proactive rotation check failed:', error);
    }
  }, 5 * 60 * 1000); // 5 minutes

  // Auto-reset quotas daily at midnight UTC
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);
  const msUntilMidnight = tomorrow.getTime() - now.getTime();
  
  setTimeout(() => {
    AutomatedKeyRotationService.automatedQuotaReset();
    // Then repeat every 24 hours
    setInterval(() => {
      AutomatedKeyRotationService.automatedQuotaReset();
    }, 24 * 60 * 60 * 1000);
  }, msUntilMidnight);
}