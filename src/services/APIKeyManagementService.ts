import { supabase } from '@/integrations/supabase/client';
import { APIKeyInfo, RotatingAPIService } from './RotatingAPIService';
import { ApiKeyService } from './ApiKeyService';

type ApiProvider = 'openai' | 'youtube' | 'anthropic' | 'claude' | 'dalle' | 'resend' | 'gemini' | 'deepseek' | 'xai' | 'eleven_labs' | 'huggingface' | 'perplexity' | 'youtube_premium' | 'youtube_personal' | 'youtube_business';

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
  priority?: number;
  sourceModule?: string;
  notes?: string;
}

export interface UpdateKeyRequest {
  status?: 'active' | 'rate_limited' | 'invalid' | 'disabled';
  dailyLimit?: number;
  monthlyLimit?: number;
  metadata?: Record<string, any>;
  priority?: number;
  notes?: string;
}

export class APIKeyManagementService {
  /**
   * Add a new API key to the unified platform_api_keys table
   */
  static async addKey(request: AddKeyRequest): Promise<{ success: boolean; keyId?: string; error?: string }> {
    try {
      // Check if key already exists in platform_api_keys
      const { data: existingKeys } = await supabase
        .from('platform_api_keys')
        .select('id')
        .eq('provider', request.provider)
        .eq('api_key', request.apiKey);

      if (existingKeys && existingKeys.length > 0) {
        return { success: false, error: 'API key already exists for this provider in platform keys' };
      }

      const { data, error } = await supabase
        .from('platform_api_keys')
        .insert({
          provider: request.provider,
          api_key: request.apiKey,
          daily_quota_limit: request.dailyLimit || 10000,
          priority: request.priority || 5,
          notes: request.notes || `Added via admin interface for ${request.provider}`,
          source_module: request.sourceModule || 'Universal API Key Manager',
          status: 'active'
        })
        .select()
        .single();

      if (error) throw error;

      console.log(`✅ Added new ${request.provider} API key to platform_api_keys table`);

      return { success: true, keyId: data.id };
    } catch (error: any) {
      console.error('Error adding API key to platform_api_keys:', error);
      return { success: false, error: error?.message || 'Failed to add API key' };
    }
  }

  /**
   * Update an existing API key (tries platform_api_keys first, then falls back to external_api_keys)
   */
  static async updateKey(keyId: string, request: UpdateKeyRequest): Promise<{ success: boolean; error?: string }> {
    try {
      // Try updating in platform_api_keys first
      const { data: platformKey } = await supabase
        .from('platform_api_keys')
        .select('id')
        .eq('id', keyId)
        .single();

      if (platformKey) {
        // Update in platform_api_keys table
        const updates: any = {};
        if (request.status !== undefined) updates.status = request.status;
        if (request.dailyLimit !== undefined) updates.daily_quota_limit = request.dailyLimit;
        if (request.priority !== undefined) updates.priority = request.priority;
        if (request.notes !== undefined) updates.notes = request.notes;
        
        const { error } = await supabase
          .from('platform_api_keys')
          .update(updates)
          .eq('id', keyId);

        if (error) throw error;
        console.log(`✅ Updated platform API key: ${keyId}`);
      } else {
        // Fallback to external_api_keys table
        const { error } = await supabase
          .from('external_api_keys')
          .update(request)
          .eq('id', keyId);

        if (error) throw error;
        console.log(`✅ Updated external API key: ${keyId}`);
        
        // Clear cache for old system
        RotatingAPIService.clearCache();
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error updating API key:', error);
      return { success: false, error: error?.message || 'Failed to update API key' };
    }
  }

  /**
   * Delete an API key (tries platform_api_keys first, then falls back to external_api_keys)
   */
  static async deleteKey(keyId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Try deleting from platform_api_keys first
      const { data: platformKey } = await supabase
        .from('platform_api_keys')
        .select('id')
        .eq('id', keyId)
        .single();

      if (platformKey) {
        // Delete from platform_api_keys table
        const { error } = await supabase
          .from('platform_api_keys')
          .delete()
          .eq('id', keyId);

        if (error) throw error;
        console.log(`✅ Deleted platform API key: ${keyId}`);
      } else {
        // Fallback to external_api_keys table
        const { error } = await supabase
          .from('external_api_keys')
          .delete()
          .eq('id', keyId);

        if (error) throw error;
        console.log(`✅ Deleted external API key: ${keyId}`);
        
        // Clear cache for old system
        RotatingAPIService.clearCache();
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      return { success: false, error: error?.message || 'Failed to delete API key' };
    }
  }

  /**
   * Get all keys for a specific provider (combines platform_api_keys and legacy sources)
   */
  static async getProviderKeys(provider: ApiProvider): Promise<APIKeyInfo[]> {
    try {
      // Get keys from new platform_api_keys table
      const platformKeysRaw = await ApiKeyService.getProviderKeys(provider);
      
      // Transform platform keys to match APIKeyInfo interface
      const platformKeys: APIKeyInfo[] = platformKeysRaw.map(key => ({
        id: key.id,
        provider: key.provider as ApiProvider,
        api_key: key.api_key,
        status: key.status as 'active' | 'rate_limited' | 'invalid' | 'disabled',
        last_used_at: key.last_used_at,
        error_count: key.error_count,
        daily_usage: key.daily_quota_used,
        monthly_usage: 0, // Platform keys don't track monthly usage
        daily_limit: key.daily_quota_limit,
        monthly_limit: 1000000, // Default monthly limit
        quota_reset_at: null,
        metadata: { source: 'platform', priority: key.priority }
      }));
      
      // Get keys from legacy rotation system
      const legacyKeys = await RotatingAPIService.getProviderKeys(provider);
      
      // Combine and deduplicate (platform keys take precedence)
      const allKeys = [...platformKeys, ...legacyKeys];
      const uniqueKeys = allKeys.filter((key, index, self) => 
        index === self.findIndex(k => k.api_key === key.api_key && k.provider === key.provider)
      );
      
      console.log(`📊 Retrieved ${uniqueKeys.length} total keys for ${provider} (${platformKeys.length} platform, ${legacyKeys.length} legacy)`);
      return uniqueKeys;
    } catch (error) {
      console.error(`Error fetching keys for ${provider}:`, error);
      return [];
    }
  }

  /**
   * Get all keys across all providers (combines both systems)
   */
  static async getAllKeys(): Promise<APIKeyInfo[]> {
    try {
      // Get from platform_api_keys
      const { data: platformKeys, error: platformError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .order('created_at', { ascending: false });

      if (platformError) {
        console.error('Error fetching platform keys:', platformError);
      }

      // Get from external_api_keys (legacy)
      const { data: externalKeys, error: externalError } = await supabase
        .from('external_api_keys')
        .select('*')
        .order('created_at', { ascending: false });

      if (externalError) {
        console.error('Error fetching external keys:', externalError);
      }

      // Transform platform keys to match APIKeyInfo interface
      const transformedPlatformKeys: APIKeyInfo[] = (platformKeys || []).map(key => ({
        id: key.id,
        provider: key.provider as ApiProvider,
        api_key: key.api_key,
        status: key.status as 'active' | 'rate_limited' | 'invalid' | 'disabled',
        last_used_at: key.last_used_at,
        error_count: key.error_count,
        daily_usage: key.daily_quota_used,
        monthly_usage: 0, // Platform keys don't track monthly usage yet
        daily_limit: key.daily_quota_limit,
        monthly_limit: 1000000, // Default
        quota_reset_at: null,
        metadata: { source: 'platform', notes: key.notes, priority: key.priority }
      }));

      // Combine both sources
      const allKeys = [...transformedPlatformKeys, ...(externalKeys || [])];
      
      console.log(`📊 Retrieved ${allKeys.length} total keys (${transformedPlatformKeys.length} platform, ${externalKeys?.length || 0} external)`);
      return allKeys;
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
    const providers: ApiProvider[] = ['openai', 'youtube', 'anthropic', 'claude', 'dalle', 'resend', 'gemini', 'deepseek', 'xai', 'eleven_labs', 'huggingface', 'perplexity', 'youtube_premium', 'youtube_personal', 'youtube_business'];
    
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
   * Reset daily usage counters for both platform and legacy systems
   */
  static async resetDailyUsage(): Promise<{ success: boolean; keysReset: number; error?: string }> {
    try {
      let totalKeysReset = 0;

      // Reset platform API keys
      try {
        await ApiKeyService.resetQuotas();
        const { data: platformKeys } = await supabase
          .from('platform_api_keys')
          .select('id');
        totalKeysReset += platformKeys?.length || 0;
        console.log(`✅ Reset ${platformKeys?.length || 0} platform API keys`);
      } catch (error) {
        console.error('Error resetting platform keys:', error);
      }

      // Reset legacy API keys
      try {
        const { data, error } = await supabase.rpc('reset_daily_api_usage');
        if (error) throw error;
        totalKeysReset += data || 0;
        console.log(`✅ Reset ${data || 0} legacy API keys`);
        
        // Clear cache to force refresh
        RotatingAPIService.clearCache();
      } catch (error) {
        console.error('Error resetting legacy keys:', error);
      }

      return { success: true, keysReset: totalKeysReset };
    } catch (error: any) {
      console.error('Error resetting daily usage:', error);
      return { success: false, keysReset: 0, error: error?.message || 'Failed to reset daily usage' };
    }
  }

  /**
   * Reset monthly usage counters (legacy system only, platform keys don't track monthly)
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