
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { channelId } = await req.json();
    
    if (!channelId) {
      throw new Error('Channel ID is required');
    }

    console.log('🔍 Validating YouTube channel:', channelId);

    // Validate channel ID format
    if (!channelId.startsWith('UC') || channelId.length !== 24) {
      throw new Error('Invalid channel ID format. Channel IDs must start with "UC" and be 24 characters long.');
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get available YouTube API key
    const { data: apiKeys, error: apiKeyError } = await supabase
      .from('youtube_api_keys')
      .select('api_key')
      .eq('is_active', true)
      .order('error_count', { ascending: true })
      .limit(1);

    if (apiKeyError || !apiKeys || apiKeys.length === 0) {
      throw new Error('No active YouTube API keys available for validation');
    }

    const apiKey = apiKeys[0].api_key;

    // Test channel with YouTube API
    const youtubeApiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`;
    
    console.log('📡 Making YouTube API request...');
    const response = await fetch(youtubeApiUrl);
    
    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('YouTube API quota exceeded or invalid API key');
      } else if (response.status === 404) {
        throw new Error('Channel not found');
      } else {
        throw new Error(`YouTube API error: ${response.status}`);
      }
    }

    const data = await response.json();

    if (!data.items || data.items.length === 0) {
      throw new Error('Channel not found or is not accessible');
    }

    const channelData = data.items[0];
    const snippet = channelData.snippet;
    const statistics = channelData.statistics;

    // Validate channel is not private/restricted
    if (!snippet.title || snippet.title.trim() === '') {
      throw new Error('Channel appears to be private or restricted');
    }

    console.log('✅ Channel validation successful:', {
      title: snippet.title,
      subscriberCount: statistics?.subscriberCount || 0
    });

    return new Response(JSON.stringify({
      success: true,
      valid: true,
      channelData: {
        channelId: channelId,
        title: snippet.title,
        description: snippet.description || '',
        subscriberCount: parseInt(statistics?.subscriberCount || '0'),
        viewCount: parseInt(statistics?.viewCount || '0'),
        videoCount: parseInt(statistics?.videoCount || '0'),
        thumbnailUrl: snippet.thumbnails?.default?.url || '',
        publishedAt: snippet.publishedAt
      },
      message: 'Channel validated successfully'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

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
