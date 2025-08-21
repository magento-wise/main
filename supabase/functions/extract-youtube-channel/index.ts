import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface YouTubeChannelResponse {
  items: Array<{
    id: string;
    snippet: {
      title: string;
      description: string;
      thumbnails: {
        default: { url: string };
        medium: { url: string };
        high: { url: string };
      };
    };
    statistics: {
      subscriberCount: string;
      videoCount: string;
      viewCount: string;
    };
  }>;
}

function extractChannelId(url: string): string | null {
  // Handle different YouTube URL formats
  const patterns = [
    /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/@([a-zA-Z0-9_-]+)/,
    /youtu\.be\/channel\/([a-zA-Z0-9_-]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  
  return null;
}

async function getChannelData(channelId: string, apiKey: string): Promise<any> {
  const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`YouTube API error: ${response.status} ${response.statusText}`);
  }
  
  const data: YouTubeChannelResponse = await response.json();
  
  if (!data.items || data.items.length === 0) {
    throw new Error('Channel not found');
  }
  
  return data.items[0];
}

async function downloadAndStoreAvatar(
  avatarUrl: string,
  channelId: string,
  supabase: any
): Promise<string | null> {
  try {
    // Download the image
    const imageResponse = await fetch(avatarUrl);
    if (!imageResponse.ok) {
      throw new Error(`Failed to download avatar: ${imageResponse.status}`);
    }
    
    const imageBuffer = await imageResponse.arrayBuffer();
    const filename = `${channelId}.jpg`;
    
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('channel-avatars')
      .upload(filename, imageBuffer, {
        contentType: 'image/jpeg',
        upsert: true // Replace if exists
      });
    
    if (error) {
      console.error('Storage upload error:', error);
      return null;
    }
    
    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from('channel-avatars')
      .getPublicUrl(filename);
    
    return publicUrlData.publicUrl;
  } catch (error) {
    console.error('Error storing avatar:', error);
    return null;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!youtubeApiKey) {
      throw new Error('YouTube API key not configured');
    }

    // Parse request body with better error handling
    let requestBody;
    try {
      requestBody = await req.json();
      console.log('📝 Request body received:', requestBody);
    } catch (parseError) {
      console.error('❌ Error parsing request body:', parseError);
      return new Response(JSON.stringify({
        success: false,
        error: 'Invalid request body - must be valid JSON'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { channelUrl, batchMode = false } = requestBody;

    if (batchMode) {
      // Batch processing mode - process all channels without avatars
      console.log('🔄 Starting batch avatar extraction...');
      
      const { data: channels, error: fetchError } = await supabaseClient
        .from('youtube_channels')
        .select('id, channel_id, channel_url, avatar_url')
        .is('avatar_url', null);

      if (fetchError) {
        throw new Error(`Database error: ${fetchError.message}`);
      }

      const results = [];
      for (const channel of channels || []) {
        try {
          const channelData = await getChannelData(channel.channel_id, youtubeApiKey);
          const avatarUrl = channelData.snippet.thumbnails.high?.url || 
                           channelData.snippet.thumbnails.medium?.url || 
                           channelData.snippet.thumbnails.default?.url;

          let storedAvatarUrl = null;
          if (avatarUrl) {
            storedAvatarUrl = await downloadAndStoreAvatar(avatarUrl, channel.channel_id, supabaseClient);
          }

          // Update channel with extracted data
          const { error: updateError } = await supabaseClient
            .from('youtube_channels')
            .update({
              avatar_url: storedAvatarUrl || avatarUrl,
              channel_title: channelData.snippet.title,
              channel_description: channelData.snippet.description,
              subscriber_count: parseInt(channelData.statistics.subscriberCount || '0'),
              video_count: parseInt(channelData.statistics.videoCount || '0'),
              avatar_extracted_at: new Date().toISOString()
            })
            .eq('id', channel.id);

          if (updateError) {
            console.error(`Error updating channel ${channel.id}:`, updateError);
            results.push({ channelId: channel.id, success: false, error: updateError.message });
          } else {
            results.push({ channelId: channel.id, success: true });
          }

          // Rate limiting - wait 100ms between requests
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          console.error(`Error processing channel ${channel.id}:`, error);
          results.push({ channelId: channel.id, success: false, error: error.message });
        }
      }

      return new Response(JSON.stringify({
        success: true,
        processed: results.length,
        results
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Single channel processing mode
    if (!channelUrl) {
      console.error('❌ No channelUrl provided in request');
      return new Response(JSON.stringify({
        success: false,
        error: 'Channel URL is required'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log('🔍 Extracting channel data for:', channelUrl);

    let channelId = extractChannelId(channelUrl);
    
    if (!channelId) {
      console.error('❌ Could not extract channel ID from URL:', channelUrl);
      return new Response(JSON.stringify({
        success: false,
        error: 'Could not extract channel ID from URL'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Get channel data from YouTube API
    const channelData = await getChannelData(channelId, youtubeApiKey);
    
    // Get the best quality thumbnail
    const avatarUrl = channelData.snippet.thumbnails.high?.url || 
                     channelData.snippet.thumbnails.medium?.url || 
                     channelData.snippet.thumbnails.default?.url;

    // Download and store avatar
    let storedAvatarUrl = null;
    if (avatarUrl) {
      storedAvatarUrl = await downloadAndStoreAvatar(avatarUrl, channelId, supabaseClient);
    }

    const extractedData = {
      channelId,
      channelTitle: channelData.snippet.title,
      channelDescription: channelData.snippet.description,
      avatarUrl: storedAvatarUrl || avatarUrl, // Use stored URL or fallback to original
      subscriberCount: parseInt(channelData.statistics.subscriberCount || '0'),
      videoCount: parseInt(channelData.statistics.videoCount || '0'),
      extractedAt: new Date().toISOString()
    };

    console.log('✅ Channel data extracted successfully:', extractedData);

    return new Response(JSON.stringify({
      success: true,
      data: extractedData
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('❌ Extract YouTube channel error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message || 'Failed to extract channel data',
      details: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});