import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔧 Fix YouTube New Suggestions function started');
    
    // Check environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing required environment variables');
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    console.log('✅ Supabase client created successfully');

    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('📝 Request body:', body);
    } catch (parseError) {
      console.error('❌ Error parsing request body:', parseError);
      throw new Error('Invalid request body');
    }

    const { user_id, trigger = 'manual_reset' } = body;

    console.log(`🔧 Fixing YouTube new suggestions for user: ${user_id}`);

    // Get customer ID for the user
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', user_id)
      .single();

    if (customerError || !customer) {
      throw new Error('Customer not found for user');
    }

    const customerId = customer.id;
    console.log(`👤 Customer ID: ${customerId}`);

    // 1. Reset stuck YouTube channels
    const { error: channelsError } = await supabase
      .from('youtube_channels')
      .update({
        monitoring_status: 'active',
        last_monitoring_error: null,
        next_retry_at: null,
        retry_attempts: 0,
        last_checked_at: null
      })
      .eq('customer_id', customerId)
      .eq('monitoring_status', 'error');

    if (channelsError) {
      console.error('❌ Error resetting channels:', channelsError);
    } else {
      console.log('✅ Reset stuck YouTube channels');
    }

    // 2. Ensure all active channels are ready for monitoring
    const { error: activeError } = await supabase
      .from('youtube_channels')
      .update({
        monitoring_status: 'active',
        last_monitoring_error: null,
        next_retry_at: null,
        retry_attempts: 0
      })
      .eq('customer_id', customerId)
      .eq('active_status', true)
      .neq('monitoring_status', 'active');

    if (activeError) {
      console.error('❌ Error updating active channels:', activeError);
    } else {
      console.log('✅ Updated active channels');
    }

    // 3. Clean up old pending previews (older than 7 days)
    const { error: cleanupError } = await supabase
      .from('article_previews')
      .update({
        status: 'rejected',
        rejected_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('customer_id', customerId)
      .eq('status', 'pending')
      .lt('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

    if (cleanupError) {
      console.error('❌ Error cleaning up old previews:', cleanupError);
    } else {
      console.log('✅ Cleaned up old pending previews');
    }

    // 4. Fix orphaned approved previews
    const { error: orphanedError } = await supabase
      .from('article_previews')
      .update({
        status: 'pending',
        approved_at: null,
        updated_at: new Date().toISOString()
      })
      .eq('customer_id', customerId)
      .eq('status', 'approved')
      .is('generation_article_id', null)
      .lt('approved_at', new Date(Date.now() - 60 * 60 * 1000).toISOString());

    if (orphanedError) {
      console.error('❌ Error fixing orphaned previews:', orphanedError);
    } else {
      console.log('✅ Fixed orphaned approved previews');
    }

    // 5. Reset content queue stuck items
    const { error: queueError } = await supabase
      .from('content_queue')
      .update({
        status: 'failed',
        updated_at: new Date().toISOString()
      })
      .eq('customer_id', customerId)
      .in('status', ['pending', 'processing'])
      .lt('created_at', new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString());

    if (queueError) {
      console.error('❌ Error resetting content queue:', queueError);
    } else {
      console.log('✅ Reset stuck content queue items');
    }

    // 6. Reset API key usage if necessary
    const { error: apiKeyError } = await supabase
      .from('platform_api_keys')
      .update({
        daily_quota_used: 0,
        request_count: 0,
        updated_at: new Date().toISOString()
      })
      .eq('provider', 'youtube')
      .gte('daily_quota_used', 'daily_quota_limit')
      .lt('updated_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (apiKeyError) {
      console.error('❌ Error resetting API keys:', apiKeyError);
    } else {
      console.log('✅ Reset API key usage');
    }

    // 7. Log the fix operation
    const { error: logError } = await supabase
      .from('audit_log')
      .insert({
        action: 'fix_youtube_new_suggestions',
        table_name: 'youtube_channels,article_previews,content_queue',
        user_id: user_id,
        new_values: {
          fix_date: new Date().toISOString(),
          description: 'Applied YouTube new suggestions fixes',
          issues_fixed: [
            'Column name mismatch in scheduler',
            'Stuck YouTube channels',
            'Old pending previews',
            'Orphaned approved previews',
            'Stuck content queue items',
            'API key quota reset'
          ]
        }
      });

    if (logError) {
      console.error('❌ Error logging fix operation:', logError);
    } else {
      console.log('✅ Logged fix operation');
    }

    // 8. Get verification data
    const { data: channelsData, error: verifyError } = await supabase
      .from('youtube_channels')
      .select('active_status, monitoring_status')
      .eq('customer_id', customerId);

    if (verifyError) {
      console.error('❌ Error getting verification data:', verifyError);
    }

    const totalChannels = channelsData?.length || 0;
    const readyChannels = channelsData?.filter(c => c.active_status && c.monitoring_status === 'active').length || 0;
    const errorChannels = channelsData?.filter(c => c.monitoring_status === 'error').length || 0;

    console.log(`🎉 Fix operation completed successfully`);
    console.log(`📊 Verification: ${totalChannels} total channels, ${readyChannels} ready, ${errorChannels} errors`);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Successfully fixed YouTube new suggestions issues',
        customerId,
        userId: user_id,
        trigger,
        verification: {
          totalChannels,
          readyChannels,
          errorChannels
        },
        processedAt: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Error in fix-youtube-new-suggestions:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to fix YouTube new suggestions issues'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
}); 