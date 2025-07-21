import { supabase } from '@/integrations/supabase/client';
import { APIKeyInfo, RotatingAPIService } from './RotatingAPIService';

type ApiProvider = 'openai' | 'youtube' | 'anthropic' | 'claude' | 'dalle' | 'resend' | 'gemini' | 'deepseek' | 'xai' | 'eleven_labs' | 'huggingface' | 'perplexity';

export interface APIKeyStats {
  totalKeys: number;
  activeKeys: number;
  rateLimitedKeys: number;
  invalidKeys: number;
  disabledKeys: number;
}

export interface ProviderStats {
  provider: ApiProvider;
  stats: APIKeyStats;
  totalDailyUsage: number;
  totalMonthlyUsage: number;
  lastUsed?: string;
}

export interface AddKeyRequest {
  provider: ApiProvider;
  apiKey: string;
  dailyLimit?: number;
  monthlyLimit?: number;
  metadata?: Record<string, any>;
}

export interface UpdateKeyRequest {
  status?: 'active' | 'rate_limited' | 'invalid' | 'disabled';
  dailyLimit?: number;
  monthlyLimit?: number;
  metadata?: Record<string, any>;
}

export class APIKeyManagementService {
  /**
   * Add a new API key
   */
  static async addKey(request: AddKeyRequest): Promise<{ success: boolean; keyId?: string; error?: string }> {
    try {
      // Check if key already exists
      const { data: existingKeys } = await supabase
        .from('external_api_keys')
        .select('id')
        .eq('provider', request.provider)
        .eq('api_key', request.apiKey);

      if (existingKeys && existingKeys.length > 0) {
        return { success: false, error: 'API key already exists for this provider' };
      }

      const { data, error } = await supabase
        .from('external_api_keys')
        .insert({
          provider: request.provider,
          api_key: request.apiKey,
          daily_limit: request.dailyLimit || 10000,
          monthly_limit: request.monthlyLimit || 1000000,
          metadata: request.metadata || {},
          status: 'active'
        })
        .select()
        .single();

      if (error) throw error;

      // Clear cache to force refresh
      RotatingAPIService.clearCache();

      return { success: true, keyId: data.id };
    } catch (error: any) {
      console.error('Error adding API key:', error);
      return { success: false, error: error?.message || 'Failed to add API key' };
    }
  }

  /**
   * Update an existing API key
   */
  static async updateKey(keyId: string, request: UpdateKeyRequest): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('external_api_keys')
        .update(request)
        .eq('id', keyId);

      if (error) throw error;

      // Clear cache to force refresh
      RotatingAPIService.clearCache();

      return { success: true };
    } catch (error: any) {
      console.error('Error updating API key:', error);
      return { success: false, error: error?.message || 'Failed to update API key' };
    }
  }

  /**
   * Delete an API key
   */
  static async deleteKey(keyId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('external_api_keys')
        .delete()
        .eq('id', keyId);

      if (error) throw error;

      // Clear cache to force refresh
      RotatingAPIService.clearCache();

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      return { success: false, error: error?.message || 'Failed to delete API key' };
    }
  }

  /**
   * Get all keys for a specific provider
   */
  static async getProviderKeys(provider: ApiProvider): Promise<APIKeyInfo[]> {
    return RotatingAPIService.getProviderKeys(provider);
  }

  /**
   * Get all keys across all providers
   */
  static async getAllKeys(): Promise<APIKeyInfo[]> {
    try {
      const { data, error } = await supabase
        .from('external_api_keys')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching all API keys:', error);
      return [];
    }
  }

  /**
   * Get statistics for a specific provider
   */
  static async getProviderStats(provider: ApiProvider): Promise<ProviderStats> {
    try {
      const keys = await this.getProviderKeys(provider);
      
      const stats: APIKeyStats = {
        totalKeys: keys.length,
        activeKeys: keys.filter(k => k.status === 'active').length,
        rateLimitedKeys: keys.filter(k => k.status === 'rate_limited').length,
        invalidKeys: keys.filter(k => k.status === 'invalid').length,
        disabledKeys: keys.filter(k => k.status === 'disabled').length,
      };

      const totalDailyUsage = keys.reduce((sum, key) => sum + (key.daily_usage || 0), 0);
      const totalMonthlyUsage = keys.reduce((sum, key) => sum + (key.monthly_usage || 0), 0);
      
      // Find the most recently used key
      const lastUsedKey = keys
        .filter(k => k.last_used_at)
        .sort((a, b) => new Date(b.last_used_at!).getTime() - new Date(a.last_used_at!).getTime())[0];

      return {
        provider,
        stats,
        totalDailyUsage,
        totalMonthlyUsage,
        lastUsed: lastUsedKey?.last_used_at || undefined
      };
    } catch (error) {
      console.error(`Error getting stats for ${provider}:`, error);
      return {
        provider,
        stats: { totalKeys: 0, activeKeys: 0, rateLimitedKeys: 0, invalidKeys: 0, disabledKeys: 0 },
        totalDailyUsage: 0,
        totalMonthlyUsage: 0
      };
    }
  }

  /**
   * Get overall statistics across all providers
   */
  static async getOverallStats(): Promise<{
    totalKeys: number;
    totalProviders: number;
    healthyProviders: number;
    providerStats: ProviderStats[];
  }> {
    const providers: ApiProvider[] = ['openai', 'youtube', 'anthropic', 'claude', 'dalle', 'resend', 'gemini', 'deepseek', 'xai', 'eleven_labs', 'huggingface', 'perplexity'];
    
    const providerStats = await Promise.all(
      providers.map(provider => this.getProviderStats(provider))
    );

    // Filter out providers with no keys
    const providersWithKeys = providerStats.filter(stats => stats.stats.totalKeys > 0);

    return {
      totalKeys: providersWithKeys.reduce((sum, stats) => sum + stats.stats.totalKeys, 0),
      totalProviders: providersWithKeys.length,
      healthyProviders: providersWithKeys.filter(stats => stats.stats.activeKeys > 0).length,
      providerStats: providersWithKeys
    };
  }

  /**
   * Test connectivity for a specific key
   */
  static async testKey(keyId: string): Promise<{ success: boolean; message: string; responseTime?: number }> {
    try {
      const { data: key, error } = await supabase
        .from('external_api_keys')
        .select('*')
        .eq('id', keyId)
        .single();

      if (error || !key) {
        return { success: false, message: 'API key not found' };
      }

      const startTime = Date.now();
      
      // Simple connectivity test based on provider
      let testResult: { valid: boolean; message: string };
      
      switch (key.provider) {
        case 'openai':
          const { OpenAIService } = await import('./providers/OpenAIService');
          testResult = await OpenAIService.testConnection();
          break;
          
        case 'youtube':
          const { YouTubeService } = await import('./providers/YouTubeService');
          testResult = await YouTubeService.testConnection();
          break;
          
        default:
          // Generic test - just make sure the key format is reasonable
          testResult = {
            valid: key.api_key && key.api_key.length > 10,
            message: key.api_key && key.api_key.length > 10 ? 'Key format appears valid' : 'Invalid key format'
          };
      }

      const responseTime = Date.now() - startTime;

      // Update key status based on test result
      if (testResult.valid && key.status === 'invalid') {
        await this.updateKey(keyId, { status: 'active' });
      } else if (!testResult.valid && key.status === 'active') {
        await this.updateKey(keyId, { status: 'invalid' });
      }

      return {
        success: testResult.valid,
        message: testResult.message,
        responseTime
      };
    } catch (error: any) {
      console.error('Error testing API key:', error);
      return { success: false, message: error?.message || 'Test failed' };
    }
  }

  /**
   * Reset daily usage counters (typically called by cron)
   */
  static async resetDailyUsage(): Promise<{ success: boolean; keysReset: number; error?: string }> {
    try {
      const { data, error } = await supabase.rpc('reset_daily_api_usage');

      if (error) throw error;

      // Clear cache to force refresh
      RotatingAPIService.clearCache();

      return { success: true, keysReset: data || 0 };
    } catch (error: any) {
      console.error('Error resetting daily usage:', error);
      return { success: false, keysReset: 0, error: error?.message || 'Failed to reset daily usage' };
    }
  }

  /**
   * Reset monthly usage counters (typically called by cron)
   */
  static async resetMonthlyUsage(): Promise<{ success: boolean; keysReset: number; error?: string }> {
    try {
      const { data, error } = await supabase.rpc('reset_monthly_api_usage');

      if (error) throw error;

      // Clear cache to force refresh
      RotatingAPIService.clearCache();

      return { success: true, keysReset: data || 0 };
    } catch (error: any) {
      console.error('Error resetting monthly usage:', error);
      return { success: false, keysReset: 0, error: error?.message || 'Failed to reset monthly usage' };
    }
  }
}