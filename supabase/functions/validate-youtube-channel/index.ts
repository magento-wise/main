
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Function to extract channel ID from various YouTube URL formats
function extractChannelId(input: string): string | null {
  // If it's already a channel ID (starts with UC and is 24 chars)
  if (input.startsWith('UC') && input.length === 24 && /^[a-zA-Z0-9_-]+$/.test(input)) {
    return input;
  }

  // Handle various YouTube URL formats
  const patterns = [
    // Channel ID format: https://www.youtube.com/channel/UC...
    /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
    // Custom URL format: https://www.youtube.com/@username
    /youtube\.com\/@([a-zA-Z0-9_-]+)/,
    // Legacy custom URL: https://www.youtube.com/c/username
    /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
    // Legacy user URL: https://www.youtube.com/user/username
    /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
    // Handle URLs with query parameters
    /youtube\.com\/channel\/([a-zA-Z0-9_-]+)(\?|$)/,
    /youtube\.com\/@([a-zA-Z0-9_-]+)(\?|$)/,
    /youtube\.com\/c\/([a-zA-Z0-9_-]+)(\?|$)/,
    /youtube\.com\/user\/([a-zA-Z0-9_-]+)(\?|$)/,
  ];

  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) {
      const extracted = match[1];
      // If it's already a channel ID, return it
      if (extracted.startsWith('UC') && extracted.length === 24) {
        return extracted;
      }
      // Otherwise, we'll need to resolve it to a channel ID
      return extracted;
    }
  }

  return null;
}

// Function to resolve username/handle to channel ID using YouTube API
async function resolveChannelId(identifier: string, apiKey: string): Promise<string> {
  console.log(`🔍 Resolving identifier to channel ID: ${identifier}`);
  
  // If it's already a channel ID, return it
  if (identifier.startsWith('UC') && identifier.length === 24) {
    return identifier;
  }

  // Try to search for the channel by username/handle
  const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(identifier)}&type=channel&maxResults=1&key=${apiKey}`;
  
  // Use proxy if available, otherwise direct call
  const proxyUrl = `https://your-domain.com/api/youtube/youtube/v3/search?part=snippet&q=${encodeURIComponent(identifier)}&type=channel&maxResults=1&key=${apiKey}`;
  
  let response;
  try {
    // Try proxy first
    console.log('🔄 Trying proxy for YouTube API...');
    response = await fetch(proxyUrl);
  } catch (proxyError) {
    console.log('⚠️ Proxy failed, trying direct call...');
    response = await fetch(searchUrl);
  }
  if (!response.ok) {
    throw new Error(`Failed to search for channel: ${response.status}`);
  }
  
  const data = await response.json();
  if (!data.items || data.items.length === 0) {
    throw new Error(`Channel not found: ${identifier}`);
  }
  
  const channelId = data.items[0].id.channelId;
  console.log(`✅ Resolved ${identifier} to channel ID: ${channelId}`);
  return channelId;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { channelId, channelUrl } = await req.json();
    
    // Accept either channelId or channelUrl
    const input = channelId || channelUrl;
    if (!input) {
      throw new Error('Channel ID or URL is required');
    }

    console.log('🔍 Validating YouTube channel:', input);

    // Extract channel identifier from URL or use direct ID
    const channelIdentifier = extractChannelId(input);
    if (!channelIdentifier) {
      throw new Error('Invalid YouTube channel URL or ID format. Supported formats:\n' +
        '• Channel ID: UC_x5XG1OV2P6uZZ5FSM9Ttw\n' +
        '• Channel URL: https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw\n' +
        '• Handle URL: https://www.youtube.com/@username\n' +
        '• Custom URL: https://www.youtube.com/c/username');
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
      throw new Error('No active YouTube API keys available for validation. Please add your YouTube Data API v3 key in the AI Tools settings (Admin Dashboard > YouTube Management).');
    }

    console.log(`📋 Found ${apiKeys.length} YouTube API keys to try`);

    // Try each API key until we find one that works
    let lastError = null;
    for (const keyData of apiKeys) {
      const apiKey = keyData.api_key;
      console.log('📋 Trying API key (first 10 chars):', apiKey.substring(0, 10) + '...');

      try {
        // Resolve channel identifier to actual channel ID if needed
        let finalChannelId = channelIdentifier;
        if (!channelIdentifier.startsWith('UC') || channelIdentifier.length !== 24) {
          console.log('🔄 Resolving channel identifier to channel ID...');
          finalChannelId = await resolveChannelId(channelIdentifier, apiKey);
        }

        // Validate the resolved channel ID format
        if (!finalChannelId.startsWith('UC') || finalChannelId.length !== 24) {
          throw new Error('Invalid channel ID format. Channel IDs must start with "UC" and be 24 characters long.');
        }

        // Test channel with YouTube API
        const youtubeApiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${finalChannelId}&key=${apiKey}`;
        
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
          apiKeyUsed: apiKey.substring(0, 10) + '...',
          originalInput: input,
          resolvedChannelId: finalChannelId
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
            channelId: finalChannelId,
            title: snippet.title,
            description: snippet.description || '',
            subscriberCount: parseInt(statistics?.subscriberCount || '0'),
            viewCount: parseInt(statistics?.viewCount || '0'),
            videoCount: parseInt(statistics?.videoCount || '0'),
            thumbnailUrl: snippet.thumbnails?.default?.url || '',
            publishedAt: snippet.publishedAt,
            originalInput: input
          },
          message: 'Channel validated successfully'
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

      } catch (apiError) {
        console.error('❌ API key validation failed:', apiError);
        lastError = apiError;
        continue; // Try next key
      }
    }

    // If we get here, all API keys failed
    if (lastError && lastError.message.includes('Invalid API key')) {
      throw new Error('All YouTube API keys are invalid. Please add valid YouTube Data API v3 keys in the AI Tools settings (Admin Dashboard > YouTube Management).');
    } else if (lastError && lastError.message.includes('quota exceeded')) {
      throw new Error('All YouTube API keys have exceeded their daily quota. Please wait until tomorrow or add additional API keys.');
    } else {
      throw lastError || new Error('Channel validation failed. Please check your API keys and try again.');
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
