import { ApiKeyService, ApiKeyResult } from './ApiKeyService';
import { RotatingAPIService, RotationResult } from './RotatingAPIService';

type ApiProvider = 'openai' | 'youtube' | 'anthropic' | 'claude' | 'dalle' | 'resend' | 'gemini' | 'deepseek' | 'xai' | 'eleven_labs' | 'huggingface' | 'perplexity' | 'youtube_premium' | 'youtube_personal' | 'youtube_business';

/**
 * Unified API Service that intelligently routes API calls between the new
 * platform_api_keys table and the legacy rotation system for backward compatibility
 */
export class UnifiedAPIService {
  /**
   * Smart API call router - tries new system first, falls back to legacy
   */
  static async call<T>(
    provider: ApiProvider,
    apiHandler: (apiKey: string, keyId?: string) => Promise<T>,
    maxAttempts: number = 3
  ): Promise<RotationResult & { data?: T }> {
    console.log(`🔄 UnifiedAPIService: Attempting ${provider} API call with smart routing`);
    
    // First, try the new platform API key system
    try {
      const result = await ApiKeyService.getApiKey(provider);
      
      if (result) {
        console.log(`✅ UnifiedAPIService: Using platform key for ${provider}`);
        
        try {
          const data = await apiHandler(result.apiKey, result.keyId);
          
          // Record successful usage
          await ApiKeyService.recordUsage(result.keyId, 1);
          
          return {
            success: true,
            data,
            apiKey: result.apiKey,
            keyId: result.keyId,
            attemptsUsed: 1,
            provider
          };
        } catch (error: any) {
          console.error(`❌ UnifiedAPIService: Platform key ${result.keyId} failed:`, error);
          
          // Record the error
          await ApiKeyService.recordError(result.keyId, error?.message || 'API call failed');
          
          // Don't immediately fall back - let the legacy system handle retries if needed
          throw error;
        }
      }
    } catch (platformError: any) {
      console.warn(`⚠️ UnifiedAPIService: Platform system failed for ${provider}, falling back to legacy:`, platformError.message);
    }
    
    // Fallback to legacy rotating API service
    console.log(`🔄 UnifiedAPIService: Using legacy rotation system for ${provider}`);
    
    try {
      const legacyResult = await RotatingAPIService.call(
        provider,
        (apiKey: string) => apiHandler(apiKey),
        maxAttempts
      );
      
      if (legacyResult.success) {
        console.log(`✅ UnifiedAPIService: Legacy system succeeded for ${provider}`);
      } else {
        console.error(`❌ UnifiedAPIService: Legacy system also failed for ${provider}:`, legacyResult.error);
      }
      
      return legacyResult;
    } catch (legacyError: any) {
      console.error(`❌ UnifiedAPIService: Both systems failed for ${provider}:`, legacyError);
      
      return {
        success: false,
        error: `Both platform and legacy systems failed: ${legacyError.message}`,
        attemptsUsed: maxAttempts,
        provider
      };
    }
  }

  /**
   * Get next available API key from either system
   */
  static async getNextKey(provider: ApiProvider): Promise<{ apiKey: string; keyId: string; source: 'platform' | 'legacy' } | null> {
    console.log(`🔑 UnifiedAPIService: Getting next key for ${provider}`);
    
    // Try platform system first
    try {
      const platformResult = await ApiKeyService.getApiKey(provider);
      if (platformResult) {
        console.log(`✅ UnifiedAPIService: Platform key available for ${provider}`);
        return {
          apiKey: platformResult.apiKey,
          keyId: platformResult.keyId,
          source: 'platform'
        };
      }
    } catch (error) {
      console.warn(`⚠️ UnifiedAPIService: Platform system unavailable for ${provider}:`, error);
    }
    
    // Fallback to legacy system
    try {
      const legacyKey = await RotatingAPIService.getNextKey(provider);
      if (legacyKey) {
        console.log(`✅ UnifiedAPIService: Legacy key available for ${provider}`);
        return {
          apiKey: legacyKey.api_key,
          keyId: legacyKey.id,
          source: 'legacy'
        };
      }
    } catch (error) {
      console.warn(`⚠️ UnifiedAPIService: Legacy system unavailable for ${provider}:`, error);
    }
    
    console.error(`❌ UnifiedAPIService: No keys available from either system for ${provider}`);
    return null;
  }

  /**
   * Get usage statistics from both systems combined
   */
  static async getSystemStats(): Promise<{
    platformStats: any[];
    legacyStats: any;
    totalKeys: number;
    systemHealth: string;
  }> {
    try {
      const [platformStats, legacyStats] = await Promise.all([
        ApiKeyService.getUsageStats().catch(() => []),
        RotatingAPIService.getCacheStats()
      ]);

      const totalKeys = platformStats.reduce((sum, stat) => sum + stat.total_keys, 0) + 
                       (legacyStats?.size || 0);

      const systemHealth = totalKeys > 0 ? 'healthy' : 'no-keys';

      console.log(`📊 UnifiedAPIService: System stats - ${platformStats.length} platform providers, ${legacyStats?.size || 0} cached legacy keys`);

      return {
        platformStats,
        legacyStats,
        totalKeys,
        systemHealth
      };
    } catch (error) {
      console.error('❌ UnifiedAPIService: Failed to get system stats:', error);
      return {
        platformStats: [],
        legacyStats: { size: 0, entries: [], cacheHits: 0 },
        totalKeys: 0,
        systemHealth: 'error'
      };
    }
  }

  /**
   * Clear all caches and force refresh
   */
  static clearAllCaches(): void {
    console.log('🔄 UnifiedAPIService: Clearing all system caches');
    
    // Platform system doesn't have cache yet - this is for future compatibility
    console.log('Platform system cache: Not implemented yet');
    
    // Clear legacy system cache
    RotatingAPIService.clearCache();
    
    console.log('✅ UnifiedAPIService: All caches cleared');
  }

  /**
   * Health check for both systems
   */
  static async healthCheck(): Promise<{
    platform: { available: boolean; keys: number; error?: string };
    legacy: { available: boolean; keys: number; error?: string };
    overall: 'healthy' | 'degraded' | 'error';
  }> {
    console.log('🔍 UnifiedAPIService: Running health check');
    
    const result = {
      platform: { available: false, keys: 0, error: undefined as string | undefined },
      legacy: { available: false, keys: 0, error: undefined as string | undefined },
      overall: 'error' as 'healthy' | 'degraded' | 'error'
    };

    // Check platform system
    try {
      const stats = await ApiKeyService.getUsageStats();
      result.platform.available = true;
      result.platform.keys = stats.reduce((sum, stat) => sum + stat.total_keys, 0);
    } catch (error: any) {
      result.platform.error = error.message;
    }

    // Check legacy system
    try {
      const cacheStats = RotatingAPIService.getCacheStats();
      result.legacy.available = true;
      result.legacy.keys = cacheStats.size;
    } catch (error: any) {
      result.legacy.error = error.message;
    }

    // Determine overall health
    if (result.platform.available && result.legacy.available) {
      result.overall = 'healthy';
    } else if (result.platform.available || result.legacy.available) {
      result.overall = 'degraded';
    } else {
      result.overall = 'error';
    }

    console.log(`📊 UnifiedAPIService: Health check complete - ${result.overall} (platform: ${result.platform.available}, legacy: ${result.legacy.available})`);
    return result;
  }
}