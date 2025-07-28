// Enhanced YouTube API Rotation System - AuthorityRank Compatible
// Adapted for platform_api_keys table schema

import { supabase } from '@/integrations/supabase/client';

interface YouTubeAPIKey {
  id: string;
  api_key: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_used_at?: string;
  last_error_at?: string;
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
   * DISABLED: No new content processing needed
   */
  async getActiveKeys(): Promise<YouTubeAPIKey[]> {
    console.log('🚀 YouTube API key rotation DISABLED - no new content processing needed');
    
    // Return empty array to prevent any API calls
    return [];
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
   * Reset key status for new day
   * DISABLED: No new content processing needed
   */
  private async resetKeyStatus(keyId: string): Promise<void> {
    console.log('🚀 YouTube API key reset DISABLED - no new content processing needed');
    // Do nothing - no new content processing needed
  }

  /**
   * Get the next available API key using smart rotation
   * DISABLED: No new content processing needed
   */
  async getNextAPIKey(): Promise<string> {
    console.log('🚀 YouTube API key rotation DISABLED - no new content processing needed');
    throw new Error('YouTube API key rotation disabled - no new content processing needed');
  }

  /**
   * Update last used timestamp
   * DISABLED: No new content processing needed
   */
  private async updateLastUsed(keyId: string): Promise<void> {
    console.log('🚀 YouTube API key usage tracking DISABLED - no new content processing needed');
    // Do nothing - no new content processing needed
  }

  /**
   * Handle API key failure and update rotation state
   * DISABLED: No new content processing needed
   */
  async handleKeyFailure(apiKey: string, error: any): Promise<void> {
    console.log('🚀 YouTube API key failure handling DISABLED - no new content processing needed');
    // Do nothing - no new content processing needed
  }

  /**
   * Categorize error type
   */
  private categorizeError(error: any): string {
    if (error.message?.includes('quota') || error.message?.includes('exceeded')) {
      return 'QUOTA_EXCEEDED';
    }
    if (error.message?.includes('invalid') || error.message?.includes('unauthorized')) {
      return 'INVALID_KEY';
    }
    return 'UNKNOWN_ERROR';
  }

  /**
   * Determine if key should be disabled
   */
  private shouldDisableKey(errorType: string): boolean {
    return errorType === 'INVALID_KEY';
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