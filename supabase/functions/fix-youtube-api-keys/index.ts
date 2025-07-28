import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface YouTubeKeyFix {
  id: string;
  api_key: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_error_at?: string;
  last_error?: string;
  rotation_status?: string;
  quota_exceeded?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('🔧 Starting YouTube API key fix process...');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Step 1: Get all YouTube API keys
    const { data: allKeys, error: fetchError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .order('created_at', { ascending: false });

    if (fetchError) {
      console.error('❌ Error fetching YouTube API keys:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch API keys' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`📊 Found ${allKeys?.length || 0} YouTube API keys`);

    const fixes = [];
    const newKeys = [];

    // Step 2: Test each key and fix issues
    for (const key of allKeys || []) {
      console.log(`🔍 Testing key: ${key.id.substring(0, 8)}...`);
      
      try {
        // Test the key using the recommended endpoint
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?chart=mostPopular&maxResults=1&regionCode=US&key=${key.api_key}`,
          { method: 'GET' }
        );

        const data = await response.json();
        let needsFix = false;
        let fixReason = '';

        if (response.ok) {
          // Key is working - reset error count and status
          if (key.error_count > 0 || key.status !== 'active') {
            needsFix = true;
            fixReason = 'Reset error count and status for working key';
          }
        } else {
          const errorMessage = data?.error?.message || 'Unknown error';
          
          if (response.status === 403) {
            if (errorMessage.includes('quota') || 
                errorMessage.includes('quotaExceeded') ||
                data?.error?.errors?.[0]?.reason === 'quotaExceeded') {
              // Quota exceeded - mark properly but don't disable
              needsFix = true;
              fixReason = 'Mark as quota exceeded but keep active';
            } else if (errorMessage.includes('disabled') || errorMessage.includes('not been used')) {
              // API not enabled - mark as failed
              needsFix = true;
              fixReason = 'YouTube Data API v3 not enabled';
            }
          } else if (response.status === 401) {
            // Invalid key - mark as failed
            needsFix = true;
            fixReason = 'Invalid API key';
          } else if (response.status === 400) {
            // Parameter issues - don't mark as failed
            if (!errorMessage.includes('No filter selected') && 
                !errorMessage.includes('filter') && 
                !errorMessage.includes('parameter')) {
              needsFix = true;
              fixReason = 'Configuration issue';
            }
          }
        }

        if (needsFix) {
          const fixData: Partial<YouTubeKeyFix> = {
            updated_at: new Date().toISOString()
          };

          if (response.ok) {
            // Working key - reset errors
            fixData.status = 'active';
            fixData.error_count = 0;
            fixData.last_error_at = null;
            fixData.last_error = null;
            fixData.rotation_status = 'in_use';
            fixData.quota_exceeded = false;
          } else if (response.status === 403 && fixReason.includes('quota')) {
            // Quota exceeded - mark properly
            fixData.status = 'quota_exceeded';
            fixData.daily_quota_used = key.daily_quota_limit;
            fixData.rotation_status = 'excluded';
            fixData.quota_exceeded = true;
            fixData.last_error = 'Daily quota exceeded';
            fixData.last_error_at = new Date().toISOString();
          } else {
            // Failed key
            fixData.status = 'failed';
            fixData.rotation_status = 'excluded';
            fixData.last_error = fixReason;
            fixData.last_error_at = new Date().toISOString();
          }

          fixes.push({
            id: key.id,
            ...fixData,
            fixReason
          });
        }

      } catch (error) {
        console.error(`❌ Error testing key ${key.id}:`, error);
        // Network errors - don't mark as failed
      }
    }

    // Step 3: Apply fixes
    console.log(`🔧 Applying ${fixes.length} fixes...`);
    for (const fix of fixes) {
      const { error: updateError } = await supabase
        .from('platform_api_keys')
        .update(fix)
        .eq('id', fix.id);

      if (updateError) {
        console.error(`❌ Error fixing key ${fix.id}:`, updateError);
      } else {
        console.log(`✅ Fixed key ${fix.id}: ${fix.fixReason}`);
      }
    }

    // Step 4: Check if we need to activate new keys
    const { data: activeKeys } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'active');

    if (!activeKeys || activeKeys.length === 0) {
      console.log('⚠️ No active YouTube API keys found - checking for new keys to activate');
      
      // Look for keys that might be disabled but could be activated
      const { data: potentialKeys } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .in('status', ['disabled', 'error'])
        .order('created_at', { ascending: false });

      for (const key of potentialKeys || []) {
        console.log(`🔄 Attempting to reactivate key: ${key.id.substring(0, 8)}`);
        
        // Test the key
        try {
          const response = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?chart=mostPopular&maxResults=1&regionCode=US&key=${key.api_key}`,
            { method: 'GET' }
          );

          if (response.ok) {
            // Key is working - activate it
            const { error: activateError } = await supabase
              .from('platform_api_keys')
              .update({
                status: 'active',
                error_count: 0,
                last_error_at: null,
                last_error: null,
                rotation_status: 'in_use',
                quota_exceeded: false,
                updated_at: new Date().toISOString()
              })
              .eq('id', key.id);

            if (!activateError) {
              console.log(`✅ Reactivated key: ${key.id.substring(0, 8)}`);
              newKeys.push(key.id);
            }
          }
        } catch (error) {
          console.log(`❌ Failed to reactivate key ${key.id}:`, error);
        }
      }
    }

    // Step 5: Summary
    const summary = {
      totalKeys: allKeys?.length || 0,
      fixesApplied: fixes.length,
      newKeysActivated: newKeys.length,
      activeKeys: activeKeys?.length || 0,
      fixes: fixes.map(f => ({
        id: f.id.substring(0, 8),
        reason: f.fixReason,
        newStatus: f.status
      })),
      newKeys: newKeys.map(id => id.substring(0, 8))
    };

    console.log('📊 Fix summary:', summary);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Fixed ${fixes.length} keys, activated ${newKeys.length} new keys`,
        summary
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('❌ YouTube API key fix failed:', error);
    return new Response(
      JSON.stringify({ 
        error: 'YouTube API key fix failed', 
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
}); 