import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface YouTubeApiKey {
  id: string;
  api_key: string;
  is_active: boolean;
  daily_quota_limit: number;
  daily_quota_used: number;
  last_quota_reset?: string;
  error_count: number;
  last_error?: string;
  created_at: string;
}

interface QuotaCheckResult {
  keyId: string;
  currentUsage: number;
  dailyLimit: number;
  usagePercentage: number;
  shouldReset: boolean;
  isValid: boolean;
  errorCount: number;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('🔍 Starting YouTube quota monitoring with multi-API fallback...');

    // Get all active YouTube API keys
    const { data: apiKeys, error: keysError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (keysError) {
      throw new Error(`Failed to fetch API keys: ${keysError.message}`);
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.warn('⚠️ No active YouTube API keys found');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'No active YouTube API keys configured',
          recommendation: 'Please add YouTube API keys in AI Tools settings'
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`📊 Found ${apiKeys.length} active YouTube API keys`);

    // Check quota usage for all keys
    const quotaResults: QuotaCheckResult[] = [];
    const validKeys: YouTubeApiKey[] = [];
    const invalidKeys: YouTubeApiKey[] = [];

    for (const key of apiKeys) {
      try {
        const result = await checkApiKeyQuota(key);
        quotaResults.push(result);
        
        if (result.isValid && result.errorCount < 10) {
          validKeys.push(key);
        } else {
          invalidKeys.push(key);
        }
        
        console.log(`📈 Key ${key.id.substring(0, 8)}: ${result.usagePercentage.toFixed(1)}% used, Valid: ${result.isValid}, Errors: ${result.errorCount}`);
        
        // Update key stats in database
        await supabase
          .from('youtube_api_keys')
          .update({
            daily_quota_used: result.currentUsage,
            error_count: result.errorCount,
            last_checked_at: new Date().toISOString()
          })
          .eq('id', key.id);

      } catch (error) {
        console.error(`❌ Error checking key ${key.id}:`, error);
        invalidKeys.push(key);
      }
    }

    // Mark invalid keys as inactive
    if (invalidKeys.length > 0) {
      console.log(`🔄 Marking ${invalidKeys.length} invalid keys as inactive`);
      for (const invalidKey of invalidKeys) {
        await supabase
          .from('youtube_api_keys')
          .update({ 
            is_active: false,
            last_error: 'Marked inactive due to validation failure or high error count'
          })
          .eq('id', invalidKey.id);
      }
    }

    // Check if any keys need quota reset
    const keysNeedingReset = quotaResults.filter(result => 
      result.shouldReset && result.isValid
    );

    let actionTaken = 'no_action_needed';
    let resetResults = [];

    if (keysNeedingReset.length > 0) {
      console.log(`🚨 ${keysNeedingReset.length} keys need quota reset`);
      
      // Trigger quota reset
      const resetResponse = await supabase.functions.invoke('reset-youtube-quotas', {
        body: { 
          triggerType: 'automated_multi_key',
          reason: `Multi-key quota monitoring: ${keysNeedingReset.length} keys at 80%+ usage`,
          keyIds: keysNeedingReset.map(k => k.keyId)
        }
      });

      if (resetResponse.error) {
        console.error('❌ Failed to trigger quota reset:', resetResponse.error);
        actionTaken = 'reset_failed';
      } else {
        console.log('✅ Successfully triggered multi-key quota reset');
        actionTaken = 'reset_triggered';
        resetResults = resetResponse.data;
      }
    }

    // Update system health check
    await supabase.from('system_health_checks').insert({
      check_type: 'youtube_quota_monitor_multi_key',
      status: validKeys.length > 0 ? 'healthy' : 'warning',
      details: {
        totalKeys: apiKeys.length,
        validKeys: validKeys.length,
        invalidKeys: invalidKeys.length,
        keysNeedingReset: keysNeedingReset.length,
        actionTaken,
        quotaResults: quotaResults.map(r => ({
          keyId: r.keyId.substring(0, 8),
          usage: r.usagePercentage,
          valid: r.isValid,
          errors: r.errorCount
        }))
      },
      next_check_at: new Date(Date.now() + 2 * 60 * 60 * 1000) // 2 hours
    });

    // Create performance report
    const healthStatus = validKeys.length === 0 ? 'critical' : 
                        validKeys.length < apiKeys.length * 0.5 ? 'warning' : 'healthy';

    return new Response(
      JSON.stringify({
        success: true,
        healthStatus,
        statistics: {
          totalKeys: apiKeys.length,
          validKeys: validKeys.length,
          invalidKeys: invalidKeys.length,
          averageUsage: quotaResults.reduce((sum, r) => sum + r.usagePercentage, 0) / quotaResults.length,
          keysAtCapacity: keysNeedingReset.length
        },
        actionTaken,
        resetResults,
        recommendations: generateRecommendations(validKeys.length, invalidKeys.length, keysNeedingReset.length),
        quotaDetails: quotaResults
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error: any) {
    console.error('❌ YouTube quota monitoring error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to monitor YouTube quota'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function checkApiKeyQuota(key: YouTubeApiKey): Promise<QuotaCheckResult> {
  const RESET_THRESHOLD_PERCENTAGE = 80;
  
  try {
    // Use a lightweight and valid YouTube API endpoint - most popular videos
    const testUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=1&key=${key.api_key}`;
    
    const response = await fetch(testUrl);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      // Check if it's a quota exceeded error
      if (response.status === 403 && errorData.error?.errors?.[0]?.reason === 'quotaExceeded') {
        return {
          keyId: key.id,
          currentUsage: key.daily_quota_limit,
          dailyLimit: key.daily_quota_limit,
          usagePercentage: 100,
          shouldReset: true,
          isValid: true, // Key is valid but quota exceeded
          errorCount: key.error_count
        };
      } else if (response.status === 401 || 
                 (response.status === 403 && 
                  (errorData.error?.message?.includes('API key not valid') || 
                   errorData.error?.errors?.[0]?.reason === 'forbidden'))) {
        // Invalid API key or authentication error
        return {
          keyId: key.id,
          currentUsage: key.daily_quota_used || 0,
          dailyLimit: key.daily_quota_limit,
          usagePercentage: 0,
          shouldReset: false,
          isValid: false,
          errorCount: key.error_count + 1
        };
      } else {
        // Other errors (400, 500, etc.) - don't mark as invalid, could be temporary
        console.log(`Non-critical error for key ${key.id}: ${response.status} - ${JSON.stringify(errorData)}`);
        return {
          keyId: key.id,
          currentUsage: key.daily_quota_used || 0,
          dailyLimit: key.daily_quota_limit,
          usagePercentage: (key.daily_quota_used || 0) / key.daily_quota_limit * 100,
          shouldReset: false,
          isValid: true, // Don't mark as invalid for non-auth errors
          errorCount: key.error_count // Don't increment error count for non-critical errors
        };
      }
    }

    // API call succeeded - estimate usage based on historical data and error patterns
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Check for recent quota errors for this specific key
    const { data: recentErrors } = await supabase
      .from('processing_events')
      .select('*')
      .eq('event_type', 'youtube_api_error')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours
      .order('created_at', { ascending: false })
      .limit(50);

    // Count quota-related errors in the last 4 hours for this key
    const recentQuotaErrors = recentErrors?.filter(event => 
      (event.event_data?.error?.includes?.('quota') || 
       event.event_data?.error?.includes?.('exceeded')) &&
      event.event_data?.apiKeyId === key.id &&
      new Date(event.created_at) > new Date(Date.now() - 4 * 60 * 60 * 1000)
    ).length || 0;

    // Estimate current usage based on error frequency and time of day
    let estimatedUsagePercentage = key.daily_quota_used ? 
      (key.daily_quota_used / key.daily_quota_limit) * 100 : 0;
    
    // Adjust based on recent errors
    if (recentQuotaErrors > 5) {
      estimatedUsagePercentage = Math.max(estimatedUsagePercentage, 85);
    } else if (recentQuotaErrors > 2) {
      estimatedUsagePercentage = Math.max(estimatedUsagePercentage, 70);
    }

    // Time-based adjustment (usage typically higher during business hours)
    const hour = new Date().getHours();
    if (hour >= 9 && hour <= 18) {
      estimatedUsagePercentage += 10; // Peak hours adjustment
    }

    estimatedUsagePercentage = Math.min(estimatedUsagePercentage, 100);
    const estimatedUsage = Math.floor((estimatedUsagePercentage / 100) * key.daily_quota_limit);
    
    return {
      keyId: key.id,
      currentUsage: estimatedUsage,
      dailyLimit: key.daily_quota_limit,
      usagePercentage: estimatedUsagePercentage,
      shouldReset: estimatedUsagePercentage >= RESET_THRESHOLD_PERCENTAGE,
      isValid: true,
      errorCount: key.error_count
    };

  } catch (error) {
    console.error(`Error checking quota for key ${key.id}:`, error);
    
    return {
      keyId: key.id,
      currentUsage: key.daily_quota_used || 0,
      dailyLimit: key.daily_quota_limit,
      usagePercentage: 0,
      shouldReset: false,
      isValid: false,
      errorCount: key.error_count + 1
    };
  }
}

function generateRecommendations(validKeys: number, invalidKeys: number, keysNeedingReset: number): string[] {
  const recommendations: string[] = [];
  
  if (validKeys === 0) {
    recommendations.push('CRITICAL: No valid YouTube API keys available. Add new keys immediately.');
  } else if (validKeys < 2) {
    recommendations.push('Add more YouTube API keys for better redundancy and higher quota limits.');
  }
  
  if (invalidKeys > 0) {
    recommendations.push(`Review and replace ${invalidKeys} invalid API keys.`);
  }
  
  if (keysNeedingReset > validKeys * 0.5) {
    recommendations.push('Consider adding more API keys to distribute quota usage.');
  }
  
  if (validKeys >= 3) {
    recommendations.push('✅ Good API key redundancy maintained.');
  }
  
  return recommendations;
}