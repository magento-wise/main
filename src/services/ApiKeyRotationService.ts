// Temporarily disabled - API key rotation service
// This service is disabled as all YouTube API keys are now stored in youtube_api_keys table

export interface RotationStats {
  total: number;
  activeKeys: number;
  active: number;
  failed: number;
  rateLimited: number;
  averageErrors: number;
  totalQuotaUsed: number;
  totalQuotaLimit: number;
}

export interface RotationConfig {
  enabled: boolean;
  rotationIntervalMinutes: number;
  requestsPerRotation: number;
  quotaThresholdPercent: number;
  cooldownPeriodMinutes: number;
  maxErrorsBeforeSkip: number;
  enableAutoRotation: boolean;
  rotationStrategy: 'round_robin' | 'least_used' | 'random';
}

export interface RotationResult {
  success: boolean;
  error?: string;
  attemptsUsed: number;
  provider: string;
}

export class ApiKeyRotationService {
  static async getRotationStats(): Promise<RotationStats> {
    console.log('🚀 API Key Rotation Service DISABLED - no new content processing needed');
    return {
      total: 0,
      activeKeys: 0,
      active: 0,
      failed: 0,
      rateLimited: 0,
      averageErrors: 0,
      totalQuotaUsed: 0,
      totalQuotaLimit: 0
    };
  }

  static startBackgroundRotation(): void {
    console.log('🚀 Background rotation start DISABLED - no new content processing needed');
  }

  static stopBackgroundRotation(): void {
    console.log('🚀 Background rotation stop DISABLED - no new content processing needed');
  }

  static async forceRotation(): Promise<RotationResult> {
    console.log('🚀 Force rotation DISABLED - no new content processing needed');
    return {
      success: false,
      error: 'Rotation disabled - no new content processing needed',
      attemptsUsed: 0,
      provider: 'youtube'
    };
  }

  static async updateConfiguration(config: Partial<RotationConfig>): Promise<void> {
    console.log('🚀 Configuration update DISABLED - no new content processing needed');
  }

  static async checkAndRotate(): Promise<RotationResult> {
    console.log('🚀 Check and rotate DISABLED - no new content processing needed');
    return {
      success: false,
      error: 'Check and rotate disabled - no new content processing needed',
      attemptsUsed: 0,
      provider: 'youtube'
    };
  }
}