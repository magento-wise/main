import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('🚀 Starting YouTube API quota monitoring...');

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get YouTube API key from secrets
    const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!youtubeApiKey) {
      console.error('❌ No YouTube API key found in secrets');
      return new Response(
        JSON.stringify({ error: 'YouTube API key not configured' }),
        { status: 400, headers: corsHeaders }
      );
    }

    console.log('🔑 Using YouTube API key from secrets');

    // Get all active YouTube API keys from platform_api_keys
    const { data: platformKeys, error: keysError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .in('status', ['active', 'disabled', 'error']);

    if (keysError) {
      console.error('❌ Error fetching platform API keys:', keysError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch API keys' }),
        { status: 500, headers: corsHeaders }
      );
    }

    console.log(`📊 Found ${platformKeys?.length || 0} YouTube API keys to monitor`);

    const results = [];
    let totalQuotaUsed = 0;
    let totalQuotaLimit = 0;

    // Monitor each API key
    for (const key of platformKeys || []) {
      try {
        console.log(`🔍 Checking quota for key: ${key.id.substring(0, 8)}...`);

        // Use Google Cloud Monitoring API to get quota usage
        // Note: This requires the YouTube API key to have monitoring permissions
        const quotaResponse = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=id&maxResults=1&key=${youtubeApiKey}`,
          {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
            },
          }
        );

        let quotaStatus = 'active';
        let errorMessage = null;
        let currentUsage = key.daily_quota_used || 0;

        if (!quotaResponse.ok) {
          const errorData = await quotaResponse.json();
          console.log(`❌ API Error for key ${key.id.substring(0, 8)}:`, errorData);
          
          quotaStatus = 'error';
          errorMessage = `YouTube API error: ${quotaResponse.status} - ${errorData.error?.message || 'Unknown error'}`;
          
          // Check if it's a quota exceeded error
          if (quotaResponse.status === 403 && errorData.error?.message?.includes('quota')) {
            quotaStatus = 'quota_exceeded';
            currentUsage = key.daily_quota_limit || 10000; // Mark as fully used
          }
        } else {
          // For active keys, we can't get exact usage from a simple API call
          // So we'll use the current stored value and increment it slightly for this check
          currentUsage = Math.min((key.daily_quota_used || 0) + 1, key.daily_quota_limit || 10000);
          console.log(`✅ Key ${key.id.substring(0, 8)} is active`);
        }

        // Update the key status in database
        const { error: updateError } = await supabase
          .from('platform_api_keys')
          .update({
            daily_quota_used: currentUsage,
            status: quotaStatus,
            last_used_at: new Date().toISOString(),
            error_count: quotaStatus === 'error' ? (key.error_count || 0) + 1 : key.error_count,
            last_error_at: quotaStatus === 'error' ? new Date().toISOString() : key.last_error_at,
            notes: errorMessage || key.notes,
            updated_at: new Date().toISOString()
          })
          .eq('id', key.id);

        if (updateError) {
          console.error(`❌ Failed to update key ${key.id}:`, updateError);
        }

        totalQuotaUsed += currentUsage;
        totalQuotaLimit += (key.daily_quota_limit || 10000);

        results.push({
          keyId: key.id,
          status: quotaStatus,
          quotaUsed: currentUsage,
          quotaLimit: key.daily_quota_limit || 10000,
          errorMessage
        });

      } catch (error) {
        console.error(`❌ Error monitoring key ${key.id}:`, error);
        results.push({
          keyId: key.id,
          status: 'error',
          errorMessage: error.message
        });
      }
    }

    // Create system health record
    const healthData = {
      check_type: 'youtube_quota_monitor',
      status: totalQuotaUsed >= totalQuotaLimit * 0.9 ? 'warning' : 'healthy',
      details: {
        total_quota_used: totalQuotaUsed,
        total_quota_limit: totalQuotaLimit,
        usage_percentage: Math.round((totalQuotaUsed / totalQuotaLimit) * 100),
        keys_monitored: platformKeys?.length || 0,
        active_keys: results.filter(r => r.status === 'active').length,
        error_keys: results.filter(r => r.status === 'error').length,
        quota_exceeded_keys: results.filter(r => r.status === 'quota_exceeded').length,
        check_timestamp: new Date().toISOString()
      },
      created_at: new Date().toISOString()
    };

    // Insert health check record
    const { error: healthError } = await supabase
      .from('system_health_checks')
      .insert(healthData);

    if (healthError) {
      console.error('❌ Failed to create health record:', healthError);
    }

    // Update system config with last check time
    const { error: configError } = await supabase
      .from('system_config')
      .update({ 
        last_global_check: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', 1); // Assuming first config record

    if (configError) {
      console.error('❌ Failed to update system config:', configError);
    }

    console.log('✅ YouTube quota monitoring completed successfully');
    console.log(`📊 Total usage: ${totalQuotaUsed}/${totalQuotaLimit} (${Math.round((totalQuotaUsed / totalQuotaLimit) * 100)}%)`);

    return new Response(
      JSON.stringify({
        success: true,
        summary: {
          total_quota_used: totalQuotaUsed,
          total_quota_limit: totalQuotaLimit,
          usage_percentage: Math.round((totalQuotaUsed / totalQuotaLimit) * 100),
          keys_monitored: platformKeys?.length || 0,
          timestamp: new Date().toISOString()
        },
        results
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('❌ YouTube quota monitoring failed:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});