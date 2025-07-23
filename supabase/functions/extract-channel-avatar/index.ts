import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🖼️ Extract Channel Avatar function called');
    
    const { channelName, channelId } = await req.json();
    
    if (!channelName && !channelId) {
      throw new Error('Channel name or ID is required');
    }

    console.log(`🔍 Extracting avatar for channel: ${channelName || channelId}`);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get YouTube API key
    const { data: apiKeys, error: apiKeyError } = await supabase
      .from('youtube_api_keys')
      .select('api_key')
      .eq('is_active', true)
      .limit(1);

    if (apiKeyError || !apiKeys || apiKeys.length === 0) {
      throw new Error('No active YouTube API keys found');
    }

    const apiKey = apiKeys[0].api_key;

    // If we have channelId, use it directly; otherwise search by name
    let finalChannelId = channelId;
    
    if (!finalChannelId && channelName) {
      // Search for channel by name
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(channelName)}&type=channel&maxResults=1&key=${apiKey}`;
      
      const searchResponse = await fetch(searchUrl);
      if (!searchResponse.ok) {
        throw new Error(`YouTube search failed: ${searchResponse.status}`);
      }
      
      const searchData = await searchResponse.json();
      if (!searchData.items || searchData.items.length === 0) {
        throw new Error(`Channel not found: ${channelName}`);
      }
      
      finalChannelId = searchData.items[0].id.channelId;
    }

    // Get channel details including avatar
    const channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${finalChannelId}&key=${apiKey}`;
    
    const response = await fetch(channelUrl);
    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.items || data.items.length === 0) {
      throw new Error('Channel not found');
    }

    const channel = data.items[0];
    const avatarUrl = channel.snippet.thumbnails?.default?.url || 
                     channel.snippet.thumbnails?.medium?.url || 
                     channel.snippet.thumbnails?.high?.url;

    console.log(`✅ Successfully extracted avatar for ${channel.snippet.title}`);

    return new Response(JSON.stringify({
      success: true,
      channelId: finalChannelId,
      channelName: channel.snippet.title,
      avatarUrl: avatarUrl,
      description: channel.snippet.description
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ Avatar extraction error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});