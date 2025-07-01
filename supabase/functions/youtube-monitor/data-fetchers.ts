import { VideoData } from './types.ts';
import { YouTubeApiManager } from './youtube-api-manager.ts';

export async function fetchVideoTranscripts(channelId: string, supabase: any, forceLatest: boolean = false): Promise<VideoData[]> {
  console.log(`🎬 Fetching REAL video data for channel: ${channelId}`);
  
  try {
    // Initialize YouTube API Manager with database API keys
    const apiManager = new YouTubeApiManager(supabase);
    await apiManager.initialize();
    
    // Get channel's last checked time and settings
    const { data: channelData } = await supabase
      .from('youtube_channels')
      .select('last_checked_at, min_views_threshold')
      .eq('channel_id', channelId)
      .single();
    
    const lastChecked = channelData?.last_checked_at || null;
    const minViews = channelData?.min_views_threshold || 1000;
    
    console.log(`📅 Last checked: ${lastChecked}, Min views: ${minViews}`);
    
    // Get recent videos from REAL YouTube API
    const videos = await apiManager.getRecentVideos(channelId, lastChecked, minViews, forceLatest);
    
    if (!videos || videos.length === 0) {
      console.log(`📹 No videos found for channel ${channelId}`);
      return [];
    }
    
    console.log(`📹 Found ${videos.length} videos for processing`);
    
    // Convert YouTube API data to VideoData format
    const videoDataList: VideoData[] = [];
    
    for (const video of videos) {
      try {
        console.log(`🎬 Processing video: ${video.snippet?.title}`);
        
        // Extract transcript using TranscriptExtractor
        const { TranscriptExtractor } = await import('./transcript-extractor.ts');
        const transcriptExtractor = new TranscriptExtractor(apiManager);
        
        const transcript = await transcriptExtractor.extractTranscript(video.id);
        
        if (!transcript || transcript.length < 100) {
          console.log(`⚠️ Skipping video ${video.id} - insufficient content`);
          continue;
        }
        
        const videoData: VideoData = {
          video_id: video.id,
          title: video.snippet?.title || 'Untitled Video',
          channel_name: video.snippet?.channelTitle || 'Unknown Channel',
          transcript: transcript,
          video_url: `https://www.youtube.com/watch?v=${video.id}`,
          views: parseInt(video.statistics?.viewCount || '0'),
          published_at: video.snippet?.publishedAt || new Date().toISOString(),
          duration: video.contentDetails?.duration || 'PT0S'
        };
        
        videoDataList.push(videoData);
        console.log(`✅ Added video: ${videoData.title} (${videoData.views} views)`);
        
      } catch (error) {
        console.error(`❌ Error processing video ${video.id}:`, error);
        continue;
      }
    }
    
    // Update channel's last checked time
    await supabase
      .from('youtube_channels')
      .update({ 
        last_checked_at: new Date().toISOString(),
        last_video_processed: videoDataList.length > 0 ? videoDataList[0].video_id : null
      })
      .eq('channel_id', channelId);
    
    console.log(`🎉 Successfully processed ${videoDataList.length} videos for channel ${channelId}`);
    return videoDataList;
    
  } catch (error) {
    console.error(`❌ Error fetching videos for channel ${channelId}:`, error);
    throw error;
  }
}

export async function getApiKey(customerId: string, supabase: any): Promise<string | null> {
  const { data, error } = await supabase
    .from('api_keys')
    .select('api_key')
    .eq('customer_id', customerId)
    .single();

  if (error) {
    console.error('Error fetching API key:', error);
    return null;
  }

  return data ? data.api_key : null;
}

export async function storeUsage(customerId: string, tokensUsed: number, supabase: any): Promise<void> {
  const { data, error } = await supabase
    .from('api_usage')
    .insert([
      { customer_id: customerId, tokens_used: tokensUsed }
    ]);

  if (error) {
    console.error('Error storing API usage:', error);
  }
}

export async function checkUsageLimit(customerId: string, supabase: any): Promise<boolean> {
  const { data: usage, error: usageError } = await supabase
    .from('api_usage')
    .select('tokens_used')
    .eq('customer_id', customerId);

  if (usageError) {
    console.error('Error fetching API usage:', usageError);
    return false;
  }

  const totalTokensUsed = usage?.reduce((sum, item) => sum + (item.tokens_used || 0), 0) || 0;
  const limit = 100000; // Example limit

  return totalTokensUsed < limit;
}

export async function analyzeWebsite(url: string): Promise<any> {
  try {
    const response = await fetch(`https://api.similarweb.com/v1/website/${url}/estimated-traffic?api_key=YOUR_API_KEY&format=json`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Website analysis error:', error);
    return null;
  }
}
