// Enhanced error handler for YouTube monitoring
export interface ProcessingError {
  type: 'api_quota_exceeded' | 'api_key_invalid' | 'network_error' | 'database_error' | 'openai_error' | 'unknown';
  message: string;
  details?: any;
  retryable: boolean;
  suggestedAction?: string;
}

export class YouTubeMonitorErrorHandler {
  private static readonly MAX_RETRIES = 3;
  private static readonly RETRY_DELAYS = [1000, 2000, 5000]; // Exponential backoff

  /**
   * Analyze and categorize errors from YouTube API responses
   */
  static analyzeYouTubeApiError(response: Response, apiKey: string): ProcessingError {
    const status = response.status;
    const statusText = response.statusText;

    switch (status) {
      case 403:
        return {
          type: 'api_quota_exceeded',
          message: 'YouTube API quota exceeded for this key',
          details: { status, statusText, apiKey: apiKey.substring(0, 10) + '...' },
          retryable: true,
          suggestedAction: 'Try next available API key or wait for quota reset'
        };

      case 400:
        return {
          type: 'api_key_invalid',
          message: 'Invalid or expired YouTube API key',
          details: { status, statusText, apiKey: apiKey.substring(0, 10) + '...' },
          retryable: true,
          suggestedAction: 'Replace with valid API key'
        };

      case 404:
        return {
          type: 'api_key_invalid',
          message: 'Channel not found or does not exist',
          details: { status, statusText },
          retryable: false,
          suggestedAction: 'Verify channel ID is correct'
        };

      case 429:
        return {
          type: 'api_quota_exceeded',
          message: 'Rate limit exceeded',
          details: { status, statusText },
          retryable: true,
          suggestedAction: 'Wait before retrying or use different API key'
        };

      case 500:
      case 502:
      case 503:
        return {
          type: 'network_error',
          message: 'YouTube API server error',
          details: { status, statusText },
          retryable: true,
          suggestedAction: 'Retry after delay'
        };

      default:
        return {
          type: 'unknown',
          message: `YouTube API error: ${status} - ${statusText}`,
          details: { status, statusText },
          retryable: status >= 500,
          suggestedAction: 'Check API documentation for error details'
        };
    }
  }

  /**
   * Analyze OpenAI API errors
   */
  static analyzeOpenAIError(error: any): ProcessingError {
    if (error.message?.includes('quota')) {
      return {
        type: 'openai_error',
        message: 'OpenAI API quota exceeded',
        details: { originalError: error.message },
        retryable: false,
        suggestedAction: 'Add credits to OpenAI account or use different API key'
      };
    }

    if (error.message?.includes('invalid_api_key')) {
      return {
        type: 'openai_error',
        message: 'Invalid OpenAI API key',
        details: { originalError: error.message },
        retryable: false,
        suggestedAction: 'Replace with valid OpenAI API key'
      };
    }

    if (error.message?.includes('rate_limit')) {
      return {
        type: 'openai_error',
        message: 'OpenAI rate limit exceeded',
        details: { originalError: error.message },
        retryable: true,
        suggestedAction: 'Wait before retrying'
      };
    }

    return {
      type: 'openai_error',
      message: 'OpenAI API error',
      details: { originalError: error.message },
      retryable: false,
      suggestedAction: 'Check OpenAI API status and credentials'
    };
  }

  /**
   * Analyze database errors
   */
  static analyzeDatabaseError(error: any): ProcessingError {
    if (error.message?.includes('connection')) {
      return {
        type: 'database_error',
        message: 'Database connection error',
        details: { originalError: error.message },
        retryable: true,
        suggestedAction: 'Check database connectivity'
      };
    }

    if (error.message?.includes('permission')) {
      return {
        type: 'database_error',
        message: 'Database permission error',
        details: { originalError: error.message },
        retryable: false,
        suggestedAction: 'Check database permissions and RLS policies'
      };
    }

    if (error.message?.includes('constraint')) {
      return {
        type: 'database_error',
        message: 'Database constraint violation',
        details: { originalError: error.message },
        retryable: false,
        suggestedAction: 'Check data integrity and unique constraints'
      };
    }

    return {
      type: 'database_error',
      message: 'Database error',
      details: { originalError: error.message },
      retryable: false,
      suggestedAction: 'Check database logs and configuration'
    };
  }

  /**
   * Log error with detailed information
   */
  static logError(error: ProcessingError, context: any = {}) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      error: {
        type: error.type,
        message: error.message,
        details: error.details,
        retryable: error.retryable,
        suggestedAction: error.suggestedAction
      },
      context
    };

    console.error('🚨 Processing Error:', JSON.stringify(logEntry, null, 2));

    // Log to database for monitoring
    return logEntry;
  }

  /**
   * Handle retry logic with exponential backoff
   */
  static async handleRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = this.MAX_RETRIES,
    context: string = 'unknown'
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 Attempt ${attempt}/${maxRetries} for ${context}`);
        return await operation();
      } catch (error) {
        lastError = error;
        console.error(`❌ Attempt ${attempt} failed for ${context}:`, error.message);

        if (attempt < maxRetries) {
          const delay = this.RETRY_DELAYS[attempt - 1] || this.RETRY_DELAYS[this.RETRY_DELAYS.length - 1];
          console.log(`⏳ Waiting ${delay}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`Operation failed after ${maxRetries} attempts: ${lastError.message}`);
  }

  /**
   * Update API key error count and status
   */
  static async updateApiKeyStatus(supabase: any, apiKey: string, error: ProcessingError) {
    try {
      const updateData: any = {
        error_count: supabase.rpc('increment', { table_name: 'youtube_api_keys', column_name: 'error_count' }),
        last_error_at: new Date().toISOString()
      };

      // If quota exceeded, mark as inactive temporarily
      if (error.type === 'api_quota_exceeded') {
        updateData.is_active = false;
        updateData.quota_exceeded_at = new Date().toISOString();
      }

      await supabase
        .from('youtube_api_keys')
        .update(updateData)
        .eq('api_key', apiKey);

      console.log(`📊 Updated API key status for ${apiKey.substring(0, 10)}...`);
    } catch (updateError) {
      console.error('❌ Failed to update API key status:', updateError);
    }
  }

  /**
   * Get next available API key
   */
  static async getNextApiKey(supabase: any, currentKey: string): Promise<string | null> {
    try {
      const { data: availableKeys, error } = await supabase
        .from('youtube_api_keys')
        .select('api_key, daily_quota_used, daily_quota_limit, error_count')
        .eq('is_active', true)
        .neq('api_key', currentKey)
        .order('daily_quota_used', { ascending: true })
        .limit(1);

      if (error || !availableKeys || availableKeys.length === 0) {
        console.error('❌ No available API keys found');
        return null;
      }

      const nextKey = availableKeys[0];
      console.log(`🔄 Switching to API key: ${nextKey.api_key.substring(0, 10)}...`);
      return nextKey.api_key;
    } catch (error) {
      console.error('❌ Error getting next API key:', error);
      return null;
    }
  }

  /**
   * Create comprehensive error response
   */
  static createErrorResponse(error: ProcessingError, context: any = {}): Response {
    const errorResponse = {
      success: false,
      error: {
        type: error.type,
        message: error.message,
        retryable: error.retryable,
        suggestedAction: error.suggestedAction,
        timestamp: new Date().toISOString(),
        context
      }
    };

    const statusCode = error.retryable ? 503 : 500; // 503 for retryable errors

    return new Response(JSON.stringify(errorResponse), {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }
    });
  }
} 