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

    const { triggerType, reason, keyIds, resetAll = false } = await req.json()

    console.log(`🔄 YouTube Quota Reset triggered`)
    console.log(`📋 Type: ${triggerType}`)
    console.log(`📝 Reason: ${reason}`)
    console.log(`🔑 Key IDs: ${keyIds?.length || 'all keys'}`)

    let whereClause = supabase.from('youtube_api_keys').select('*')
    
    // If specific key IDs provided, reset only those
    if (keyIds && keyIds.length > 0) {
      whereClause = whereClause.in('id', keyIds)
    } else if (!resetAll) {
      // Default: reset keys that are over 80% quota usage or have high error counts
      whereClause = whereClause.or('daily_quota_used.gte.8000,error_count.gte.50')
    }

    // Get keys to reset
    const { data: keysToReset, error: fetchError } = await whereClause.eq('is_active', true)

    if (fetchError) {
      throw new Error(`Failed to fetch keys: ${fetchError.message}`)
    }

    if (!keysToReset || keysToReset.length === 0) {
      console.log('✅ No keys need quota reset')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No keys needed quota reset',
          keysReset: 0,
          details: []
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`🚨 Resetting quota for ${keysToReset.length} keys`)

    // Reset daily quota and error counts for the selected keys
    const resetTime = new Date().toISOString()
    const { data: resetResults, error: resetError } = await supabase
      .from('youtube_api_keys')
      .update({
        daily_quota_used: 0,
        error_count: 0,
        last_reset_at: resetTime,
        updated_at: resetTime
      })
      .in('id', keysToReset.map(key => key.id))
      .select()

    if (resetError) {
      throw new Error(`Failed to reset quotas: ${resetError.message}`)
    }

    // Log the reset action for audit purposes
    console.log(`✅ Successfully reset ${resetResults?.length || 0} keys`)
    
    // Create audit log entries (optional - don't fail if audit_log doesn't exist)
    try {
      for (const key of keysToReset) {
        await supabase.from('audit_log').insert({
          action: 'youtube_quota_reset',
          table_name: 'youtube_api_keys',
          record_id: key.id,
          old_values: {
            daily_quota_used: key.daily_quota_used,
            error_count: key.error_count
          },
          new_values: {
            daily_quota_used: 0,
            error_count: 0,
            reset_trigger: triggerType,
            reset_reason: reason
          }
        })
      }
    } catch (auditError) {
      console.warn('⚠️ Audit logging failed (non-critical):', auditError)
    }

    const resetDetails = keysToReset.map(key => ({
      id: key.id,
      api_key: key.api_key.substring(0, 10) + '...',
      old_quota_used: key.daily_quota_used,
      old_error_count: key.error_count,
      reset_at: resetTime
    }))

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully reset quota for ${keysToReset.length} API keys`,
        keysReset: keysToReset.length,
        triggerType,
        reason,
        resetAt: resetTime,
        details: resetDetails
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ YouTube quota reset error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        details: 'Failed to reset YouTube API key quotas',
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})