import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('🔍 YouTube monitor started for user:', user.email);

    // Get user's channels
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true);

    if (channelsError) {
      throw new Error(`Failed to fetch channels: ${channelsError.message}`);
    }

    if (!channels || channels.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        message: 'No active channels found',
        channelsProcessed: 0,
        previewsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`📺 Found ${channels.length} active channels for processing`);

    let totalPreviewsCreated = 0;

    // Simple processing - just update last checked time for now
    for (const channel of channels) {
      try {
        console.log(`📺 Processing channel: ${channel.channel_name}`);
        
        // Update channel last checked time
        await supabase
          .from('youtube_channels')
          .update({
            last_checked_at: new Date().toISOString(),
          })
          .eq('id', channel.id);

        console.log(`✅ Updated channel: ${channel.channel_name}`);
        
      } catch (channelError) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError);
        continue;
      }
    }

    console.log(`✅ YouTube monitor complete. Processed ${channels.length} channels.`);

    return new Response(JSON.stringify({
      success: true,
      message: `Processed ${channels.length} channels`,
      channelsProcessed: channels.length,
      previewsCreated: totalPreviewsCreated,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ YouTube monitor error:', error);
    
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false,
      stack: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});