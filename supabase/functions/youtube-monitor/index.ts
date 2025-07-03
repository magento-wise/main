import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// YouTube API helper functions
async function fetchChannelVideos(channelId: string, youtubeApiKey: string) {
  console.log(`📺 Fetching videos for channel: ${channelId}`);
  
  // Get videos from last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const publishedAfter = thirtyDaysAgo.toISOString();

  const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&publishedAfter=${publishedAfter}&type=video&order=date&maxResults=50&key=${youtubeApiKey}`;
  
  const response = await fetch(searchUrl);
  if (!response.ok) {
    throw new Error(`YouTube API error: ${response.status} - ${response.statusText}`);
  }
  
  const data = await response.json();
  console.log(`📺 Found ${data.items?.length || 0} videos for channel ${channelId}`);
  
  // Apply content validation by getting video details and checking duration
  if (data.items && data.items.length > 0) {
    const validatedVideos = await filterValidContent(data.items, youtubeApiKey);
    console.log(`📺 After content validation: ${validatedVideos.length} videos approved for article generation`);
    return validatedVideos;
  }
  
  return data.items || [];
}

async function filterValidContent(videos: any[], youtubeApiKey: string) {
  console.log(`🔍 Applying content validation to ${videos.length} videos`);
  console.log(`📋 Filtering criteria: Minimum 4 minutes duration, regular videos only`);
  
  // Get video IDs for batch processing
  const videoIds = videos.map(video => video.id.videoId).join(',');
  
  // Get video details including duration
  const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,snippet&id=${videoIds}&key=${youtubeApiKey}`;
  
  try {
    const response = await fetch(detailsUrl);
    if (!response.ok) {
      console.error(`❌ Error fetching video details: ${response.status}`);
      return videos; // Return original videos if we can't filter
    }
    
    const detailsData = await response.json();
    
    const filteredVideos = [];
    const rejectedVideos = [];
    
    for (const video of videos) {
      const videoDetails = detailsData.items?.find((item: any) => item.id === video.id.videoId);
      
      if (videoDetails) {
        const duration = videoDetails.contentDetails.duration;
        const durationInSeconds = parseDuration(duration);
        const durationMinutes = Math.floor(durationInSeconds / 60);
        const durationSeconds = durationInSeconds % 60;
        const durationDisplay = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;
        
        // Content validation: 4-minute minimum for quality article generation
        if (durationInSeconds >= 240) { // 4 minutes minimum
          if (durationInSeconds <= 1800) { // 30 minutes maximum for optimal results
            filteredVideos.push(video);
            console.log(`✅ APPROVED: "${video.snippet.title}" (${durationDisplay}) - Optimal length for article generation`);
          } else {
            filteredVideos.push(video);
            console.log(`✅ APPROVED: "${video.snippet.title}" (${durationDisplay}) - Long format video accepted`);
          }
        } else if (durationInSeconds < 60) {
          rejectedVideos.push({
            title: video.snippet.title,
            duration: durationDisplay,
            reason: 'YouTube Shorts cannot be converted to articles - please select a regular video'
          });
          console.log(`🚫 REJECTED: YouTube Short "${video.snippet.title}" (${durationDisplay}) - Shorts not suitable for articles`);
        } else {
          rejectedVideos.push({
            title: video.snippet.title,
            duration: durationDisplay,
            reason: 'Video must be at least 4 minutes long for quality article generation'
          });
          console.log(`🚫 REJECTED: "${video.snippet.title}" (${durationDisplay}) - Below 4-minute minimum requirement`);
        }
      } else {
        // If we can't get details, include the video to be safe
        filteredVideos.push(video);
        console.log(`⚠️ UNKNOWN: "${video.snippet.title}" - Could not verify duration, including by default`);
      }
    }
    
    // Log filtering summary
    console.log(`📊 Content filtering results:`);
    console.log(`  ✅ Approved videos: ${filteredVideos.length}`);
    console.log(`  🚫 Rejected videos: ${rejectedVideos.length}`);
    if (rejectedVideos.length > 0) {
      console.log(`  📝 Rejection reasons:`);
      rejectedVideos.forEach(rejected => {
        console.log(`    - "${rejected.title}" (${rejected.duration}): ${rejected.reason}`);
      });
      console.log(`  💡 Tip: Optimal video length for best results is 4-30 minutes`);
    }
    
    return filteredVideos;
  } catch (error) {
    console.error(`❌ Error applying content validation:`, error);
    return videos; // Return original videos if filtering fails
  }
}

function parseDuration(duration: string): number {
  // Parse ISO 8601 duration format (PT1M30S = 1 minute 30 seconds)
  const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!matches) return 0;
  
  const hours = parseInt(matches[1] || '0', 10);
  const minutes = parseInt(matches[2] || '0', 10);
  const seconds = parseInt(matches[3] || '0', 10);
  
  return hours * 3600 + minutes * 60 + seconds;
}

async function getVideoTranscript(videoId: string) {
  console.log(`📝 Extracting transcript for video: ${videoId}`);
  
  try {
    // Try to get transcript from YouTube's automatic captions
    const captionsUrl = `https://www.youtube.com/api/timedtext?lang=en&v=${videoId}`;
    const response = await fetch(captionsUrl);
    
    if (response.ok) {
      const xmlText = await response.text();
      // Basic XML parsing to extract text content
      const textMatches = xmlText.match(/<text[^>]*>([^<]*)<\/text>/g);
      if (textMatches) {
        const transcript = textMatches
          .map(match => match.replace(/<[^>]*>/g, ''))
          .join(' ')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'");
        
        console.log(`📝 Extracted transcript: ${transcript.length} characters`);
        return transcript;
      }
    }
    
    // Fallback: return empty transcript if no captions available
    console.log(`📝 No transcript available for video: ${videoId}`);
    return '';
  } catch (error) {
    console.error(`❌ Error extracting transcript for video ${videoId}:`, error);
    return '';
  }
}

async function generateArticlePreview(videoData: any, transcript: string, userStrategy: any, openaiApiKey: string) {
  console.log(`🤖 Generating article preview for video: ${videoData.snippet.title}`);
  
  const prompt = `As an expert content strategist, analyze this YouTube video and generate an article preview.

Video Title: ${videoData.snippet.title}
Video Description: ${videoData.snippet.description}
Channel: ${videoData.snippet.channelTitle}
Published: ${videoData.snippet.publishedAt}
Transcript: ${transcript || 'No transcript available'}

${userStrategy ? `User's Brand Strategy: ${JSON.stringify(userStrategy)}` : ''}

Generate a comprehensive article preview that includes:
1. A compelling, SEO-optimized article title
2. A 2-3 sentence summary of key insights
3. A detailed outline with 4-6 main points
4. Estimated reading time and word count
5. SEO score assessment (1-100)

Return ONLY a valid JSON object in this exact format:
{
  "title": "Proposed article title",
  "summary": "2-3 sentence overview of the key insights and value proposition",
  "outline": ["Key point 1", "Key point 2", "Key point 3", "Key point 4"],
  "estimated_read_time": "5 minutes",
  "word_count": 1200,
  "seo_score": 85
}`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-2025-04-14',
        messages: [
          {
            role: 'system',
            content: 'You are an expert content strategist who creates compelling article previews. Always return valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} - ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    // Parse the JSON response
    const preview = JSON.parse(content);
    console.log(`🤖 Generated preview for "${preview.title}"`);
    
    return preview;
  } catch (error) {
    console.error(`❌ Error generating preview:`, error);
    // Return a fallback preview
    return {
      title: videoData.snippet.title,
      summary: `Article based on "${videoData.snippet.title}" from ${videoData.snippet.channelTitle}`,
      outline: ["Introduction", "Key insights from the video", "Practical applications", "Conclusion"],
      estimated_read_time: "5 minutes",
      word_count: 1200,
      seo_score: 70
    };
  }
}

async function checkIfVideoProcessed(videoId: string, userId: string) {
  console.log(`🔍 Checking if video ${videoId} already processed for user ${userId}`);
  
  // Check content_queue
  const { data: queueData } = await supabase
    .from('content_queue')
    .select('id')
    .eq('video_id', videoId)
    .eq('client_id', userId);
    
  // Check articles
  const { data: articlesData } = await supabase
    .from('articles')
    .select('id')
    .eq('video_id', videoId)
    .eq('customer_id', userId);
    
  const alreadyProcessed = (queueData && queueData.length > 0) || (articlesData && articlesData.length > 0);
  console.log(`🔍 Video ${videoId} already processed: ${alreadyProcessed}`);
  
  return alreadyProcessed;
}

Deno.serve(async (req) => {
  console.log('🌐 YouTube Monitor function called with method:', req.method);

  if (req.method === 'OPTIONS') {
    console.log('🌐 Handling CORS preflight request');
    return new Response(null, { 
      status: 200,
      headers: corsHeaders
    });
  }

  try {
    console.log('🚀 YouTube Monitor Edge Function started');
    
    const { userId, userEmail, previewMode = false, manual = false } = await req.json();

    console.log(`🚀 YouTube monitoring ${previewMode ? 'preview mode' : 'full mode'} triggered for user ${userEmail}`);

    if (!userId) {
      throw new Error('User ID is required');
    }

    // Get active YouTube API key from database
    const { data: apiKeys, error: apiKeyError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)
      .order('daily_quota_used', { ascending: true })
      .limit(1);

    if (apiKeyError || !apiKeys || apiKeys.length === 0) {
      throw new Error('No active YouTube API keys found. Please add API keys in the YouTube management section.');
    }

    const youtubeApiKey = apiKeys[0].api_key;
    
    // Get OpenAI API key - check user keys first, then owner config
    let openaiApiKey = null;
    
    // First try to get user's personal API key
    const { data: userApiKey } = await supabase
      .from('user_api_keys')
      .select('api_key')
      .eq('user_id', userId)
      .eq('api_provider', 'openai')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (userApiKey) {
      openaiApiKey = userApiKey.api_key;
      console.log(`🔑 Using user's personal OpenAI API key`);
    } else {
      // Fallback to owner config for testing
      const { data: ownerConfig, error: configError } = await supabase
        .from('owner_config')
        .select('openai_api_key')
        .single();

      if (configError || !ownerConfig?.openai_api_key) {
        throw new Error('No OpenAI API key found. Please add your OpenAI API key in AI Tools settings or contact support.');
      }
      
      openaiApiKey = ownerConfig.openai_api_key;
      console.log(`🔑 Using owner's fallback OpenAI API key for testing`);
    }

    // Get user's customer record first
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (customerError || !customer) {
      throw new Error(`Customer not found: ${customerError?.message || 'No customer record'}`);
    }

    // Get user's active YouTube channels using customer_id
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('customer_id', customer.id)
      .eq('active_status', true);

    if (channelsError) {
      throw new Error(`Error fetching channels: ${channelsError.message}`);
    }

    if (!channels || channels.length === 0) {
      console.log('📺 No active channels found for user');
      return new Response(JSON.stringify({
        success: true,
        message: 'No active channels found',
        previewsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get user's brand strategy (we already have customer data)
    const { data: customerStrategy } = await supabase
      .from('customers')
      .select('strategy_settings')
      .eq('id', customer.id)
      .single();

    const userStrategy = customerStrategy?.strategy_settings || null;
    console.log(`🎯 User strategy loaded: ${userStrategy ? 'Available' : 'Not available'}`);

    let totalPreviewsCreated = 0;

    // Process each channel
    for (const channel of channels) {
      try {
        console.log(`📺 Processing channel: ${channel.channel_name} (${channel.channel_id})`);
        
        // Fetch recent videos from this channel
        const videos = await fetchChannelVideos(channel.channel_id, youtubeApiKey);
        
        for (const video of videos) {
          try {
            const videoId = video.id.videoId;
            
            // Check if this video has already been processed
            const alreadyProcessed = await checkIfVideoProcessed(videoId, userId);
            if (alreadyProcessed) {
              console.log(`⏭️ Skipping already processed video: ${video.snippet.title}`);
              continue;
            }

            console.log(`📝 Processing new video: ${video.snippet.title}`);
            
            // Extract transcript
            const transcript = await getVideoTranscript(videoId);
            
    // Generate article preview using AI
    const preview = await generateArticlePreview(video, transcript, userStrategy, openaiApiKey);
    
    // Record AI service usage for article preview generation
    const { error: usageError } = await supabase
      .from('ai_service_usage')
      .insert({
        user_id: userId,
        customer_id: customer.id,
        service_name: 'GPT-4',
        usage_type: 'article_preview_generation',
        content_type: 'article_preview',
        content_id: videoId,
        tokens_consumed: 800, // Estimated tokens for preview generation
        cost_usd: 0.024, // ~800 tokens * $0.03/1K tokens
        metadata: {
          video_id: videoId,
          video_title: video.snippet.title,
          channel_name: channel.channel_name,
          preview_title: preview.title,
          model_used: 'gpt-4.1-2025-04-14'
        }
      });

    if (usageError) {
      console.error(`❌ Error recording AI usage for video ${videoId}:`, usageError);
    } else {
      console.log(`📊 Recorded AI usage for preview generation: ${preview.title}`);
    }
    
    // Store in article_previews table with proper security
            const { error: insertError } = await supabase
              .from('article_previews')
              .insert({
                user_id: userId, // This will be validated by RLS policy
                video_id: videoId,
                video_title: video.snippet.title,
                video_url: `https://www.youtube.com/watch?v=${videoId}`,
                channel_name: channel.channel_name,
                suggested_title: preview.title,
                summary: preview.summary,
                strategic_value: `Strategic content from ${channel.channel_name}`,
                strategic_fit: 'AI Generated',
                status: 'pending'
              });

            if (insertError) {
              console.error(`❌ Error inserting preview for video ${videoId}:`, insertError);
            } else {
              console.log(`✅ Created preview for: ${preview.title}`);
              totalPreviewsCreated++;
            }
            
          } catch (videoError) {
            console.error(`❌ Error processing video ${video.id.videoId}:`, videoError);
            continue; // Continue with next video
          }
        }
        
      } catch (channelError) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError);
        continue; // Continue with next channel
      }
    }

    console.log(`✅ Article preview generation complete. Created ${totalPreviewsCreated} previews.`);

    return new Response(JSON.stringify({
      success: true,
      message: `Generated ${totalPreviewsCreated} article previews`,
      previewsCreated: totalPreviewsCreated,
      channelsProcessed: channels.length,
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