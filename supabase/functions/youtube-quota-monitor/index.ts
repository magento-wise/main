import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface QuotaCheckResult {
  currentUsage: number;
  dailyLimit: number;
  usagePercentage: number;
  shouldReset: boolean;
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

    console.log('🔍 Starting YouTube quota monitoring check...');

    // Check YouTube API quota usage
    const quotaResult = await checkYouTubeQuotaUsage();
    
    console.log(`📊 Current quota usage: ${quotaResult.usagePercentage.toFixed(1)}% (${quotaResult.currentUsage}/${quotaResult.dailyLimit})`);

    // If usage is at 80% or higher, trigger reset
    if (quotaResult.shouldReset) {
      console.log(`⚠️ Quota usage at ${quotaResult.usagePercentage.toFixed(1)}% - triggering automatic reset`);
      
      // Call the reset-youtube-quotas function
      const resetResponse = await supabase.functions.invoke('reset-youtube-quotas', {
        body: { 
          triggerType: 'automated',
          reason: `Automated reset triggered at ${quotaResult.usagePercentage.toFixed(1)}% quota usage`
        }
      });

      if (resetResponse.error) {
        console.error('❌ Failed to trigger quota reset:', resetResponse.error);
        throw new Error(`Reset failed: ${resetResponse.error.message}`);
      }

      console.log('✅ Successfully triggered YouTube quota reset');
      
      // Log the automated action
      await supabase.from('processing_events').insert({
        event_type: 'youtube_quota_reset',
        event_data: {
          triggerType: 'automated',
          usagePercentage: quotaResult.usagePercentage,
          currentUsage: quotaResult.currentUsage,
          dailyLimit: quotaResult.dailyLimit,
          timestamp: new Date().toISOString()
        },
        metadata: {
          automated: true,
          quotaThreshold: 80
        }
      });

      return new Response(
        JSON.stringify({
          success: true,
          action: 'reset_triggered',
          quotaInfo: quotaResult,
          message: `Automated quota reset triggered at ${quotaResult.usagePercentage.toFixed(1)}% usage`
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    } else {
      console.log(`✅ Quota usage within limits (${quotaResult.usagePercentage.toFixed(1)}%) - no action needed`);
      
      return new Response(
        JSON.stringify({
          success: true,
          action: 'no_action_needed',
          quotaInfo: quotaResult,
          message: `Quota usage at ${quotaResult.usagePercentage.toFixed(1)}% - within safe limits`
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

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

async function checkYouTubeQuotaUsage(): Promise<QuotaCheckResult> {
  const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
  
  if (!youtubeApiKey) {
    throw new Error('YouTube API key not configured');
  }

  // YouTube Data API v3 has a default quota of 10,000 units per day
  // Most API calls cost 1-100 units depending on the operation
  const DAILY_QUOTA_LIMIT = 10000;
  const RESET_THRESHOLD_PERCENTAGE = 80;

  try {
    // Make a simple API call to check if we're hitting quota limits
    // This is a lightweight call that costs 1 quota unit
    const testUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&maxResults=1&key=${youtubeApiKey}`;
    
    const response = await fetch(testUrl);
    
    if (!response.ok) {
      const errorData = await response.json();
      
      // Check if it's a quota exceeded error
      if (response.status === 403 && errorData.error?.errors?.[0]?.reason === 'quotaExceeded') {
        console.log('🚨 Quota already exceeded - triggering reset');
        return {
          currentUsage: DAILY_QUOTA_LIMIT,
          dailyLimit: DAILY_QUOTA_LIMIT,
          usagePercentage: 100,
          shouldReset: true
        };
      } else {
        throw new Error(`API test failed: ${errorData.error?.message || response.statusText}`);
      }
    }

    // If the API call succeeded, we'll estimate usage based on recent activity
    // This is a simplified approach - in a production system you'd want more sophisticated tracking
    
    // For now, we'll check if we've had recent quota errors in the logs
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Check for recent YouTube API quota errors
    const { data: recentErrors } = await supabase
      .from('processing_events')
      .select('*')
      .eq('event_type', 'youtube_api_error')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours
      .order('created_at', { ascending: false })
      .limit(10);

    // Count quota-related errors in the last hour
    const recentQuotaErrors = recentErrors?.filter(event => 
      event.event_data?.error?.includes?.('quota') || 
      event.event_data?.error?.includes?.('exceeded')
    ).length || 0;

    // Estimate current usage based on error frequency
    // This is a rough heuristic - adjust based on your usage patterns
    let estimatedUsagePercentage = 0;
    
    if (recentQuotaErrors > 5) {
      estimatedUsagePercentage = 85; // High error rate suggests we're near the limit
    } else if (recentQuotaErrors > 2) {
      estimatedUsagePercentage = 70; // Some errors suggest moderate usage
    } else {
      estimatedUsagePercentage = 50; // Low error rate suggests normal usage
    }

    const estimatedUsage = Math.floor((estimatedUsagePercentage / 100) * DAILY_QUOTA_LIMIT);
    
    return {
      currentUsage: estimatedUsage,
      dailyLimit: DAILY_QUOTA_LIMIT,
      usagePercentage: estimatedUsagePercentage,
      shouldReset: estimatedUsagePercentage >= RESET_THRESHOLD_PERCENTAGE
    };

  } catch (error) {
    console.error('Error checking quota usage:', error);
    
    // If we can't check usage, assume we might be near the limit and reset
    return {
      currentUsage: DAILY_QUOTA_LIMIT * 0.85,
      dailyLimit: DAILY_QUOTA_LIMIT,
      usagePercentage: 85,
      shouldReset: true
    };
  }
}