import { supabase } from '@/integrations/supabase/client';

export interface APICallLog {
  id?: string;
  endpoint: string;
  quota_cost: number;
  function_name: string;
  success: boolean;
  response_time_ms?: number;
  call_stack?: string;
  timestamp: string;
}

export interface UsageMetrics {
  total_calls: number;
  total_quota_cost: number;
  avg_response_time: number;
  successful_calls: number;
  failed_calls: number;
  success_rate: number;
  most_used_endpoint: string;
  period: string;
}

export class APICallLogger {
  private static instance: APICallLogger;

  static getInstance(): APICallLogger {
    if (!APICallLogger.instance) {
      APICallLogger.instance = new APICallLogger();
    }
    return APICallLogger.instance;
  }

  // Mock implementation since tables don't exist
  async logCall(endpoint: string, quotaCost: number, functionName: string, success: boolean, responseTimeMs?: number): Promise<void> {
    console.log('API Call logged (mock):', {
      endpoint,
      quotaCost,
      functionName,
      success,
      responseTimeMs,
      timestamp: new Date().toISOString()
    });
  }

  async getRecentLogs(limit: number = 50): Promise<APICallLog[]> {
    console.log('Getting recent logs (mock)');
    return [];
  }

  async getUsageMetrics(periodDays: number = 7): Promise<UsageMetrics> {
    console.log('Getting usage metrics (mock)');
    return {
      total_calls: 0,
      total_quota_cost: 0,
      avg_response_time: 0,
      successful_calls: 0,
      failed_calls: 0,
      success_rate: 0,
      most_used_endpoint: 'none',
      period: `${periodDays} days`
    };
  }

  async clearOldLogs(daysToKeep: number = 30): Promise<number> {
    console.log('Clearing old logs (mock)');
    return 0;
  }

  private captureCallStack(): string {
    try {
      throw new Error();
    } catch (e: any) {
      return e.stack || 'Stack trace not available';
    }
  }
}

export const apiLogger = APICallLogger.getInstance();