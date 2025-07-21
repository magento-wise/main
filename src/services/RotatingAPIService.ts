import { supabase } from '@/integrations/supabase/client';

type ApiProvider = 'openai' | 'youtube' | 'anthropic' | 'claude' | 'dalle' | 'resend' | 'gemini' | 'deepseek' | 'xai' | 'eleven_labs' | 'huggingface' | 'perplexity';

export interface APIKeyInfo {
  id: string;
  provider: ApiProvider;
  api_key: string;
  status: 'active' | 'rate_limited' | 'invalid' | 'disabled';
  last_used_at: string | null;
  error_count: number;
  daily_usage: number;
  monthly_usage: number;
  daily_limit: number;
  monthly_limit: number;
  quota_reset_at: string | null;
  metadata: any;
}

export interface RotationResult {
  success: boolean;
  apiKey?: string;
  keyId?: string;
  error?: string;
  attemptsUsed: number;
  provider: ApiProvider;
}

// In-memory cache for API keys (cache for 5 minutes)
const keyCache = new Map<string, { keys: APIKeyInfo[]; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export class RotatingAPIService {
  private static async getActiveKeys(provider: ApiProvider): Promise<APIKeyInfo[]> {
    const cacheKey = `keys_${provider}`;
    const cached = keyCache.get(cacheKey);
    
    // Return cached keys if still valid
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.keys;
    }

    try {
      const { data, error } = await supabase
        .from('external_api_keys')
        .select('*')
        .eq('provider', provider)
        .eq('status', 'active')
        .order('last_used_at', { ascending: true, nullsFirst: true })
        .order('error_count', { ascending: true });

      if (error) throw error;

      const keys = data || [];
      
      // Filter out keys that have exceeded limits
      const validKeys = keys.filter(key => {
        return key.daily_usage < key.daily_limit && 
               key.monthly_usage < key.monthly_limit;
      });

      // Cache the results
      keyCache.set(cacheKey, { keys: validKeys, timestamp: Date.now() });
      
      return validKeys;
    } catch (error) {
      console.error(`Error fetching API keys for ${provider}:`, error);
      return [];
    }
  }

  private static async markKeyAsUsed(keyId: string, success: boolean, errorMessage?: string) {
    try {
      // Get current values first for increment logic
      const { data: currentKey } = await supabase
        .from('external_api_keys')
        .select('daily_usage, monthly_usage, error_count')
        .eq('id', keyId)
        .single();

      const updates: any = {
        last_used_at: new Date().toISOString(),
      };

      if (success && currentKey) {
        updates.daily_usage = (currentKey.daily_usage || 0) + 1;
        updates.monthly_usage = (currentKey.monthly_usage || 0) + 1;
        updates.error_count = 0; // Reset error count on success
      } else if (!success && currentKey) {
        updates.error_count = (currentKey.error_count || 0) + 1;
        if (errorMessage) {
          updates.metadata = { last_error: errorMessage, last_error_at: new Date().toISOString() };
        }
      }


      const { error } = await supabase
        .from('external_api_keys')
        .update(updates)
        .eq('id', keyId);

      if (error) {
        console.error('Error updating key usage:', error);
      }

      // Clear cache for this provider to force refresh
      keyCache.clear();
    } catch (error) {
      console.error('Error marking key as used:', error);
    }
  }

  private static async markKeyAsRateLimited(keyId: string, resetTime?: string) {
    try {
      const updates: any = {
        status: 'rate_limited',
        quota_reset_at: resetTime || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };

      const { error } = await supabase
        .from('external_api_keys')
        .update(updates)
        .eq('id', keyId);

      if (error) {
        console.error('Error marking key as rate limited:', error);
      }

      // Clear cache to force refresh
      keyCache.clear();
    } catch (error) {
      console.error('Error marking key as rate limited:', error);
    }
  }

  private static async markKeyAsInvalid(keyId: string) {
    try {
      const { error } = await supabase
        .from('external_api_keys')
        .update({ status: 'invalid' })
        .eq('id', keyId);

      if (error) {
        console.error('Error marking key as invalid:', error);
      }

      // Clear cache to force refresh
      keyCache.clear();
    } catch (error) {
      console.error('Error marking key as invalid:', error);
    }
  }

  private static detectErrorType(error: any, provider: ApiProvider): 'rate_limit' | 'invalid_key' | 'quota_exceeded' | 'unknown' {
    const errorMessage = typeof error === 'string' ? error : error?.message || '';
    const statusCode = error?.status || error?.response?.status;

    switch (provider) {
      case 'openai':
        if (statusCode === 429 || errorMessage.includes('rate limit')) return 'rate_limit';
        if (statusCode === 401 || errorMessage.includes('invalid api key') || errorMessage.includes('incorrect api key')) return 'invalid_key';
        if (errorMessage.includes('quota exceeded')) return 'quota_exceeded';
        break;
      
      case 'youtube':
        if (statusCode === 403 && errorMessage.includes('quotaExceeded')) return 'quota_exceeded';
        if (statusCode === 400 && errorMessage.includes('invalid api key')) return 'invalid_key';
        if (statusCode === 403 && errorMessage.includes('rateLimitExceeded')) return 'rate_limit';
        break;
      
      case 'anthropic':
      case 'claude':
        if (statusCode === 429) return 'rate_limit';
        if (statusCode === 401) return 'invalid_key';
        break;
      
      case 'resend':
        if (statusCode === 429) return 'rate_limit';
        if (statusCode === 401 || statusCode === 403) return 'invalid_key';
        break;
    }

    return 'unknown';
  }

  /**
   * Main rotation method - attempts to call an API with automatic fallback
   */
  static async call<T>(
    provider: ApiProvider,
    apiHandler: (apiKey: string) => Promise<T>,
    maxAttempts: number = 3
  ): Promise<RotationResult & { data?: T }> {
    const keys = await this.getActiveKeys(provider);
    
    if (keys.length === 0) {
      return {
        success: false,
        error: `No active API keys available for provider: ${provider}`,
        attemptsUsed: 0,
        provider
      };
    }

    let lastError: any;
    let attemptsUsed = 0;

    // Try each available key
    for (let i = 0; i < Math.min(keys.length, maxAttempts); i++) {
      const key = keys[i];
      attemptsUsed++;

      try {
        console.log(`Attempting API call with key ${i + 1}/${keys.length} for provider: ${provider}`);
        
        const result = await apiHandler(key.api_key);
        
        // Mark key as successfully used
        await this.markKeyAsUsed(key.id, true);
        
        return {
          success: true,
          data: result,
          apiKey: key.api_key,
          keyId: key.id,
          attemptsUsed,
          provider
        };
      } catch (error: any) {
        lastError = error;
        console.error(`API call failed for key ${i + 1}:`, error);

        const errorType = this.detectErrorType(error, provider);
        
        // Handle different error types
        switch (errorType) {
          case 'rate_limit':
          case 'quota_exceeded':
            await this.markKeyAsRateLimited(key.id);
            await this.markKeyAsUsed(key.id, false, `Rate limited: ${error?.message || error}`);
            break;
          
          case 'invalid_key':
            await this.markKeyAsInvalid(key.id);
            await this.markKeyAsUsed(key.id, false, `Invalid key: ${error?.message || error}`);
            break;
          
          default:
            await this.markKeyAsUsed(key.id, false, error?.message || error);
            // For unknown errors, continue to next key but don't mark as invalid
            break;
        }

        // Continue to next key
        continue;
      }
    }

    return {
      success: false,
      error: `All ${attemptsUsed} API key attempts failed. Last error: ${lastError?.message || lastError}`,
      attemptsUsed,
      provider
    };
  }

  /**
   * Get the next available API key without calling it
   */
  static async getNextKey(provider: ApiProvider): Promise<APIKeyInfo | null> {
    const keys = await this.getActiveKeys(provider);
    return keys[0] || null;
  }

  /**
   * Get all keys for a provider with their status
   */
  static async getProviderKeys(provider: ApiProvider): Promise<APIKeyInfo[]> {
    try {
      const { data, error } = await supabase
        .from('external_api_keys')
        .select('*')
        .eq('provider', provider)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error(`Error fetching all keys for ${provider}:`, error);
      return [];
    }
  }

  /**
   * Clear the cache for a specific provider or all providers
   */
  static clearCache(provider?: string) {
    if (provider) {
      keyCache.delete(`keys_${provider}`);
    } else {
      keyCache.clear();
    }
  }

  /**
   * Get cache statistics
   */
  static getCacheStats() {
    return {
      size: keyCache.size,
      entries: Array.from(keyCache.keys()),
      cacheHits: 0 // You could implement hit tracking if needed
    };
  }
}