import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VideoItem {
  id: string;
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    thumbnails: {
      default: { url: string };
      medium: { url: string };
      high: { url: string };
    };
  };
  statistics: {
    viewCount: string;
    likeCount: string;
    commentCount: string;
  };
  contentDetails: {
    duration: string;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { 
      channel_id, 
      customer_id, 
      time_range_days, 
      channel_name,
      batch_mode = false,
      max_videos_per_batch = 10,
      batch_number = 1,
      user_id // Add user_id parameter
    } = await req.json();

    if (!channel_id || !customer_id || !channel_name) {
      throw new Error('Missing required parameters');
    }

    console.log(`Processing historical videos for channel: ${channel_name} (${channel_id}), batch: ${batch_number}, mode: ${batch_mode ? 'batch' : 'full'}`);

    // Try to get user's YouTube API key first
    let youtubeApiKey: string | null = null;
    
    if (user_id) {
      console.log('🔍 Looking for user YouTube API key...');
      const { data: userApiKey, error: keyError } = await supabaseClient
        .from('youtube_api_keys')
        .select('api_key')
        .eq('user_id', user_id)
        .eq('status', 'active')
        .order('priority', { ascending: true })
        .order('daily_quota_used', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (keyError) {
        console.error('❌ Error fetching user API key:', keyError);
      } else if (userApiKey?.api_key) {
        youtubeApiKey = userApiKey.api_key;
        console.log('🔑 Using user YouTube API key:', youtubeApiKey.substring(0, 10) + '...');
      } else {
        console.log('⚠️ No user YouTube API key found, will use system key');
      }
    }

    // Fallback to system YouTube API key
    if (!youtubeApiKey) {
      youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
      if (!youtubeApiKey) {
        throw new Error('YouTube API key not configured. Please add your YouTube API key in the AI Tools settings.');
      }
      console.log('🔑 Using system YouTube API key:', youtubeApiKey.substring(0, 10) + '...');
    }

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Get existing processed videos to avoid duplicates
    const { data: existingPreviews } = await supabaseClient
      .from('article_previews')
      .select('video_id')
      .eq('channel_name', channel_name);

    const existingVideoIds = new Set(existingPreviews?.map(p => p.video_id) || []);

    // Calculate date filter
    let publishedAfter = '';
    if (time_range_days > 0) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - time_range_days);
      publishedAfter = `&publishedAfter=${cutoffDate.toISOString()}`;
    }

    // Adjust maxResults based on batch mode
    const maxResults = batch_mode ? Math.min(max_videos_per_batch * 2, 50) : 50;

    // Fetch videos from YouTube API
    const apiUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channel_id}&type=video&order=date&maxResults=${maxResults}${publishedAfter}&key=${youtubeApiKey}`;
    console.log(`🔍 YouTube API URL: ${apiUrl.replace(youtubeApiKey, '***API_KEY***')}`);
    
    const videosResponse = await fetch(apiUrl);

    if (!videosResponse.ok) {
      const errorText = await videosResponse.text();
      console.error(`YouTube API error: ${videosResponse.status} - ${errorText}`);
      throw new Error(`YouTube API error: ${videosResponse.status} - ${errorText}`);
    }

    const videosData = await videosResponse.json();
    console.log(`📺 YouTube API response:`, {
      totalResults: videosData.pageInfo?.totalResults || 0,
      resultsPerPage: videosData.pageInfo?.resultsPerPage || 0,
      itemsReceived: videosData.items?.length || 0
    });
    
    const videoItems = videosData.items || [];

    // Filter out already processed videos
    const newVideos = videoItems.filter((video: any) => !existingVideoIds.has(video.id.videoId));

    console.log(`📊 Video filtering results: ${videoItems.length} total, ${newVideos.length} new videos`);

    if (newVideos.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          processed_count: 0,
          total_videos_found: 0,
          message: 'No new videos found to process'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get customer strategy settings and user_id - FIXED: Handle both customer_id and user_id scenarios
    let customer;
    let actualUserId = user_id; // Default to provided user_id

    try {
      // First try to get customer by customer_id (old structure)
      const { data: customerByCustomerId, error: customerError } = await supabaseClient
        .from('customers')
        .select('strategy_settings, brand_settings, user_id')
        .eq('id', customer_id)
        .maybeSingle();

      if (customerByCustomerId) {
        customer = customerByCustomerId;
        actualUserId = customer.user_id || user_id;
        console.log(`✅ Found customer by customer_id: ${customer_id}`);
      } else {
        // Try to get customer by user_id (new structure)
        const { data: customerByUserId, error: userError } = await supabaseClient
          .from('customers')
          .select('strategy_settings, brand_settings, user_id')
          .eq('user_id', user_id)
          .maybeSingle();

        if (customerByUserId) {
          customer = customerByUserId;
          actualUserId = customer.user_id || user_id;
          console.log(`✅ Found customer by user_id: ${user_id}`);
        } else {
          console.log(`⚠️ Customer not found by customer_id: ${customer_id} or user_id: ${user_id}`);
          // Create a minimal customer object with default settings
          customer = {
            strategy_settings: {
              language: 'english',
              contentGoal: 'brandBuilding',
              messageStyle: ['authoritative']
            },
            brand_settings: {},
            user_id: user_id
          };
          actualUserId = user_id;
          console.log(`🔄 Using default customer settings for user_id: ${user_id}`);
        }
      }
    } catch (error) {
      console.error('❌ Error fetching customer data:', error);
      // Fallback to default settings
      customer = {
        strategy_settings: {
          language: 'english',
          contentGoal: 'brandBuilding',
          messageStyle: ['authoritative']
        },
        brand_settings: {},
        user_id: user_id
      };
      actualUserId = user_id;
      console.log(`🔄 Using fallback customer settings for user_id: ${user_id}`);
    }

    if (!actualUserId) {
      throw new Error('No valid user_id found. Please ensure the customer has a user_id or provide user_id in the request.');
    }

    console.log(`👤 Using user_id: ${actualUserId} for processing`);

    // Duration filtering settings
    const durationSettings = {
      minDuration: 8 * 60, // 8 minutes in seconds
      maxDuration: 0, // 0 means no maximum
      excludeShorts: true,
      shortsMaxDuration: 60 // 1 minute for shorts
    };

    // Parse duration from YouTube format (PT4M13S)
    function parseDuration(duration: string): number {
      const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      if (!matches) return 0;
      
      const hours = parseInt(matches[1] || '0', 10);
      const minutes = parseInt(matches[2] || '0', 10);
      const seconds = parseInt(matches[3] || '0', 10);
      
      return hours * 3600 + minutes * 60 + seconds;
    }

    // Apply duration filtering to videos before processing
    const filteredVideos = [];
    const rejectedVideos = [];
    
    for (const video of newVideos) {
      // Get video details to check duration
      const videoId = video.id.videoId;
      const detailsResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoId}&key=${youtubeApiKey}`
      );
      
      if (detailsResponse.ok) {
        const detailsData = await detailsResponse.json();
        const videoDetails = detailsData.items?.[0];
        
        if (videoDetails) {
          const duration = videoDetails.contentDetails.duration;
          const durationInSeconds = parseDuration(duration);
          const durationMinutes = Math.floor(durationInSeconds / 60);
          const durationSeconds = durationInSeconds % 60;
          const durationDisplay = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;
          
          // Apply duration filtering logic
          if (durationSettings.excludeShorts && durationInSeconds < durationSettings.shortsMaxDuration) {
            // Exclude YouTube Shorts entirely if the setting is enabled
            rejectedVideos.push({
              title: video.snippet.title,
              duration: durationDisplay,
              reason: `YouTube Shorts are excluded from processing (exclude shorts setting enabled)`
            });
            console.log(`🚫 REJECTED: YouTube Short "${video.snippet.title}" (${durationDisplay}) - Shorts excluded from processing`);
          } else if (durationInSeconds >= durationSettings.minDuration) {
            // Check maximum duration limit (if configured)
            if (durationSettings.maxDuration > 0 && durationInSeconds > durationSettings.maxDuration) {
              rejectedVideos.push({
                title: video.snippet.title,
                duration: durationDisplay,
                reason: `Video exceeds maximum duration limit of ${Math.floor(durationSettings.maxDuration / 60)} minutes`
              });
              console.log(`🚫 REJECTED: "${video.snippet.title}" (${durationDisplay}) - Exceeds maximum duration limit`);
            } else {
              filteredVideos.push(video);
              console.log(`✅ APPROVED: "${video.snippet.title}" (${durationDisplay}) - Meets duration requirements`);
            }
          } else if (!durationSettings.excludeShorts && durationInSeconds < durationSettings.shortsMaxDuration) {
            rejectedVideos.push({
              title: video.snippet.title,
              duration: durationDisplay,
              reason: `YouTube Shorts cannot be converted to articles - please select a regular video (under ${durationSettings.shortsMaxDuration}s detected)`
            });
            console.log(`🚫 REJECTED: YouTube Short "${video.snippet.title}" (${durationDisplay}) - Shorts cannot be converted to articles`);
          } else {
            rejectedVideos.push({
              title: video.snippet.title,
              duration: durationDisplay,
              reason: `Video too short - minimum duration is ${Math.floor(durationSettings.minDuration / 60)} minutes`
            });
            console.log(`🚫 REJECTED: "${video.snippet.title}" (${durationDisplay}) - Below minimum duration`);
          }
        } else {
          // If we can't get video details, skip it
          rejectedVideos.push({
            title: video.snippet.title,
            duration: 'Unknown',
            reason: 'Could not retrieve video details for duration check'
          });
          console.log(`🚫 REJECTED: "${video.snippet.title}" - Could not retrieve video details`);
        }
      } else {
        // If API call fails, skip it
        rejectedVideos.push({
          title: video.snippet.title,
          duration: 'Unknown',
          reason: 'API error retrieving video details'
        });
        console.log(`🚫 REJECTED: "${video.snippet.title}" - API error retrieving video details`);
      }
    }

    console.log(`📊 Duration filtering results: ${filteredVideos.length} approved, ${rejectedVideos.length} rejected`);
    
    if (rejectedVideos.length > 0) {
      console.log(`🚫 Rejected videos:`, rejectedVideos);
    }

    if (filteredVideos.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          processed_count: 0,
          total_videos_found: newVideos.length,
          filtered_out: rejectedVideos.length,
          message: 'No videos passed duration filtering criteria',
          rejected_videos: rejectedVideos
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // In batch mode, limit the number of videos to process
    const videosToProcess = batch_mode ? filteredVideos.slice(0, max_videos_per_batch) : filteredVideos;
    
    console.log(`Processing ${videosToProcess.length} new videos (batch ${batch_number})`);

    // Get detailed video information for the videos we're going to process
    const videoIds = videosToProcess.map((video: any) => video.id.videoId).join(',');
    const detailsResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${videoIds}&key=${youtubeApiKey}`
    );

    if (!detailsResponse.ok) {
      throw new Error(`YouTube API error fetching details: ${detailsResponse.status}`);
    }

    const detailsData = await detailsResponse.json();
    const videoDetails = detailsData.items || [];

    const strategyContext = customer?.strategy_settings 
      ? JSON.stringify(customer.strategy_settings) 
      : 'Focus on creating valuable, authoritative content';
    
    // Extract language setting from strategy settings
    const language = customer?.strategy_settings?.language || 'English';
    
    // Normalize language to proper case for consistent AI processing
    const normalizeLanguage = (lang: string): string => {
      const langMap: { [key: string]: string } = {
        'english': 'English',
        'hebrew': 'Hebrew',
        'spanish': 'Spanish',
        'french': 'French',
        'german': 'German',
        'italian': 'Italian',
        'portuguese': 'Portuguese',
        'russian': 'Russian',
        'chinese': 'Chinese',
        'japanese': 'Japanese',
        'korean': 'Korean',
        'arabic': 'Arabic',
        'hindi': 'Hindi',
        'dutch': 'Dutch',
        'swedish': 'Swedish',
        'norwegian': 'Norwegian',
        'danish': 'Danish',
        'finnish': 'Finnish',
        'polish': 'Polish',
        'czech': 'Czech',
        'hungarian': 'Hungarian',
        'romanian': 'Romanian',
        'bulgarian': 'Bulgarian',
        'croatian': 'Croatian',
        'serbian': 'Serbian',
        'slovak': 'Slovak',
        'slovenian': 'Slovenian',
        'estonian': 'Estonian',
        'latvian': 'Latvian',
        'lithuanian': 'Lithuanian',
        'greek': 'Greek',
        'turkish': 'Turkish',
        'ukrainian': 'Ukrainian',
        'belarusian': 'Belarusian',
        'moldovan': 'Moldovan',
        'georgian': 'Georgian',
        'armenian': 'Armenian',
        'azerbaijani': 'Azerbaijani',
        'kazakh': 'Kazakh',
        'uzbek': 'Uzbek',
        'kyrgyz': 'Kyrgyz',
        'tajik': 'Tajik',
        'turkmen': 'Turkmen',
        'mongolian': 'Mongolian',
        'vietnamese': 'Vietnamese',
        'thai': 'Thai',
        'lao': 'Lao',
        'cambodian': 'Cambodian',
        'burmese': 'Burmese',
        'malay': 'Malay',
        'indonesian': 'Indonesian',
        'filipino': 'Filipino',
        'tamil': 'Tamil',
        'telugu': 'Telugu',
        'kannada': 'Kannada',
        'malayalam': 'Malayalam',
        'bengali': 'Bengali',
        'urdu': 'Urdu',
        'punjabi': 'Punjabi',
        'gujarati': 'Gujarati',
        'marathi': 'Marathi',
        'odia': 'Odia',
        'assamese': 'Assamese',
        'manipuri': 'Manipuri',
        'konkani': 'Konkani',
        'sanskrit': 'Sanskrit',
        'sinhala': 'Sinhala',
        'nepali': 'Nepali',
        'dzongkha': 'Dzongkha',
        'tibetan': 'Tibetan',
        'myanmar': 'Myanmar',
        'khmer': 'Khmer'
      };
      return langMap[lang.toLowerCase()] || lang;
    };

    const normalizedLanguage = normalizeLanguage(language);

    // Process each video
    const processedPreviews = [];

    for (const video of videoDetails) {
      try {
        console.log(`Processing video: ${video.snippet.title}`);

        // Create preview prompt
        const previewPrompt = `Analyze this YouTube video and create an article preview in ${normalizedLanguage}.

Video Information:
- Title: ${video.snippet.title}
- Description: ${video.snippet.description?.substring(0, 500) || 'No description available'}
- Channel: ${channel_name}
- Duration: ${video.contentDetails?.duration || 'Unknown'}
- Views: ${video.statistics?.viewCount || 'Unknown'}
- Likes: ${video.statistics?.likeCount || 'Unknown'}

Strategy Context: ${strategyContext}

Please provide a JSON response with the following structure:
{
  "suggested_title": "SEO-optimized article title",
  "summary": "2-3 sentence summary of the video content",
  "strategic_value": "How this content provides value to the target audience",
  "strategic_fit": "How this content aligns with the overall content strategy"
}

Write all content in ${normalizedLanguage}.`;

        // Generate preview using OpenAI
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { 
                role: 'system', 
                content: `You are an expert content strategist. Always respond with valid JSON only. Write all text content in ${normalizedLanguage}.`
              },
              { 
                role: 'user', 
                content: previewPrompt
              }
            ],
            temperature: 0.7,
            max_tokens: 1000,
          }),
        });

        if (!response.ok) {
          console.error(`OpenAI API error for video ${video.id}: ${response.status}`);
          continue;
        }

        const aiResponse = await response.json();
        const content = aiResponse.choices[0].message.content;

        // Parse the JSON response
        let previewData;
        try {
          previewData = JSON.parse(content);
        } catch (parseError) {
          console.error(`Failed to parse AI response for video ${video.id}:`, content);
          // Fallback to basic preview
          previewData = {
            suggested_title: video.snippet.title,
            summary: video.snippet.description?.substring(0, 200) + '...',
            strategic_value: 'Relevant content for your audience based on channel focus',
            strategic_fit: 'Aligns with your content strategy'
          };
        }

        // Insert article preview - FIXED: Handle both user_id and customer_id scenarios
        const insertData: any = {
          user_id: actualUserId,
          video_id: video.id,
          channel_name: channel_name,
          video_title: video.snippet.title,
          video_url: `https://www.youtube.com/watch?v=${video.id}`,
          video_duration: video.contentDetails?.duration || 'N/A',
          suggested_title: previewData.suggested_title,
          summary: previewData.summary,
          strategic_value: previewData.strategic_value,
          strategic_fit: previewData.strategic_fit,
          status: 'pending'
        };

        // Add customer_id only if the column exists (before migration)
        // This will be removed after the migration is applied
        try {
          insertData.customer_id = customer_id;
        } catch (error) {
          console.log('⚠️ customer_id column not available, using user_id only');
        }

        const { data: preview, error: previewError } = await supabaseClient
          .from('article_previews')
          .insert(insertData)
          .select()
          .single();

        if (previewError) {
          console.error(`Error inserting preview for video ${video.id}:`, previewError);
          console.error('Preview data that failed:', {
            user_id: actualUserId,
            customer_id: customer_id,
            video_id: video.id,
            channel_name: channel_name,
            status: 'pending'
          });
          continue;
        }

        processedPreviews.push(preview);
        console.log(`Successfully created preview for: ${previewData.suggested_title}`);

        // Intelligent delay to respect API rate limits and prevent system overload
        // Longer delay for larger batches and more videos processed
        const baseDelay = 1500; // Base 1.5 seconds
        const batchSizeMultiplier = Math.max(1, Math.floor(videosToProcess.length / 5)); // Extra delay for larger batches
        const videoDelay = baseDelay + (batchSizeMultiplier * 500); // Additional 500ms per 5 videos
        
        await new Promise(resolve => setTimeout(resolve, videoDelay));
        
        console.log(`Applied ${videoDelay}ms delay after processing video ${video.id}`);

      } catch (error) {
        console.error(`Error processing video ${video.id}:`, error);
        continue;
      }
    }

    // Update channel's last processed date
    await supabaseClient
      .from('youtube_channels')
      .update({ 
        last_processed_at: new Date().toISOString(),
        processed_videos_count: (processedPreviews.length)
      })
      .eq('channel_id', channel_id)
      .eq('customer_id', customer_id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        processed_count: processedPreviews.length,
        total_videos_found: newVideos.length,
        previews: processedPreviews 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in process-historical-videos function:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'An unexpected error occurred',
        success: false 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});