import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  console.log('🏥 Starting API key recovery process...');

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get all "failed" YouTube API keys that might have been wrongly marked
    const { data: failedKeys, error: fetchError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'failed');

    if (fetchError) {
      throw new Error(`Failed to fetch failed API keys: ${fetchError.message}`);
    }

    if (!failedKeys || failedKeys.length === 0) {
      console.log('No failed YouTube API keys found');
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No failed keys to recover',
          recovered: 0,
          tested: 0
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${failedKeys.length} failed YouTube API keys to test`);

    let recoveredCount = 0;
    let testedCount = 0;
    const recoveryResults = [];

    // Test each failed key with improved logic
    for (const key of failedKeys) {
      testedCount++;
      console.log(`Testing key ${key.id.substring(0, 8)}... (${testedCount}/${failedKeys.length})`);
      
      try {
        const testResult = await testYouTubeApiKey(key.api_key);
        
        if (testResult.shouldRecover) {
          // Recover the key
          await supabase
            .from('platform_api_keys')
            .update({ 
              status: 'active',
              error_count: 0,
              last_error_at: null,
              notes: `Recovered from false failure: ${testResult.message}`,
              rotation_status: 'in_use',
              updated_at: new Date().toISOString()
            })
            .eq('id', key.id);
            
          recoveredCount++;
          console.log(`✅ Recovered key ${key.id.substring(0, 8)}: ${testResult.message}`);
          
          recoveryResults.push({
            keyId: key.id.substring(0, 8),
            action: 'recovered',
            reason: testResult.message,
            originalError: key.notes || 'Unknown error'
          });
        } else {
          console.log(`❌ Key ${key.id.substring(0, 8)} remains failed: ${testResult.message}`);
          
          // Update the notes with the real error
          await supabase
            .from('platform_api_keys')
            .update({ 
              notes: `Confirmed failure: ${testResult.message}`,
              updated_at: new Date().toISOString()
            })
            .eq('id', key.id);
            
          recoveryResults.push({
            keyId: key.id.substring(0, 8),
            action: 'confirmed_failed',
            reason: testResult.message,
            originalError: key.notes || 'Unknown error'
          });
        }
      } catch (error) {
        console.error(`Error testing key ${key.id}:`, error);
        recoveryResults.push({
          keyId: key.id.substring(0, 8),
          action: 'test_error',
          reason: error.message,
          originalError: key.notes || 'Unknown error'
        });
      }
    }

    // Log the recovery operation
    await supabase
      .from('system_health_checks')
      .insert({
        check_type: 'api_key_recovery',
        status: recoveredCount > 0 ? 'healthy' : 'warning',
        details: {
          total_tested: testedCount,
          recovered: recoveredCount,
          confirmed_failed: testedCount - recoveredCount,
          recovery_results: recoveryResults
        },
        recommendations: recoveredCount > 0 
          ? [`Successfully recovered ${recoveredCount} API keys from false failures`]
          : ['All failed keys were confirmed as genuinely failed']
      });

    console.log(`🏥 Recovery completed: ${recoveredCount}/${testedCount} keys recovered`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `API key recovery completed`,
        statistics: {
          tested: testedCount,
          recovered: recoveredCount,
          confirmed_failed: testedCount - recoveredCount
        },
        details: recoveryResults
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ API key recovery error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function testYouTubeApiKey(apiKey: string): Promise<{ shouldRecover: boolean; message: string }> {
  try {
    // Use a proper YouTube API endpoint - most popular videos
    const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=1&key=${apiKey}`, {
      method: 'GET',
    });

    const data = await response.json();

    if (response.ok) {
      // Check if we got valid data back
      if (data?.items && Array.isArray(data.items)) {
        return { 
          shouldRecover: true, 
          message: 'API key is valid and working perfectly' 
        };
      } else {
        return { 
          shouldRecover: true, 
          message: 'API key is valid but returned unexpected data format' 
        };
      }
    }

    const status = response.status;
    const errorMessage = data?.error?.message || 'Unknown error';
    
    console.log(`YouTube API recovery test failed with status ${status}: ${errorMessage}`);

    // Classify the error
    if (status === 401) {
      return { 
        shouldRecover: false, 
        message: `Authentication failed: Invalid API key - ${errorMessage}` 
      };
    }

    if (status === 403) {
      // YouTube Data API is not enabled
      if (errorMessage.includes('disabled') || errorMessage.includes('not been used')) {
        return { 
          shouldRecover: false, 
          message: `YouTube Data API v3 is not enabled for this project: ${errorMessage}` 
        };
      }
      
      // Referer restrictions
      if (errorMessage.includes('referer') || errorMessage.includes('blocked')) {
        return { 
          shouldRecover: false, 
          message: `API key access is restricted: ${errorMessage}` 
        };
      }
      
      // Quota exceeded - key is valid but temporarily limited
      if (errorMessage.includes('quota')) {
        return { 
          shouldRecover: true, 
          message: 'API key valid but quota exceeded (will reset)' 
        };
      }
      
      // Other 403 errors - be conservative
      return { 
        shouldRecover: false, 
        message: `Access forbidden: ${errorMessage}` 
      };
    }

    if (status === 400) {
      // Bad request - don't recover as this indicates a real API issue
      return { 
        shouldRecover: false, 
        message: `Bad request error: ${errorMessage}` 
      };
    }

    // For other errors (5xx, etc.), be conservative and don't recover
    return { 
      shouldRecover: false, 
      message: `API test failed: ${status} - ${errorMessage}` 
    };

  } catch (error) {
    // Network errors - don't recover to be safe
    console.error('YouTube API recovery test error:', error);
    return { 
      shouldRecover: false, 
      message: `Network error during test: ${error.message}` 
    };
  }
}
