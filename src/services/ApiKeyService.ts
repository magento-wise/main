import { supabase } from '@/integrations/supabase/client';

export interface ApiKeyResult {
  apiKey: string;
  keyId: string;
}

export interface ApiKeyInfo {
  id: string;
  provider: string;
  api_key: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  priority: number;
  last_used_at: string | null;
  error_count: number;
}

/**
 * Centralized service for managing platform API keys with intelligent rotation,
 * usage tracking, and error handling
 */
export class ApiKeyService {
  /**
   * Get next available API key for the given provider using intelligent selection
   * Prioritizes keys with lowest priority number and least recent usage
   */
  static async getApiKey(provider: string): Promise<ApiKeyResult> {
    console.log(`🔑 ApiKeyService: Fetching API key for provider: ${provider}`);
    
    try {
      // Determine which table to query based on provider
      let tableName: string;
      switch (provider.toLowerCase()) {
        case 'openai':
        case 'chatgpt':
        case 'gpt':
          tableName = 'openai_api_keys';
          break;
        case 'anthropic':
        case 'claude':
          tableName = 'anthropic_api_keys';
          break;
        case 'google':
        case 'gemini':
          tableName = 'google_api_keys';
          break;
        case 'youtube':
          tableName = 'youtube_api_keys';
          break;
        case 'external':
        default:
          tableName = 'external_api_keys';
          break;
      }

      const { data, error } = await supabase
        .from(tableName)
        .select('id, api_key, daily_quota_used, daily_quota_limit, priority, last_used_at, error_count')
        .eq('status', 'active')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id) // Filter by current user
        .order('priority', { ascending: true }) // Lower priority number = higher priority
        .order('last_used_at', { ascending: true, nullsFirst: true }) // Null (never used) comes first;

      if (error) {
        console.error(`❌ ApiKeyService: Database error for provider ${provider}:`, error);
        throw new Error(`Database error fetching API key for ${provider}: ${error.message}`);
      }

      // Filter keys that haven't exceeded their quota
      const availableKeys = data?.filter(key => 
        key.daily_quota_used < key.daily_quota_limit
      ) || [];

      if (availableKeys.length === 0) {
        console.warn(`⚠️ ApiKeyService: No active API keys available for provider: ${provider}`);
        throw new Error(`No active API keys available for provider: ${provider}`);
      }

      const selected = availableKeys[0];
      console.log(`✅ ApiKeyService: Selected key ${selected.id} for ${provider} (priority: ${selected.priority}, usage: ${selected.daily_quota_used}/${selected.daily_quota_limit})`);

      // Record that this key is now being used
      await this.recordUsage(selected.id, 1, tableName);

      return { 
        apiKey: selected.api_key, 
        keyId: selected.id 
      };
    } catch (error) {
      console.error(`❌ ApiKeyService: Failed to get API key for ${provider}:`, error);
      throw error;
    }
  }

  /**
   * Record API key usage and update last used timestamp
   * @param keyId - The ID of the API key
   * @param unitsUsed - Number of units consumed (requests, tokens, etc.)
   */
  static async recordUsage(keyId: string, unitsUsed: number = 1, tableName: string = 'youtube_api_keys'): Promise<void> {
    console.log(`📊 ApiKeyService: Recording ${unitsUsed} units of usage for key: ${keyId} in table: ${tableName}`);
    
    const maxRetries = 3;
    const baseDelay = 1000;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Create AbortController with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
        // First get current usage
        const { data: currentKey } = await supabase
          .from(tableName)
          .select('daily_quota_used')
          .eq('id', keyId)
          .single();

        if (currentKey) {
          const newUsage = (currentKey.daily_quota_used || 0) + unitsUsed;
          
          const { error } = await supabase
            .from(tableName)
            .update({
              daily_quota_used: newUsage,
              last_used_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', keyId);

          clearTimeout(timeoutId);

          if (error) {
            throw error;
          }

          console.log(`✅ ApiKeyService: Successfully recorded usage for key ${keyId} on attempt ${attempt}`);
          return;
        }
        
        clearTimeout(timeoutId);
        
      } catch (error: any) {
        console.warn(`⚠️ ApiKeyService: Attempt ${attempt}/${maxRetries} failed for key ${keyId}:`, error.message);
        
        if (attempt === maxRetries) {
          console.error(`❌ ApiKeyService: Failed to record usage for key ${keyId} after ${maxRetries} attempts:`, error);
          // Don't throw - this is non-blocking functionality
          return;
        }
        
        // Exponential backoff
        const delay = baseDelay * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  /**
   * Record API key error and mark it as error status
   * @param keyId - The ID of the API key
   * @param details - Error details to store in notes
   */
  static async recordError(keyId: string, details: string = '', tableName: string = 'youtube_api_keys'): Promise<void> {
    console.log(`🚨 ApiKeyService: Recording error for key ${keyId} in table ${tableName}: ${details}`);
    
    try {
      // First get current error count
      const { data: currentKey } = await supabase
        .from(tableName)
        .select('error_count')
        .eq('id', keyId)
        .single();

      if (currentKey) {
        const newErrorCount = (currentKey.error_count || 0) + 1;
        
        const { error } = await supabase
          .from(tableName)
          .update({
            error_count: newErrorCount,
            last_error_at: new Date().toISOString(),
            status: 'error',
            notes: details || 'API key encountered an error',
            updated_at: new Date().toISOString()
          })
          .eq('id', keyId);

        if (error) {
          console.error(`❌ ApiKeyService: Failed to record error for key ${keyId}:`, error);
        } else {
          console.log(`✅ ApiKeyService: Successfully recorded error for key: ${keyId}`);
        }
      }
    } catch (error) {
      console.error(`❌ ApiKeyService: Exception recording error for key ${keyId}:`, error);
    }
  }

  /**
   * Reset daily quotas for all keys or specific provider
   * @param provider - Optional provider filter
   */
  static async resetQuotas(provider?: string): Promise<void> {
    console.log(`🔄 ApiKeyService: Resetting quotas${provider ? ` for provider: ${provider}` : ' for all providers'}`);
    
    try {
      let query = supabase
        .from('youtube_api_keys')
        .update({ 
          daily_quota_used: 0,
          updated_at: new Date().toISOString()
        });

      // Note: youtube_api_keys table doesn't have provider column, so we skip provider filtering

      const { error, count } = await query;

      if (error) {
        console.error(`❌ ApiKeyService: Failed to reset quotas:`, error);
        throw new Error(`Failed to reset quotas: ${error.message}`);
      }

      console.log(`✅ ApiKeyService: Successfully reset quotas for ${count || 0} keys`);
    } catch (error) {
      console.error(`❌ ApiKeyService: Exception resetting quotas:`, error);
      throw error;
    }
  }

  /**
   * Get all API keys for a specific provider with their status
   * @param provider - The provider to filter by
   */
  static async getProviderKeys(provider: string): Promise<ApiKeyInfo[]> {
    console.log(`📋 ApiKeyService: Fetching all keys for provider: ${provider}`);
    
    try {
      // Determine which table to query based on provider
      let tableName: string;
      switch (provider.toLowerCase()) {
        case 'openai':
        case 'chatgpt':
        case 'gpt':
          tableName = 'openai_api_keys';
          break;
        case 'anthropic':
        case 'claude':
          tableName = 'anthropic_api_keys';
          break;
        case 'google':
        case 'gemini':
          tableName = 'google_api_keys';
          break;
        case 'youtube':
          tableName = 'youtube_api_keys';
          break;
        case 'external':
        default:
          tableName = 'external_api_keys';
          break;
      }

      const { data, error } = await supabase
        .from(tableName)
        .select('id, api_key, status, daily_quota_used, daily_quota_limit, priority, last_used_at, error_count')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id) // Filter by current user
        .order('priority', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) {
        console.error(`❌ ApiKeyService: Failed to fetch keys for ${provider}:`, error);
        throw new Error(`Failed to fetch keys for ${provider}: ${error.message}`);
      }

      console.log(`✅ ApiKeyService: Found ${data?.length || 0} keys for provider: ${provider} in table: ${tableName}`);
      return data || [];
    } catch (error) {
      console.error(`❌ ApiKeyService: Exception fetching keys for ${provider}:`, error);
      throw error;
    }
  }

  /**
   * Reactivate an error key (set status back to active and reset error count)
   * @param keyId - The ID of the API key to reactivate
   */
  static async reactivateKey(keyId: string, tableName: string = 'youtube_api_keys'): Promise<void> {
    console.log(`🔄 ApiKeyService: Reactivating key: ${keyId} in table: ${tableName}`);
    
    try {
      const { error } = await supabase
        .from(tableName)
        .update({
          status: 'active',
          error_count: 0,
          last_error_at: null,
          notes: 'Key reactivated manually',
          updated_at: new Date().toISOString()
        })
        .eq('id', keyId);

      if (error) {
        console.error(`❌ ApiKeyService: Failed to reactivate key ${keyId}:`, error);
        throw new Error(`Failed to reactivate key: ${error.message}`);
      }

      console.log(`✅ ApiKeyService: Successfully reactivated key: ${keyId}`);
    } catch (error) {
      console.error(`❌ ApiKeyService: Exception reactivating key ${keyId}:`, error);
      throw error;
    }
  }

  /**
   * Get usage statistics for all providers
   */
  static async getUsageStats(): Promise<any[]> {
    console.log(`📊 ApiKeyService: Fetching usage statistics`);
    
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('status, daily_quota_used, daily_quota_limit, error_count')
        .order('created_at');

      if (error) {
        console.error(`❌ ApiKeyService: Failed to fetch usage stats:`, error);
        throw new Error(`Failed to fetch usage statistics: ${error.message}`);
      }

      // Calculate totals for YouTube API keys (no provider grouping needed)
      const stats = {
        youtube: {
          provider: 'youtube',
          total_keys: data?.length || 0,
          active_keys: data?.filter(key => key.status === 'active').length || 0,
          error_keys: data?.filter(key => key.status === 'error').length || 0,
          total_usage: data?.reduce((sum, key) => sum + (key.daily_quota_used || 0), 0) || 0,
          total_limit: data?.reduce((sum, key) => sum + (key.daily_quota_limit || 0), 0) || 0
        }
      };

      const result = Object.values(stats);
      console.log(`✅ ApiKeyService: Retrieved usage stats for ${result.length} providers`);
      return result;
    } catch (error) {
      console.error(`❌ ApiKeyService: Exception fetching usage stats:`, error);
      throw error;
    }
  }
}