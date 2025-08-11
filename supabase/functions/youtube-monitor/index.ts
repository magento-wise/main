import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';
import { TranscriptExtractor } from './transcript-extractor.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// YouTube API Manager
class YouTubeApiManager {
  private supabase: any;

  constructor(supabase: any) {
    this.supabase = supabase;
  }

  async getApiKey(): Promise<string> {
    console.log('🔑 Getting YouTube API key from database...');
    
    try {
      // Try to get API key from youtube_api_keys table
      const { data: apiKeys, error } = await this.supabase
        .from('youtube_api_keys')
        .select('api_key, status, daily_quota_used, daily_quota_limit')
        .eq('status', 'active')
        .order('priority', { ascending: true })
        .order('daily_quota_used', { ascending: true })
      .limit(1)
      .single();

      if (error || !apiKeys) {
        console.log('🔍 Trying platform_api_keys table...');
        
        // Fallback to platform_api_keys table
        const { data: platformKeys, error: platformError } = await this.supabase
          .from('platform_api_keys')
          .select('api_key, status, daily_quota_used, daily_quota_limit')
          .eq('provider', 'youtube')
          .eq('status', 'active')
          .order('priority', { ascending: true })
          .order('daily_quota_used', { ascending: true })
          .limit(1)
          .single();

        if (platformError || !platformKeys) {
          throw new Error('No active YouTube API key found in database');
        }

        console.log('✅ Found API key in platform_api_keys');
        return platformKeys.api_key;
      }

      console.log('✅ Found API key in youtube_api_keys');
      return apiKeys.api_key;
    } catch (error) {
      console.error('❌ Error getting YouTube API key:', error);
      throw new Error('Failed to get YouTube API key from database');
    }
  }

  async getRecentVideos(channelId: string, maxResults: number = 5) {
    console.log(`🎥 Getting recent videos for channel: ${channelId}`);
    
    try {
      const apiKey = await this.getApiKey();
      
      // Get channel's upload playlist ID
      const channelResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${channelId}&key=${apiKey}`
      );

      if (!channelResponse.ok) {
        const errorData = await channelResponse.json();
        console.error('❌ Channel API error:', errorData);
        throw new Error(`Failed to get channel details: ${channelResponse.status} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const channelData = await channelResponse.json();
      
      if (!channelData.items || channelData.items.length === 0) {
        throw new Error('Channel not found');
      }

      const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;
      console.log(`📋 Uploads playlist ID: ${uploadsPlaylistId}`);

      // Get videos from uploads playlist
      const videosResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${apiKey}`
      );

      if (!videosResponse.ok) {
        const errorData = await videosResponse.json();
        console.error('❌ Playlist API error:', errorData);
        throw new Error(`Failed to get playlist videos: ${videosResponse.status} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const videosData = await videosResponse.json();
      const videos = videosData.items || [];

      console.log(`📊 Found ${videos.length} videos in playlist`);

      // Get detailed video information
      const videoIds = videos.map(video => video.snippet.resourceId.videoId);
      const detailedVideos = [];

      for (const videoId of videoIds) {
        try {
          const videoResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${videoId}&key=${apiKey}`
          );

          if (!videoResponse.ok) {
            console.warn(`⚠️ Failed to get video details for ${videoId}: ${videoResponse.status}`);
            continue;
          }

          const videoData = await videoResponse.json();
          
          if (!videoData.items || videoData.items.length === 0) {
            continue;
          }

          const videoInfo = videoData.items[0];
          const viewCount = parseInt(videoInfo.statistics.viewCount || '0');
          
          // Only include videos with sufficient views
          if (viewCount >= 1000) {
            detailedVideos.push({
              video_id: videoInfo.id,
              title: videoInfo.snippet.title,
              description: videoInfo.snippet.description,
              published_at: videoInfo.snippet.publishedAt,
              duration: videoInfo.contentDetails.duration,
              views: viewCount,
              thumbnail_url: videoInfo.snippet.thumbnails?.high?.url || videoInfo.snippet.thumbnails?.medium?.url
            });
          }
        } catch (videoError) {
          console.error(`❌ Error processing video ${videoId}:`, videoError);
          continue;
        }
      }

      console.log(`✅ Found ${detailedVideos.length} videos meeting criteria`);
      return detailedVideos;

    } catch (error) {
      console.error('❌ Error getting recent videos:', error);
      throw error;
    }
  }
}

// AI Content Generator
class AIContentGenerator {
  private customer: any;
  private transcriptExtractor: TranscriptExtractor;

  constructor(customer: any, transcriptExtractor: TranscriptExtractor) {
    this.customer = customer;
    this.transcriptExtractor = transcriptExtractor;
  }

  async generateArticlePreview(videoData: any, channelName: string): Promise<any> {
    console.log(` Generating article preview for video: ${videoData.title}`);
    console.log(` Using language: ${this.customer.strategy_settings?.language || 'English'}`);

    // Extract real transcript for the video
    const transcript = await this.transcriptExtractor.extractTranscript(videoData.video_id, this.customer.id);
    
    // Create a more detailed article preview with language awareness and real transcript
    const suggestedTitle = this.generateSuggestedTitle(videoData.title, channelName);
    const summary = this.generateSummary(transcript || videoData.description, videoData.title);
    const strategicValue = this.assessStrategicValue(videoData.views, videoData.published_at);

    return {
      suggested_title: suggestedTitle,
      summary: summary,
      strategic_value: strategicValue,
      content_type: 'article',
      target_audience: 'general',
      key_points: this.extractKeyPoints(transcript || videoData.description),
      seo_keywords: this.extractSEOKeywords(videoData.title, transcript || videoData.description),
      transcript: transcript // Include transcript for future use
    };
  }

  private generateSuggestedTitle(videoTitle: string, channelName: string): string {
    // Clean up video title and make it article-friendly
    let title = videoTitle
      .replace(/\[.*?\]/g, '') // Remove brackets
      .replace(/\(.*?\)/g, '') // Remove parentheses
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .trim();

    // Add channel context if title is too generic
    if (title.length < 20) {
      title = `${title} - Insights from ${channelName}`;
    }

    return `Complete Guide: ${title}`;
  }

  private generateSummary(content: string, title: string): string {
    // Create a summary from transcript or video description
    const cleanContent = content
      .replace(/\n/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Take first 300 characters for transcript, 200 for description
    const maxLength = content.length > 1000 ? 300 : 200; // If it's a transcript, use more characters
    const summary = cleanContent.length > maxLength 
      ? cleanContent.substring(0, maxLength) + '...'
      : cleanContent;

    return summary || `Comprehensive guide based on the video: ${title}`;
  }

  private assessStrategicValue(views: number, publishedAt: string): string {
    const daysSincePublished = Math.floor((Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24));
    
    if (views > 100000 && daysSincePublished < 7) {
      return 'Very High - Trending content with high engagement';
    } else if (views > 50000) {
      return 'High - Popular content with good engagement';
    } else if (views > 10000) {
      return 'Medium - Decent engagement potential';
    } else {
      return 'Low - Limited engagement potential';
    }
  }

  private extractKeyPoints(content: string): string[] {
    // Extract key points from transcript or description
    if (content.length > 1000) {
      // This is likely a transcript - extract key sentences
      const sentences = content.split(/[.!?]+/).filter(sentence => sentence.trim().length > 20);
      const keyPoints = sentences
        .slice(0, 5) // Take first 5 sentences
        .map(sentence => sentence.trim())
        .filter(sentence => sentence.length > 20 && sentence.length < 200);

      return keyPoints.length > 0 ? keyPoints : ['Content analysis pending'];
    } else {
      // This is likely a description - extract lines
      const lines = content.split('\n').filter(line => line.trim().length > 0);
      const keyPoints = lines
        .slice(0, 5) // Take first 5 lines
        .map(line => line.trim())
        .filter(line => line.length > 10 && line.length < 200);

      return keyPoints.length > 0 ? keyPoints : ['Content analysis pending'];
    }
  }

  private extractSEOKeywords(title: string, description: string): string[] {
    // Simple keyword extraction
    const text = `${title} ${description}`.toLowerCase();
    const words = text.split(/\s+/);
    const keywordCounts: { [key: string]: number } = {};

    // Count word frequency (excluding common words)
    const commonWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them'];
    
    words.forEach(word => {
      const cleanWord = word.replace(/[^\w]/g, '');
      if (cleanWord.length > 3 && !commonWords.includes(cleanWord)) {
        keywordCounts[cleanWord] = (keywordCounts[cleanWord] || 0) + 1;
      }
    });

    // Return top 5 keywords
    return Object.entries(keywordCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('🔍 YouTube monitor started for user:', user.email);

    // Get customer data with strategy settings (including language)
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*, strategy_settings')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      throw new Error('Customer not found');
    }

    console.log(`🎯 Customer language setting: ${customer.strategy_settings?.language || 'English'}`);

    // Initialize YouTube API Manager
    const apiManager = new YouTubeApiManager(supabase);

    // Initialize Transcript Extractor
    const transcriptExtractor = new TranscriptExtractor(apiManager, supabase);

    // Initialize AI Content Generator with customer data and transcript extractor
    const aiGenerator = new AIContentGenerator(customer, transcriptExtractor);

    // Get user's channels
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('user_id', user.id)
      .eq('active_status', true)
      .limit(3); // Process only 3 channels to avoid quota issues

    if (channelsError) {
      throw new Error(`Failed to fetch channels: ${channelsError.message}`);
    }

  if (!channels || channels.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        message: 'No active channels found',
        channelsProcessed: 0,
        previewsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`📺 Found ${channels.length} active channels for processing`);

    let totalPreviewsCreated = 0;

    // Process each channel
    for (const channel of channels) {
      try {
        console.log(` Processing channel: ${channel.channel_name}`);
        
        // Get recent videos from YouTube API
        const videos = await apiManager.getRecentVideos(channel.channel_id, 3);
        
        // Process each video
        for (const video of videos) {
          try {
            // Check if article preview already exists for this video
            const { data: existingPreview } = await supabase
              .from('article_previews')
              .select('id')
              .eq('video_id', video.video_id)
              .eq('user_id', user.id)
              .single();

            if (existingPreview) {
              console.log(`⏭️ Skipping video ${video.video_id} - preview already exists`);
              continue;
            }

            // Generate article preview using AI with customer language settings
            const previewData = await aiGenerator.generateArticlePreview(video, channel.channel_name);

            // Create article preview in database
            const { data: preview, error: previewError } = await supabase
              .from('article_previews')
              .insert({
                user_id: user.id,
                video_id: video.video_id,
                channel_name: channel.channel_name,
                video_title: video.title,
                suggested_title: previewData.suggested_title,
                summary: previewData.summary,
                strategic_value: previewData.strategic_value,
                status: 'pending', // This creates "New Suggestions"
                youtube_upload_date: video.published_at,
                youtube_view_count: video.views,
                youtube_thumbnail_url: video.thumbnail_url
              })
              .select()
              .single();

            if (previewError) {
              console.error(`❌ Error creating preview for video ${video.video_id}:`, previewError);
              continue;
            }

            console.log(`✅ Created article preview for video: ${video.title}`);
            totalPreviewsCreated++;

          } catch (videoError) {
            console.error(`❌ Error processing video ${video.video_id}:`, videoError);
            continue;
          }
        }

        // Update channel last checked time
        await supabase
          .from('youtube_channels')
          .update({
            last_checked_at: new Date().toISOString(),
            monitoring_status: 'active',
            last_monitoring_error: null
          })
          .eq('id', channel.id);

        console.log(`✅ Processed channel: ${channel.channel_name} - created ${videos.length} previews`);
        
      } catch (channelError) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError);
        
        // Update channel with error status
        await supabase
          .from('youtube_channels')
          .update({
            monitoring_status: 'error',
            last_monitoring_error: channelError.message,
            last_checked_at: new Date().toISOString()
          })
          .eq('id', channel.id);
      }
    }

    console.log(`✅ YouTube monitor complete. Created ${totalPreviewsCreated} new article previews.`);

    return new Response(JSON.stringify({
      success: true,
      message: `YouTube monitoring completed successfully - created ${totalPreviewsCreated} new suggestions`,
      channelsProcessed: channels.length,
      previewsCreated: totalPreviewsCreated,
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