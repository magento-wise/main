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
      batch_number = 1
    } = await req.json();

    if (!channel_id || !customer_id || !channel_name) {
      throw new Error('Missing required parameters');
    }

    console.log(`Processing historical videos for channel: ${channel_name} (${channel_id}), batch: ${batch_number}, mode: ${batch_mode ? 'batch' : 'full'}`);

    const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!youtubeApiKey) {
      throw new Error('YouTube API key not configured');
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
    const videosResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channel_id}&type=video&order=date&maxResults=${maxResults}${publishedAfter}&key=${youtubeApiKey}`
    );

    if (!videosResponse.ok) {
      throw new Error(`YouTube API error: ${videosResponse.status}`);
    }

    const videosData = await videosResponse.json();
    const videoItems = videosData.items || [];

    // Filter out already processed videos
    const newVideos = videoItems.filter((video: any) => !existingVideoIds.has(video.id.videoId));

    if (newVideos.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          processed_count: 0,
          message: 'No new videos to process'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // In batch mode, limit the number of videos to process
    const videosToProcess = batch_mode ? newVideos.slice(0, max_videos_per_batch) : newVideos;
    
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

    // Get customer strategy settings and user_id
    const { data: customer } = await supabaseClient
      .from('customers')
      .select('strategy_settings, brand_settings, user_id')
      .eq('id', customer_id)
      .single();

    const strategyContext = customer?.strategy_settings 
      ? JSON.stringify(customer.strategy_settings) 
      : 'Focus on creating valuable, authoritative content';
    
    const actualUserId = customer?.user_id;

    const processedPreviews = [];

    // Process each video (limited by batch size)
    for (const video of videoDetails) {
      try {
        console.log(`Generating preview for: ${video.snippet.title}`);

        // Create AI prompt for preview generation
        const previewPrompt = `
You are an expert content strategist. Create a compelling article preview based on this YouTube video:

Video Title: ${video.snippet.title}
Channel: ${channel_name}
Description: ${video.snippet.description?.substring(0, 500)}...
Views: ${video.statistics?.viewCount || 'N/A'}
Duration: ${video.contentDetails?.duration || 'N/A'}

Create a strategic article preview with:
1. A compelling suggested title (different from video title)
2. A 2-3 sentence summary of the key insights
3. Strategic value explanation (why this matters for the audience)
4. Strategic fit assessment (how this aligns with content goals)

Content Strategy Context: ${strategyContext}

Respond in this exact JSON format:
{
  "suggested_title": "Your compelling article title here",
  "summary": "2-3 sentence summary of key insights",
  "strategic_value": "Why this content matters for the audience",
  "strategic_fit": "How this aligns with content strategy goals"
}

Generate only the JSON response, no other text.
`;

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
                content: 'You are an expert content strategist. Always respond with valid JSON only.'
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

        // Insert article preview
        const { data: preview, error: previewError } = await supabaseClient
          .from('article_previews')
          .insert({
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
          })
          .select()
          .single();

        if (previewError) {
          console.error(`Error inserting preview for video ${video.id}:`, previewError);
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