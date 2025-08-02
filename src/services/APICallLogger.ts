// Temporarily disabled service due to database schema updates
export interface APICallLog {
  id: string;
  api_key_id: string;
  endpoint: string;
  quota_cost: number;
  response_time_ms: number;
  function_name: string;
  success: boolean;
  error_message?: string;
  created_at: string;
}

export interface UsageMetrics {
  total_calls: number;
  total_quota_cost: number;
  avg_response_time: number;
  successful_calls: number;
  failed_calls: number;
  peak_hour: string;
  functions_called: string[];
  rate_limit_hits: number;
}

export class APICallLogger {
  static async logCall(callData: Partial<APICallLog>): Promise<void> {
    // Temporarily disabled
    console.log('API call logging temporarily disabled:', callData);
  }

  static async getLogs(apiKeyId?: string, limit: number = 100): Promise<APICallLog[]> {
    // Temporarily disabled
    console.log('API log retrieval temporarily disabled');
    return [];
  }

  static async getUsageMetrics(timeframe: string = '24h'): Promise<UsageMetrics> {
    // Temporarily disabled
    console.log('Usage metrics temporarily disabled');
    return {
      total_calls: 0,
      total_quota_cost: 0,
      avg_response_time: 0,
      successful_calls: 0,
      failed_calls: 0,
      peak_hour: '00:00',
      functions_called: [],
      rate_limit_hits: 0
    };
  }

  static async cleanupOldLogs(daysToKeep: number = 30): Promise<number> {
    // Temporarily disabled
    console.log('Log cleanup temporarily disabled');
    return 0;
  }

  static async getTotalQuotaUsed(timeframe: string = '24h'): Promise<number> {
    // Temporarily disabled
    console.log('Quota usage retrieval temporarily disabled');
    return 0;
  }

  static async getFunctionMetrics(functionName: string): Promise<any> {
    // Temporarily disabled
    console.log('Function metrics temporarily disabled');
    return null;
  }
}