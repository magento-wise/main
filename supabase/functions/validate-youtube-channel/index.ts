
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

    // Get system YouTube API key
    const apiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!apiKey) {
      console.error('❌ System YouTube API key not configured');
      return new Response(JSON.stringify({
        success: false,
        error: 'YouTube API key not configured'
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`🔑 Using system YouTube API key: ${apiKey.substring(0, 10)}...`);

    try {
      // Test the API key with a simple request
      const testUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${channelId}&key=${apiKey}`;
      console.log(`🌐 Making test request to: ${testUrl.replace(apiKey, 'HIDDEN_KEY')}`);
      
      const response = await fetch(testUrl);
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error(`❌ YouTube API key failed:`, errorData);
        
        return new Response(JSON.stringify({
          success: false,
          error: 'YouTube API validation failed',
          details: errorData
        }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const data = await response.json();
      console.log(`✅ YouTube API response:`, JSON.stringify(data, null, 2));

      if (!data.items || data.items.length === 0) {
        console.warn(`⚠️ No channel found with ID: ${channelId}`);
        return new Response(JSON.stringify({
          success: false,
          error: 'Channel not found or not accessible',
          details: 'The specified channel ID does not exist or is not publicly accessible'
        }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const channelData = data.items[0];
      console.log(`📺 Channel found: ${channelData.snippet.title}`);

      // Return successful validation result
      const result = {
        success: true,
        channel: {
          id: channelData.id,
          title: channelData.snippet.title,
          description: channelData.snippet.description,
          customUrl: channelData.snippet.customUrl || null,
          publishedAt: channelData.snippet.publishedAt,
          thumbnails: channelData.snippet.thumbnails,
          country: channelData.snippet.country || null,
          statistics: channelData.statistics || {}
        },
        apiKeyUsed: `${apiKey.substring(0, 10)}...`,
        message: 'Channel validation successful'
      };

      console.log(`✅ Returning successful validation result`);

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
