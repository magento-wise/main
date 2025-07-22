import { useState, useCallback } from 'react';
import { ApiKeyService, ApiKeyResult, ApiKeyInfo } from '@/services/ApiKeyService';
import { toast } from 'sonner';

export interface UseApiKeyServiceReturn {
  // State
  loading: boolean;
  error: string | null;
  
  // Actions
  getApiKey: (provider: string) => Promise<ApiKeyResult | null>;
  recordUsage: (keyId: string, unitsUsed?: number) => Promise<void>;
  recordError: (keyId: string, details?: string) => Promise<void>;
  resetQuotas: (provider?: string) => Promise<void>;
  getProviderKeys: (provider: string) => Promise<ApiKeyInfo[]>;
  reactivateKey: (keyId: string) => Promise<void>;
  getUsageStats: () => Promise<any[]>;
}

/**
 * React hook for managing platform API keys with centralized rotation and usage tracking
 */
export function useApiKeyService(): UseApiKeyServiceReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getApiKey = useCallback(async (provider: string): Promise<ApiKeyResult | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await ApiKeyService.getApiKey(provider);
      console.log(`✅ useApiKeyService: Successfully got API key for ${provider}`);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get API key';
      setError(errorMessage);
      toast.error(`Failed to get ${provider} API key: ${errorMessage}`);
      console.error('useApiKeyService: getApiKey error:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const recordUsage = useCallback(async (keyId: string, unitsUsed: number = 1): Promise<void> => {
    try {
      await ApiKeyService.recordUsage(keyId, unitsUsed);
      console.log(`✅ useApiKeyService: Successfully recorded ${unitsUsed} units for key ${keyId}`);
    } catch (err) {
      console.error('useApiKeyService: recordUsage error:', err);
      // Don't show toast for usage recording errors as they're non-critical
    }
  }, []);

  const recordError = useCallback(async (keyId: string, details: string = ''): Promise<void> => {
    try {
      await ApiKeyService.recordError(keyId, details);
      console.log(`✅ useApiKeyService: Successfully recorded error for key ${keyId}`);
      toast.warning('API key marked as error - rotation will use alternative keys');
    } catch (err) {
      console.error('useApiKeyService: recordError error:', err);
    }
  }, []);

  const resetQuotas = useCallback(async (provider?: string): Promise<void> => {
    setLoading(true);
    setError(null);
    
    try {
      await ApiKeyService.resetQuotas(provider);
      const message = `Successfully reset quotas${provider ? ` for ${provider}` : ' for all providers'}`;
      toast.success(message);
      console.log(`✅ useApiKeyService: ${message}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reset quotas';
      setError(errorMessage);
      toast.error(`Failed to reset quotas: ${errorMessage}`);
      console.error('useApiKeyService: resetQuotas error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const getProviderKeys = useCallback(async (provider: string): Promise<ApiKeyInfo[]> => {
    setLoading(true);
    setError(null);
    
    try {
      const keys = await ApiKeyService.getProviderKeys(provider);
      console.log(`✅ useApiKeyService: Successfully fetched ${keys.length} keys for ${provider}`);
      return keys;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get provider keys';
      setError(errorMessage);
      toast.error(`Failed to get ${provider} keys: ${errorMessage}`);
      console.error('useApiKeyService: getProviderKeys error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const reactivateKey = useCallback(async (keyId: string): Promise<void> => {
    setLoading(true);
    setError(null);
    
    try {
      await ApiKeyService.reactivateKey(keyId);
      toast.success('API key reactivated successfully');
      console.log(`✅ useApiKeyService: Successfully reactivated key ${keyId}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reactivate key';
      setError(errorMessage);
      toast.error(`Failed to reactivate key: ${errorMessage}`);
      console.error('useApiKeyService: reactivateKey error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const getUsageStats = useCallback(async (): Promise<any[]> => {
    setLoading(true);
    setError(null);
    
    try {
      const stats = await ApiKeyService.getUsageStats();
      console.log(`✅ useApiKeyService: Successfully fetched usage stats for ${stats.length} providers`);
      return stats;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get usage statistics';
      setError(errorMessage);
      toast.error(`Failed to get usage statistics: ${errorMessage}`);
      console.error('useApiKeyService: getUsageStats error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getApiKey,
    recordUsage,
    recordError,
    resetQuotas,
    getProviderKeys,
    reactivateKey,
    getUsageStats
  };
}