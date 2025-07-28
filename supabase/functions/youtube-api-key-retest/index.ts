import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    console.log('🔄 Starting automatic YouTube API key re-testing...');

    // Get failed keys that haven't been tested in the last 30 minutes
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    
    const { data: failedKeys, error: fetchError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'failed')
      .or(`last_checked_at.is.null,last_checked_at.lt.${thirtyMinutesAgo}`);

    if (fetchError) {
      throw new Error(`Failed to fetch failed keys: ${fetchError.message}`);
    }

    if (!failedKeys || failedKeys.length === 0) {
      console.log('ℹ️ No failed keys require re-testing at this time');
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No failed keys require re-testing',
          keysTested: 0 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    console.log(`📝 Found ${failedKeys.length} failed keys to re-test`);

    let recoveredKeys = 0;
    let stillFailedKeys = 0;

    // Re-test each failed key
    for (const key of failedKeys) {
      console.log(`🧪 Re-testing key: ${key.id.slice(0, 8)}...`);
      
      try {
        // Use the recommended YouTube API endpoint for accurate key testing
        const testUrl = `https://www.googleapis.com/youtube/v3/videos?chart=mostPopular&maxResults=1&regionCode=US&key=${key.api_key}`;
        
        const startTime = Date.now();
        const response = await fetch(testUrl);
        const responseTime = Date.now() - startTime;
        const timestamp = new Date().toISOString();
        
        if (response.ok) {
          const data = await response.json();
          
          // Validate response structure
          if (data.items && Array.isArray(data.items)) {
            // Key is now working - mark as active
            const { error: updateError } = await supabase
              .from('platform_api_keys')
              .update({
                status: 'active',
                last_error_at: null,
                last_error: null,
                error_count: 0,
                quota_exceeded: false,
                last_checked_at: timestamp,
                updated_at: timestamp
              })
              .eq('id', key.id);

            if (updateError) {
              console.error(`❌ Failed to update recovered key ${key.id}:`, updateError);
            } else {
              console.log(`✅ Key ${key.id.slice(0, 8)} recovered - marked as active`);
              recoveredKeys++;
            }
          }
        } else {
          const errorData = await response.json().catch(() => null);
          let shouldMarkAsFailed = true;
          let errorMessage = `HTTP ${response.status}`;
          let quotaExceeded = false;
          
          // Enhanced error classification following new rules
          if (response.status === 403) {
            if (errorData?.error?.message?.includes('quota') || 
                errorData?.error?.errors?.[0]?.reason === 'quotaExceeded') {
              // Quota exceeded - mark as active but quota exceeded
              shouldMarkAsFailed = false;
              quotaExceeded = true;
              errorMessage = 'Daily quota exceeded';
              
              const { error: updateError } = await supabase
                .from('platform_api_keys')
                .update({
                  status: 'active', // Keep active for quota exceeded
                  quota_exceeded: true,
                  last_error: errorMessage,
                  last_checked_at: timestamp,
                  updated_at: timestamp
                })
                .eq('id', key.id);

              if (updateError) {
                console.error(`❌ Failed to update quota exceeded key ${key.id}:`, updateError);
              } else {
                console.log(`⚠️ Key ${key.id.slice(0, 8)} has quota exceeded - marked as active`);
                recoveredKeys++;
              }
            }
          } else if (response.status === 400) {
            const errorMsg = errorData?.error?.message || '';
            // Don't mark as failed for "No filter selected" errors
            if (errorMsg.includes('No filter selected') || errorMsg.includes('filter')) {
              shouldMarkAsFailed = false;
              errorMessage = 'Filter configuration issue (key is valid)';
              
              const { error: updateError } = await supabase
                .from('platform_api_keys')
                .update({
                  status: 'active', // Key is valid, just a filter issue
                  last_error: errorMessage,
                  last_checked_at: timestamp,
                  updated_at: timestamp
                })
                .eq('id', key.id);

              if (updateError) {
                console.error(`❌ Failed to update filter issue key ${key.id}:`, updateError);
              } else {
                console.log(`✅ Key ${key.id.slice(0, 8)} has filter issue but valid - marked as active`);
                recoveredKeys++;
              }
            }
          }
          
          if (shouldMarkAsFailed) {
            // Still failed - update the last checked time and error count
            const { error: updateError } = await supabase
              .from('platform_api_keys')
              .update({
                status: 'failed',
                last_error_at: timestamp,
                last_error: errorMessage,
                error_count: (key.error_count || 0) + 1,
                quota_exceeded: quotaExceeded,
                last_checked_at: timestamp,
                updated_at: timestamp
              })
              .eq('id', key.id);

            if (updateError) {
              console.error(`❌ Failed to update still-failed key ${key.id}:`, updateError);
            } else {
              console.log(`❌ Key ${key.id.slice(0, 8)} still failed: ${errorMessage}`);
              stillFailedKeys++;
            }
          }
        }
        
        // Add delay between requests to avoid rate limiting
        if (failedKeys.indexOf(key) < failedKeys.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
      } catch (error) {
        console.error(`❌ Network error testing key ${key.id}:`, error);
        
        // Update with network error
        const timestamp = new Date().toISOString();
        const errorMessage = `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`;
        
        const { error: updateError } = await supabase
          .from('platform_api_keys')
          .update({
            status: 'failed',
            last_error_at: timestamp,
            last_error: errorMessage,
            error_count: (key.error_count || 0) + 1,
            quota_exceeded: false,
            last_checked_at: timestamp,
            updated_at: timestamp
          })
          .eq('id', key.id);

        if (updateError) {
          console.error(`❌ Failed to update network error key ${key.id}:`, updateError);
        } else {
          stillFailedKeys++;
        }
      }
    }

    const summary = {
      totalTested: failedKeys.length,
      recovered: recoveredKeys,
      stillFailed: stillFailedKeys
    };

    console.log(`✅ Re-testing complete:`, summary);

    return new Response(
      JSON.stringify({ 
        success: true, 
        summary,
        message: `Re-tested ${failedKeys.length} failed keys: ${recoveredKeys} recovered, ${stillFailedKeys} still failed`
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('❌ YouTube API key re-testing failed:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});