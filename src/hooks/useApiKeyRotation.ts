import { useState, useEffect, useCallback } from 'react';
import { ApiKeyRotationService, RotationStats, RotationConfig, RotationResult } from '@/services/ApiKeyRotationService';
import { toast } from 'sonner';

export interface UseApiKeyRotationReturn {
  // State
  stats: RotationStats | null;
  config: RotationConfig | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  startBackgroundRotation: (provider?: string) => void;
  stopBackgroundRotation: () => void;
  forceRotation: (provider?: string) => Promise<RotationResult>;
  updateConfiguration: (newConfig: Partial<RotationConfig>) => Promise<void>;
  refreshStats: () => Promise<void>;
  checkAndRotate: (provider?: string) => Promise<RotationResult[]>;
}

/**
 * React hook for managing API key rotation with real-time stats and control
 */
export function useApiKeyRotation(provider: string = 'youtube'): UseApiKeyRotationReturn {
  const [stats, setStats] = useState<RotationStats | null>(null);
  const [config, setConfig] = useState<RotationConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load initial configuration
  useEffect(() => {
    loadInitialConfig();
  }, []);

  // Auto-refresh stats every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refreshStats();
    }, 30000);

    // Initial load
    refreshStats();

    return () => clearInterval(interval);
  }, [provider]);

  const loadInitialConfig = useCallback(async () => {
    try {
      // Get current config from service
      const currentConfig = {
        enabled: true,
        rotationIntervalMinutes: 30,
        requestsPerRotation: 500,
        quotaThresholdPercent: 70,
        cooldownPeriodMinutes: 60,
        maxErrorsBeforeSkip: 10,
        enableAutoRotation: true,
        rotationStrategy: 'round_robin' as const
      };
      setConfig(currentConfig);
    } catch (err) {
      console.error('Failed to load rotation config:', err);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    if (loading) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const rotationStats = await ApiKeyRotationService.getRotationStats(provider);
      setStats(rotationStats);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load rotation stats';
      setError(errorMessage);
      console.error('useApiKeyRotation: refreshStats error:', err);
    } finally {
      setLoading(false);
    }
  }, [provider, loading]);

  const startBackgroundRotation = useCallback((rotationProvider: string = provider) => {
    try {
      ApiKeyRotationService.startBackgroundRotation(rotationProvider);
      toast.success('Background API key rotation started');
      console.log(`✅ Started background rotation for ${rotationProvider}`);
      
      // Refresh stats to show updated status
      setTimeout(refreshStats, 1000);
    } catch (err) {
      console.error('useApiKeyRotation: startBackgroundRotation error:', err);
      toast.error('Failed to start background rotation');
    }
  }, [provider, refreshStats]);

  const stopBackgroundRotation = useCallback(() => {
    try {
      ApiKeyRotationService.stopBackgroundRotation();
      toast.success('Background API key rotation stopped');
      console.log('⏹️ Stopped background rotation');
      
      // Refresh stats to show updated status
      setTimeout(refreshStats, 1000);
    } catch (err) {
      console.error('useApiKeyRotation: stopBackgroundRotation error:', err);
      toast.error('Failed to stop background rotation');
    }
  }, [refreshStats]);

  const forceRotation = useCallback(async (rotationProvider: string = provider): Promise<RotationResult> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await ApiKeyRotationService.forceRotation(rotationProvider);
      
      if (result.success) {
        toast.success(`API key rotated successfully: ${result.fromKeyId?.substring(0, 8)} → ${result.toKeyId?.substring(0, 8)}`);
        console.log(`✅ Force rotation successful:`, result);
      } else {
        toast.error(`Rotation failed: ${result.error}`);
        console.error('❌ Force rotation failed:', result);
      }
      
      // Refresh stats after rotation attempt
      await refreshStats();
      
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to force rotation';
      setError(errorMessage);
      toast.error(`Force rotation failed: ${errorMessage}`);
      console.error('useApiKeyRotation: forceRotation error:', err);
      
      return { 
        success: false, 
        rotated: false, 
        error: errorMessage, 
        nextKeyAvailable: false 
      };
    } finally {
      setLoading(false);
    }
  }, [provider, refreshStats]);

  const updateConfiguration = useCallback(async (newConfig: Partial<RotationConfig>): Promise<void> => {
    setLoading(true);
    setError(null);
    
    try {
      await ApiKeyRotationService.updateConfiguration(newConfig);
      
      // Update local config state
      setConfig(current => current ? { ...current, ...newConfig } : null);
      
      toast.success('Rotation configuration updated successfully');
      console.log('✅ Configuration updated:', newConfig);
      
      // Refresh stats to reflect new configuration
      await refreshStats();
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update configuration';
      setError(errorMessage);
      toast.error(`Configuration update failed: ${errorMessage}`);
      console.error('useApiKeyRotation: updateConfiguration error:', err);
    } finally {
      setLoading(false);
    }
  }, [refreshStats]);

  const checkAndRotate = useCallback(async (rotationProvider: string = provider): Promise<RotationResult[]> => {
    setLoading(true);
    setError(null);
    
    try {
      const results = await ApiKeyRotationService.checkAndRotate(rotationProvider);
      
      if (results.length > 0) {
        const successfulRotations = results.filter(r => r.success);
        const failedRotations = results.filter(r => !r.success);
        
        if (successfulRotations.length > 0) {
          toast.success(`${successfulRotations.length} API key(s) rotated successfully`);
        }
        
        if (failedRotations.length > 0) {
          toast.error(`${failedRotations.length} rotation(s) failed`);
        }
      } else {
        console.log('No rotation needed at this time');
      }
      
      // Refresh stats after check
      await refreshStats();
      
      return results;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to check and rotate keys';
      setError(errorMessage);
      toast.error(`Rotation check failed: ${errorMessage}`);
      console.error('useApiKeyRotation: checkAndRotate error:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [provider, refreshStats]);

  return {
    stats,
    config,
    loading,
    error,
    startBackgroundRotation,
    stopBackgroundRotation,
    forceRotation,
    updateConfiguration,
    refreshStats,
    checkAndRotate
  };
}