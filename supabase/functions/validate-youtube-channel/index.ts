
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

    // Get available YouTube API keys - ONLY those that start with 'AIza' (YouTube format)
    const { data: apiKeys, error: apiKeyError } = await supabase
      .from('youtube_api_keys')
      .select('api_key, error_count')
      .eq('is_active', true)
      .ilike('api_key', 'AIza%') // Only get YouTube API keys that start with AIza
      .order('error_count', { ascending: true })
      .limit(5); // Get multiple keys to try if one fails

    if (apiKeyError) {
      console.error('❌ Database error getting API keys:', apiKeyError);
      throw new Error(`Database error: ${apiKeyError.message}`);
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.error('❌ No active YouTube API keys found (AIza format)');
      throw new Error('No active YouTube API keys available for validation. Please ensure you have valid YouTube Data API v3 keys configured.');
    }

    console.log(`📋 Found ${apiKeys.length} YouTube API keys to try`);

    // Try each API key until we find one that works
    let lastError = null;
    for (const keyData of apiKeys) {
      const apiKey = keyData.api_key;
      console.log('📋 Trying API key (first 10 chars):', apiKey.substring(0, 10) + '...');

      try {
        // Test channel with YouTube API
        const youtubeApiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`;
        
        console.log('📡 Making YouTube API request to:', youtubeApiUrl.replace(apiKey, '[API_KEY_HIDDEN]'));
        const response = await fetch(youtubeApiUrl);
        
        console.log('📡 YouTube API response status:', response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ YouTube API error response:', {
            status: response.status,
            statusText: response.statusText,
            body: errorText
          });

          // Update API key error count for this specific key
          await supabase
            .from('youtube_api_keys')
            .update({ 
              error_count: (keyData.error_count || 0) + 1,
              last_error_at: new Date().toISOString()
            })
            .eq('api_key', apiKey);

          if (response.status === 403) {
            lastError = new Error('YouTube API quota exceeded for this key, trying next key...');
            console.log('⚠️ Quota exceeded for key, trying next...');
            continue; // Try next key
          } else if (response.status === 404) {
            throw new Error('Channel not found or does not exist');
          } else if (response.status === 400) {
            let errorMessage = 'Invalid request to YouTube API';
            try {
              const errorData = JSON.parse(errorText);
              if (errorData.error && errorData.error.message) {
                errorMessage = errorData.error.message;
                if (errorMessage.includes('API key not valid')) {
                  lastError = new Error(`Invalid API key: ${apiKey.substring(0, 10)}..., trying next key...`);
                  console.log('⚠️ Invalid API key, trying next...');
                  continue; // Try next key
                }
              }
            } catch (e) {
              // If we can't parse the error, use the default message
            }
            throw new Error(`YouTube API error: ${errorMessage}`);
          } else {
            lastError = new Error(`YouTube API error: ${response.status} - ${response.statusText}`);
            continue; // Try next key
          }
        }

        const data = await response.json();
        console.log('📡 YouTube API response received:', {
          itemCount: data.items?.length || 0,
          hasItems: !!(data.items && data.items.length > 0)
        });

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
          subscriberCount: statistics?.subscriberCount || 0,
          apiKeyUsed: apiKey.substring(0, 10) + '...'
        });

        // Update successful API key usage
        await supabase
          .from('youtube_api_keys')
          .update({ 
            last_used_at: new Date().toISOString()
          })
          .eq('api_key', apiKey);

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

      } catch (apiError) {
        console.error(`❌ Error with API key ${apiKey.substring(0, 10)}...:`, apiError);
        lastError = apiError;
        continue; // Try next key
      }
    }

    // If we get here, all API keys failed
    throw lastError || new Error('All YouTube API keys failed validation');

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
