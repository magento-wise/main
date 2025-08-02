import { supabase } from '@/integrations/supabase/client';

export interface APICallLog {
  id?: string;
  timestamp?: string;
  endpoint: string;
  quota_cost: number;
  function_name: string;
  status_code?: number;
  response_time_ms?: number;
  user_id?: string;
  session_id?: string;
  success: boolean;
  error_message?: string;
  call_stack?: string;
  video_id?: string;
  channel_id?: string;
  request_params?: any;
  response_size?: number;
}

export interface UsageMetrics {
  total_calls: number;
  total_quota_cost: number;
  avg_response_time: number;
  successful_calls: number;
  failed_calls: number;
  success_rate: number;
  function_name: string;
  endpoint: string;
}

export class APICallLogger {
  private static instance: APICallLogger;
  private sessionId: string;

  constructor() {
    this.sessionId = this.generateSessionId();
  }

  static getInstance(): APICallLogger {
    if (!APICallLogger.instance) {
      APICallLogger.instance = new APICallLogger();
    }
    return APICallLogger.instance;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private captureCallStack(): string {
    const stack = new Error().stack;
    if (!stack) return '';
    
    const lines = stack.split('\n');
    // Skip the first few lines (Error, this method, and the calling method)
    const relevantLines = lines.slice(3, 8);
    return relevantLines.join('\n');
  }

  async logCall(logData: Omit<APICallLog, 'id' | 'timestamp' | 'user_id' | 'session_id' | 'call_stack'>): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const callLog: APICallLog = {
        ...logData,
        user_id: user?.id,
        session_id: this.sessionId,
        call_stack: this.captureCallStack(),
        timestamp: new Date().toISOString()
      };

      const { error } = await supabase
        .from('youtube_api_logs')
        .insert([callLog]);

      if (error) {
        console.error('Failed to log API call:', error);
      }
    } catch (error) {
      console.error('Error logging API call:', error);
    }
  }

  async getCallHistory(filters?: {
    startDate?: string;
    endDate?: string;
    functionName?: string;
    endpoint?: string;
    success?: boolean;
    limit?: number;
  }): Promise<APICallLog[]> {
    try {
      let query = supabase
        .from('youtube_api_logs')
        .select('*')
        .order('timestamp', { ascending: false });

      if (filters?.startDate) {
        query = query.gte('timestamp', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('timestamp', filters.endDate);
      }
      if (filters?.functionName) {
        query = query.eq('function_name', filters.functionName);
      }
      if (filters?.endpoint) {
        query = query.eq('endpoint', filters.endpoint);
      }
      if (filters?.success !== undefined) {
        query = query.eq('success', filters.success);
      }
      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Failed to fetch call history:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching call history:', error);
      return [];
    }
  }

  async getUsageMetrics(timeRange: 'hour' | 'day' = 'day', limit: number = 50): Promise<UsageMetrics[]> {
    try {
      const { data, error } = await supabase
        .from('youtube_usage_metrics')
        .select('*')
        .order(timeRange, { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Failed to fetch usage metrics:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching usage metrics:', error);
      return [];
    }
  }

  async getTotalQuotaUsage(timeRange: 'today' | 'week' | 'month' = 'today'): Promise<number> {
    try {
      let startDate: string;
      const now = new Date();
      
      switch (timeRange) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
          break;
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          startDate = weekAgo.toISOString();
          break;
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          startDate = monthAgo.toISOString();
          break;
      }

      const { data, error } = await supabase
        .from('youtube_api_logs')
        .select('quota_cost')
        .gte('timestamp', startDate);

      if (error) {
        console.error('Failed to fetch quota usage:', error);
        return 0;
      }

      return data?.reduce((total, log) => total + (log.quota_cost || 0), 0) || 0;
    } catch (error) {
      console.error('Error fetching quota usage:', error);
      return 0;
    }
  }

  async getTopConsumers(limit: number = 10): Promise<Array<{function_name: string, total_quota: number, call_count: number}>> {
    try {
      const { data, error } = await supabase
        .from('youtube_api_logs')
        .select('function_name, quota_cost')
        .gte('timestamp', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

      if (error) {
        console.error('Failed to fetch top consumers:', error);
        return [];
      }

      const consumers = data?.reduce((acc, log) => {
        const key = log.function_name;
        if (!acc[key]) {
          acc[key] = { total_quota: 0, call_count: 0 };
        }
        acc[key].total_quota += log.quota_cost || 0;
        acc[key].call_count += 1;
        return acc;
      }, {} as Record<string, {total_quota: number, call_count: number}>) || {};

      return Object.entries(consumers)
        .map(([function_name, stats]) => ({
          function_name,
          total_quota: stats.total_quota,
          call_count: stats.call_count
        }))
        .sort((a, b) => b.total_quota - a.total_quota)
        .slice(0, limit);
    } catch (error) {
      console.error('Error fetching top consumers:', error);
      return [];
    }
  }
}