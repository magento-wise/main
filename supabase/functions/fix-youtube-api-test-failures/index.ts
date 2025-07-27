import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    console.log('🔧 Starting YouTube API test failures fix...')

    // Get all failed YouTube API keys
    const { data: failedKeys, error: keysError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'failed')

    if (keysError) {
      throw new Error(`Failed to fetch keys: ${keysError.message}`)
    }

    console.log(`📊 Found ${failedKeys?.length || 0} failed YouTube keys`)

    let testedCount = 0
    let recoveredCount = 0
    let stillFailedCount = 0
    const results: any[] = []

    if (failedKeys && failedKeys.length > 0) {
      for (const key of failedKeys) {
        testedCount++
        console.log(`🧪 Testing key ${key.id.substring(0, 8)}... (${testedCount}/${failedKeys.length})`)
        
        try {
          // Test the key with the corrected API call
          const testResult = await testYouTubeApiKey(key.api_key)
          
          if (testResult.isValid) {
            // Recover the key
            const { error: updateError } = await supabase
              .from('platform_api_keys')
              .update({ 
                status: 'active',
                error_count: 0,
                last_checked_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('id', key.id)

            if (updateError) {
              console.error(`❌ Failed to update key ${key.id}:`, updateError)
              results.push({
                keyId: key.id.substring(0, 8),
                action: 'update_failed',
                error: updateError.message,
                testResult: testResult.message
              })
            } else {
              recoveredCount++
              console.log(`✅ Recovered key ${key.id.substring(0, 8)}`)
              results.push({
                keyId: key.id.substring(0, 8),
                action: 'recovered',
                testResult: testResult.message
              })
            }
          } else {
            stillFailedCount++
            console.log(`❌ Key ${key.id.substring(0, 8)} still failed: ${testResult.message}`)
            results.push({
              keyId: key.id.substring(0, 8),
              action: 'still_failed',
              testResult: testResult.message
            })
          }
        } catch (error) {
          console.error(`❌ Error testing key ${key.id}:`, error)
          results.push({
            keyId: key.id.substring(0, 8),
            action: 'test_error',
            error: error.message
          })
        }
      }
    }

    const summary = {
      totalProcessed: testedCount,
      recovered: recoveredCount,
      stillFailed: stillFailedCount,
      successRate: testedCount > 0 ? (recoveredCount / testedCount * 100).toFixed(2) + '%' : '0%'
    }

    console.log(`📊 Fix complete: ${JSON.stringify(summary)}`)

    return new Response(
      JSON.stringify({
        success: true,
        summary,
        results,
        message: `Processed ${testedCount} keys: ${recoveredCount} recovered, ${stillFailedCount} still failed`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Fix function error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to fix YouTube API test failures'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})

async function testYouTubeApiKey(apiKey: string): Promise<{ isValid: boolean; message: string }> {
  try {
    // Use the corrected YouTube API endpoint - most popular videos
    const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=1&key=${apiKey}`, {
      method: 'GET',
    })

    const data = await response.json()

    if (response.ok) {
      // Check if we got valid data back
      if (data?.items && Array.isArray(data.items)) {
        return { isValid: true, message: "YouTube API key is valid and working" }
      } else {
        return { isValid: true, message: "YouTube API key is valid but returned unexpected data format" }
      }
    } else {
      const status = response.status
      const errorMessage = data?.error?.message || 'Unknown error'
      
      console.log(`YouTube API test failed with status ${status}: ${errorMessage}`)
      
      // Handle specific error types
      if (status === 403) {
        // Could be quota exceeded, disabled API, or access restricted
        if (errorMessage.includes('quota')) {
          return { isValid: true, message: "YouTube API key is valid but quota exceeded" }
        }
        if (errorMessage.includes('disabled') || errorMessage.includes('not been used')) {
          return { isValid: false, message: `YouTube Data API v3 is not enabled for this project: ${errorMessage}` }
        }
        if (errorMessage.includes('referer') || errorMessage.includes('blocked')) {
          return { isValid: false, message: `YouTube API key access is restricted: ${errorMessage}` }
        }
        return { isValid: false, message: `YouTube API access forbidden: ${errorMessage}` }
      }
      
      if (status === 401) {
        return { isValid: false, message: `YouTube API authentication error - invalid key: ${errorMessage}` }
      }

      if (status === 400) {
        return { isValid: false, message: `YouTube API bad request: ${errorMessage}` }
      }

      // For other errors, mark as failed to be safe
      return { isValid: false, message: `YouTube API test failed: ${status} - ${errorMessage}` }
    }
  } catch (error) {
    console.error('YouTube API test network error:', error)
    return { isValid: false, message: `YouTube API test failed due to network error: ${error.message}` }
  }
}