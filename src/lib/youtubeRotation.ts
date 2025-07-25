// Enhanced YouTube API Rotation System - AuthorityRank Compatible
// Adapted for platform_api_keys table schema

import { supabase } from '@/integrations/supabase/client';

interface YouTubeAPIKey {
  id: string;
  api_key: string;
  status: string; // 'active' | 'failed' | 'rate_limited' - allowing any string to match database
  provider: string;
  last_error_at?: string;
  error_count: number;
  last_used_at?: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  created_at: string;
  updated_at: string;
}

interface RotationState {
  currentKeyIndex: number;
  failedKeys: Set<string>;
  lastRotationTime: number;
  rotationAttempts: number;
}

export class EnhancedYouTubeRotation {
  private rotationState: RotationState = {
    currentKeyIndex: 0,
    failedKeys: new Set(),
    lastRotationTime: 0,
    rotationAttempts: 0
  };

  private maxRotationAttempts = 5;
  private quotaResetHour = 0; // Pacific Time midnight

  /**
   * Get all active YouTube API keys with robust error handling
   */
  async getActiveKeys(): Promise<YouTubeAPIKey[]> {
    try {
      console.log('🔍 Fetching YouTube API keys from platform_api_keys...');
      
      const { data: keys, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active')
        .order('created_at', { ascending: true });

      if (error) {
        console.error('❌ Database error fetching YouTube keys:', error);
        throw new Error(`Database error: ${error.message}`);
      }

      if (!keys || keys.length === 0) {
        console.error('❌ No active YouTube API keys found in database');
        throw new Error('No YouTube API keys configured. Please add keys in Settings > AI Tools.');
      }

      console.log(`✅ Found ${keys.length} active YouTube API keys`);
      
      // Filter out keys that should be reset (quota reset logic)
      const viableKeys = this.filterViableKeys(keys);
      
      if (viableKeys.length === 0) {
        console.error('❌ All YouTube API keys are exhausted or failed');
        throw new Error('All YouTube API keys are exhausted. Please check quotas or add more keys.');
      }

      console.log(`✅ ${viableKeys.length} viable keys available for rotation`);
      return viableKeys;

    } catch (error: any) {
      console.error('💥 Critical error in getActiveKeys:', error);
      throw error;
    }
  }

  /**
   * Filter keys that are viable for use (not failed, not quota exhausted)
   */
  private filterViableKeys(keys: YouTubeAPIKey[]): YouTubeAPIKey[] {
    const now = new Date();
    const pacificTime = new Date(now.toLocaleString("en-US", {timeZone: "America/Los_Angeles"}));
    const todayStart = new Date(pacificTime);
    todayStart.setHours(0, 0, 0, 0);

    return keys.filter(key => {
      // Reset failed keys if it's a new day (quota reset)
      const lastError = key.last_error_at ? new Date(key.last_error_at) : new Date(0);
      const isNewDay = lastError < todayStart;
      
      if (isNewDay && key.error_count > 0) {
        console.log(`🔄 Resetting key ${key.id} for new day`);
        this.resetKeyStatus(key.id);
        return true;
      }

      // Exclude keys with too many consecutive failures (unless it's a new day)
      if (key.error_count >= 3 && !isNewDay) {
        console.log(`⏭️ Skipping key ${key.id} - too many failures (${key.error_count})`);
        return false;
      }

      // Exclude keys that hit quota limit (unless it's a new day)
      if (key.daily_quota_used >= key.daily_quota_limit && !isNewDay) {
        console.log(`⏭️ Skipping key ${key.id} - quota exhausted (${key.daily_quota_used}/${key.daily_quota_limit})`);
        return false;
      }

      // Include keys with recent errors only if they're not permanently failed
      if (key.last_error_at && key.error_count >= 2) {
        const errorAge = now.getTime() - lastError.getTime();
        const oneHour = 60 * 60 * 1000;
        
        if (errorAge < oneHour) {
          console.log(`⏭️ Skipping key ${key.id} - recent error (${Math.round(errorAge / 1000 / 60)} min ago)`);
          return false;
        }
      }

      return true;
    });
  }

  /**
   * Reset key status for quota reset or recovery
   */
  private async resetKeyStatus(keyId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('platform_api_keys')
        .update({
          error_count: 0,
          daily_quota_used: 0,
          last_error_at: null,
          status: 'active',
          rotation_status: 'in_use', // Reset rotation status to in_use
          updated_at: new Date().toISOString()
        })
        .eq('id', keyId);

      if (error) {
        console.error(`Failed to reset key ${keyId}:`, error);
      } else {
        console.log(`✅ Reset key ${keyId} status`);
      }
    } catch (error) {
      console.error(`Error resetting key ${keyId}:`, error);
    }
  }

  /**
   * Get the next available API key using smart rotation
   */
  async getNextAPIKey(): Promise<string> {
    try {
      const keys = await this.getActiveKeys();
      
      // Reset rotation if we've tried all keys
      if (this.rotationState.rotationAttempts >= this.maxRotationAttempts) {
        console.log('🔄 Resetting rotation state - max attempts reached');
        this.rotationState.rotationAttempts = 0;
        this.rotationState.failedKeys.clear();
      }

      // Find next viable key
      let attempts = 0;
      const maxAttempts = keys.length * 2; // Allow multiple rounds

      while (attempts < maxAttempts) {
        const keyIndex = this.rotationState.currentKeyIndex % keys.length;
        const selectedKey = keys[keyIndex];

        // Move to next key for next request
        this.rotationState.currentKeyIndex = (this.rotationState.currentKeyIndex + 1) % keys.length;
        attempts++;

        // Skip if this key recently failed
        if (this.rotationState.failedKeys.has(selectedKey.id)) {
          console.log(`⏭️ Skipping recently failed key: ${selectedKey.id}`);
          continue;
        }

        console.log(`✅ Selected YouTube API key: ${selectedKey.id} (attempt ${attempts})`);
        
        // Update last_used_at timestamp
        await this.updateLastUsed(selectedKey.id);
        
        return selectedKey.api_key;
      }

      // If we get here, all keys have been tried recently
      console.error('❌ All YouTube API keys have been exhausted in current rotation');
      throw new Error('YouTube API Rotation Failed: All keys exhausted. Please check API quotas and key health.');

    } catch (error: any) {
      console.error('💥 Failed to get next API key:', error);
      this.rotationState.rotationAttempts++;
      throw error;
    }
  }

  /**
   * Update last used timestamp for a key
   */
   private async updateLastUsed(keyId: string): Promise<void> {
     try {
       const { error } = await supabase
         .from('platform_api_keys')
         .update({
           last_used_at: new Date().toISOString(),
           rotation_status: 'in_use', // Mark as in_use when actively used
           updated_at: new Date().toISOString()
         })
         .eq('id', keyId);

      if (error) {
        console.error(`Failed to update last_used_at for key ${keyId}:`, error);
      }
    } catch (error) {
      console.error(`Error updating last_used_at for key ${keyId}:`, error);
    }
  }

  /**
   * Handle API key failure and update rotation state
   */
  async handleKeyFailure(apiKey: string, error: any): Promise<void> {
    try {
      console.log(`❌ Handling API key failure for key ending in: ...${apiKey.slice(-8)}`);
      
      // Find the key ID
      const { data: keys } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('api_key', apiKey);

      const failedKey = keys?.[0];
      
      if (!failedKey) {
        console.error('Failed to find key in database for failure handling');
        return;
      }

      // Add to failed keys set for current rotation
      this.rotationState.failedKeys.add(failedKey.id);

      // Determine error type and severity
      const errorType = this.categorizeError(error);
      const shouldDisableKey = this.shouldDisableKey(errorType);

      // Update database record
      const updateData: any = {
        last_error_at: new Date().toISOString(),
        error_count: (failedKey.error_count || 0) + 1,
        updated_at: new Date().toISOString()
      };

      // Handle quota exceeded
      if (errorType === 'QUOTA_EXCEEDED') {
        updateData.daily_quota_used = failedKey.daily_quota_limit;
        updateData.status = 'rate_limited';
        console.log(`📊 Key ${failedKey.id} quota exhausted`);
      }

      // Disable key if too many failures
      if (shouldDisableKey || updateData.error_count >= 5) {
        updateData.status = 'failed';
        console.log(`🚫 Marking key ${failedKey.id} as failed due to repeated failures`);
      }

      const { error: updateError } = await supabase
        .from('platform_api_keys')
        .update(updateData)
        .eq('id', failedKey.id);

      if (updateError) {
        console.error('Failed to update key failure status:', updateError);
      } else {
        console.log(`✅ Updated failure status for key ${failedKey.id}`);
      }

    } catch (error: any) {
      console.error('Error handling key failure:', error);
    }
  }

  /**
   * Categorize error types for proper handling
   */
  private categorizeError(error: any): string {
    const errorMessage = error.message?.toLowerCase() || '';
    const errorCode = error.status || error.code;

    if (errorCode === 403 || errorMessage.includes('quota') || errorMessage.includes('exceeded')) {
      return 'QUOTA_EXCEEDED';
    } else if (errorCode === 400 || errorMessage.includes('invalid') || errorMessage.includes('not valid')) {
      return 'INVALID_REQUEST';
    } else if (errorCode === 429 || errorMessage.includes('rate limit')) {
      return 'RATE_LIMITED';
    } else if (errorMessage.includes('network') || errorMessage.includes('timeout')) {
      return 'NETWORK_ERROR';
    } else if (errorMessage.includes('referrer') || errorMessage.includes('blocked')) {
      return 'REFERRER_BLOCKED';
    } else {
      return 'UNKNOWN_ERROR';
    }
  }

  /**
   * Determine if key should be disabled based on error type
   */
  private shouldDisableKey(errorType: string): boolean {
    return ['INVALID_REQUEST', 'REFERRER_BLOCKED'].includes(errorType);
  }

  /**
   * Health check for all keys (run periodically)
   */
  async performHealthCheck(): Promise<void> {
    console.log('🏥 Running YouTube API health check...');
    
    try {
      const { data: keys } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube');

      if (!keys) return;
      
      for (const key of keys) {
        try {
          // Simple test request
          const response = await fetch(
            `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=UCBJycsmduvYEL83R_U4JriQ&key=${key.api_key}`
          );

          if (response.ok) {
            // Reset error count on success
            await supabase
              .from('platform_api_keys')
              .update({
                error_count: 0,
                last_error_at: null,
                status: 'active',
                last_used_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('id', key.id);
            
            console.log(`✅ Health check passed for key ${key.id}`);
          } else {
            const errorData = await response.json().catch(() => null);
            console.log(`⚠️ Health check failed for key ${key.id}: ${response.status}`);
            
            // Handle specific error types
            if (response.status === 403) {
              await supabase
                .from('platform_api_keys')
                .update({
                  status: errorData?.error?.message?.includes('quota') ? 'rate_limited' : 'failed',
                  error_count: (key.error_count || 0) + 1,
                  last_error_at: new Date().toISOString(),
                  updated_at: new Date().toISOString()
                })
                .eq('id', key.id);
            }
          }

        } catch (error: any) {
          console.log(`⚠️ Health check error for key ${key.id}:`, error.message);
        }

        // Small delay between checks
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

    } catch (error: any) {
      console.error('Health check failed:', error);
    }
  }

  /**
   * Get rotation statistics
   */
  async getRotationStats(): Promise<any> {
    try {
      const { data: keys } = await supabase
        .from('platform_api_keys')
        .select('status, daily_quota_used, daily_quota_limit, error_count')
        .eq('provider', 'youtube');

      if (!keys) return null;

      const stats = {
        total: keys.length,
        active: keys.filter(k => k.status === 'active').length,
        failed: keys.filter(k => k.status === 'failed').length,
        rateLimited: keys.filter(k => k.status === 'rate_limited').length,
        totalQuotaUsed: keys.reduce((sum, k) => sum + (k.daily_quota_used || 0), 0),
        totalQuotaLimit: keys.reduce((sum, k) => sum + (k.daily_quota_limit || 0), 0),
        averageErrors: keys.reduce((sum, k) => sum + (k.error_count || 0), 0) / keys.length
      };

      return stats;
    } catch (error) {
      console.error('Error getting rotation stats:', error);
      return null;
    }
  }
}

// Export singleton instance
export const youtubeRotation = new EnhancedYouTubeRotation();