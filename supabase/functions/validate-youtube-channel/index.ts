
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { channelId, userId } = await req.json();
    
    if (!channelId) {
      throw new Error('Channel ID is required');
    }

    console.log('🔍 Validating YouTube channel:', channelId);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    let apiKey: string | null = null;

    // First try to get user's YouTube API key if userId is provided
    if (userId) {
      console.log('🔍 Looking for user YouTube API key...');
      const { data: userApiKey, error: keyError } = await supabase
        .from('user_api_keys')
        .select('api_key')
        .eq('user_id', userId)
        .eq('api_provider', 'youtube')
        .eq('is_active', true)
        .maybeSingle();

      if (keyError) {
        console.error('❌ Error fetching user API key:', keyError);
      } else if (userApiKey?.api_key) {
        apiKey = userApiKey.api_key;
        console.log('🔑 Using user YouTube API key:', apiKey.substring(0, 10) + '...');
      } else {
        console.log('⚠️ No user YouTube API key found, will use system key');
      }
    }

    // Fallback to system YouTube API key
    if (!apiKey) {
      apiKey = Deno.env.get('YOUTUBE_API_KEY');
      if (!apiKey) {
        console.error('❌ No YouTube API key available (system or user)');
        return new Response(JSON.stringify({
          success: false,
          error: 'YouTube API key not configured. Please add your YouTube API key in the AI Tools settings.',
          message: 'No API key available'
        }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      console.log(`🔑 Using system YouTube API key: ${apiKey.substring(0, 10)}...`);
    }

    try {
      let actualChannelId = channelId;
      let apiUrl: string;

      // Check if it's already a valid channel ID (starts with UC and 24 chars)
      if (channelId.match(/^UC[a-zA-Z0-9_-]{22}$/)) {
        console.log('✅ Input is already a valid channel ID');
        apiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`;
      } else {
        console.log('🔍 Input appears to be a custom username/handle, searching...');
        // Try to find the channel by custom URL/handle
        apiUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(channelId)}&key=${apiKey}`;
      }
      
      console.log(`🌐 Making request to: ${apiUrl.replace(apiKey, 'HIDDEN_KEY')}`);
      
      const response = await fetch(apiUrl);
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error(`❌ YouTube API failed:`, errorData);
        
        return new Response(JSON.stringify({
          success: false,
          valid: false,
          error: 'YouTube API validation failed',
          message: errorData.error?.message || 'API request failed'
        }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const data = await response.json();
      console.log(`✅ YouTube API response:`, JSON.stringify(data, null, 2));

      let channelData = null;

      if (channelId.match(/^UC[a-zA-Z0-9_-]{22}$/)) {
        // Direct channel ID lookup
        if (!data.items || data.items.length === 0) {
          console.warn(`⚠️ No channel found with ID: ${channelId}`);
          return new Response(JSON.stringify({
            success: false,
            valid: false,
            error: 'Channel not found',
            message: 'The specified channel ID does not exist or is not publicly accessible'
          }), {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }
        channelData = data.items[0];
        actualChannelId = channelData.id;
      } else {
        // Search results - need to find the exact match and get full details
        if (!data.items || data.items.length === 0) {
          console.warn(`⚠️ No channel found for search term: ${channelId}`);
          return new Response(JSON.stringify({
            success: false,
            valid: false,
            error: 'Channel not found',
            message: 'No channel found matching the provided identifier'
          }), {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        // Get the first search result's channel ID
        const searchResult = data.items[0];
        actualChannelId = searchResult.snippet.channelId;
        
        console.log(`🔍 Found channel ID from search: ${actualChannelId}`);
        
        // Now get the full channel details with statistics
        const detailsUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${actualChannelId}&key=${apiKey}`;
        const detailsResponse = await fetch(detailsUrl);
        
        if (!detailsResponse.ok) {
          throw new Error('Failed to fetch channel details');
        }
        
        const detailsData = await detailsResponse.json();
        if (!detailsData.items || detailsData.items.length === 0) {
          throw new Error('Channel details not found');
        }
        
        channelData = detailsData.items[0];
      }

      console.log(`📺 Channel found: ${channelData.snippet.title}`);

      // Return successful validation result with the format expected by frontend
      const result = {
        success: true,
        valid: true,
        channelData: {
          channelId: actualChannelId,
          title: channelData.snippet.title,
          description: channelData.snippet.description || '',
          subscriberCount: parseInt(channelData.statistics?.subscriberCount || '0'),
          viewCount: parseInt(channelData.statistics?.viewCount || '0'),
          videoCount: parseInt(channelData.statistics?.videoCount || '0'),
          thumbnailUrl: channelData.snippet.thumbnails?.default?.url || '',
          publishedAt: channelData.snippet.publishedAt
        },
        message: 'Channel validation successful'
      };

      console.log(`✅ Returning successful validation result for: ${channelData.snippet.title}`);

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });

    } catch (error) {
      console.error(`❌ Error with system API key:`, error);
      return new Response(JSON.stringify({
        success: false,
        error: 'YouTube API request failed',
        details: error.message
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('❌ Channel validation failed:', error);
    return new Response(JSON.stringify({
      success: false,
      valid: false,
      error: error.message,
      message: 'Channel validation failed'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
