// Temporarily disabled service due to database schema updates
export interface RotationConfig {
  enabled: boolean;
  rotationIntervalMinutes: number;
  requestsPerRotation: number;
  quotaThresholdPercent: number;
  cooldownPeriodMinutes: number;
  maxErrorsBeforeSkip: number;
  enableAutoRotation: boolean;
  rotationStrategy: 'round_robin' | 'least_used' | 'random';
  [key: string]: any;
}

export interface ApiKeyStatus {
  id: string;
  provider: string;
  api_key: string;
  status: 'active' | 'disabled' | 'error' | 'quota_exceeded';
  daily_quota_used: number;
  daily_quota_limit: number;
  request_count: number;
  error_count: number;
  last_used_at: string | null;
  last_rotation_at: string | null;
  rotation_position: number;
  priority: number;
}

export interface RotationStats {
  totalKeys: number;
  activeKeys: number;
  rotationCount: number;
}

export interface RotationResult {
  success: boolean;
  keyId?: string;
  message?: string;
}

export class ApiKeyRotationService {
  static async getAllApiKeyStatuses(): Promise<ApiKeyStatus[]> {
    console.log('API Key Rotation Service temporarily disabled');
    return [];
  }

  static async getRotationStats(): Promise<RotationStats> {
    console.log('API Key Rotation Service temporarily disabled');
    return { totalKeys: 0, activeKeys: 0, rotationCount: 0 };
  }

  static async startBackgroundRotation(): Promise<boolean> {
    console.log('API Key Rotation Service temporarily disabled');
    return false;
  }

  static async stopBackgroundRotation(): Promise<boolean> {
    console.log('API Key Rotation Service temporarily disabled');
    return false;
  }

  static async forceRotation(): Promise<RotationResult> {
    console.log('API Key Rotation Service temporarily disabled');
    return { success: false, message: 'Service disabled' };
  }

  static async updateConfiguration(config: any): Promise<boolean> {
    console.log('API Key Rotation Service temporarily disabled');
    return false;
  }

  static async checkAndRotate(): Promise<RotationResult> {
    console.log('API Key Rotation Service temporarily disabled');
    return { success: false, message: 'Service disabled' };
  }

  static async rotateToNextKey(currentKeyId: string): Promise<any> {
    console.log('API Key Rotation Service temporarily disabled');
    return null;
  }

  static async updateKeyStatus(keyId: string, status: string): Promise<boolean> {
    console.log('API Key Rotation Service temporarily disabled');
    return false;
  }

  static async resetQuotas(): Promise<number> {
    console.log('API Key Rotation Service temporarily disabled');
    return 0;
  }

  static async getRotationConfig(): Promise<RotationConfig> {
    console.log('API Key Rotation Service temporarily disabled');
    return {
      enabled: false,
      rotationIntervalMinutes: 60,
      requestsPerRotation: 1000,
      quotaThresholdPercent: 80,
      cooldownPeriodMinutes: 30,
      maxErrorsBeforeSkip: 3,
      enableAutoRotation: false,
      rotationStrategy: 'round_robin'
    };
  }

  static async updateRotationConfig(config: Partial<RotationConfig>): Promise<boolean> {
    console.log('API Key Rotation Service temporarily disabled');
    return false;
  }
}