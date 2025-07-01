
export class YouTubeApiManager {
  private apiKeys: string[] = [];
  private currentKeyIndex = 0;
  private supabase: any;

  constructor(supabase: any) {
    this.supabase = supabase;
  }

  async initialize() {
    console.log('🔑 Initializing YouTube API Manager...');
    
    // Fetch active API keys from database
    const { data: keys, error } = await this.supabase
      .from('youtube_api_keys')
      .select('api_key')
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('❌ Error fetching YouTube API keys:', error);
      throw new Error('Failed to load YouTube API keys');
    }

    if (!keys || keys.length === 0) {
      console.error('❌ No active YouTube API keys found');
      throw new Error('No active YouTube API keys configured. Please add API keys in Admin Dashboard.');
    }

    this.apiKeys = keys.map(k => k.api_key);
    console.log(`✅ Loaded ${this.apiKeys.length} YouTube API keys`);
  }

  private getCurrentApiKey(): string {
    if (this.apiKeys.length === 0) {
      throw new Error('No YouTube API keys available');
    }
    return this.apiKeys[this.currentKeyIndex];
  }

  private rotateToNextKey() {
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
    console.log(`🔄 Rotated to API key ${this.currentKeyIndex + 1}/${this.apiKeys.length}`);
  }

  async getChannelDetails(channelId: string) {
    const apiKey = this.getCurrentApiKey();
    const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`;
    
    try {
      console.log(`📡 Fetching channel details for: ${channelId}`);
      const response = await fetch(url);
      
      if (response.status === 403) {
        console.warn('⚠️ API quota exceeded, rotating to next key');
        this.rotateToNextKey();
        throw new Error('API quota exceeded');
      }
      
      if (!response.ok) {
        throw new Error(`YouTube API error: ${response.status}`);
      }
      
      const data = await response.json();
      return data.items?.[0] || null;
    } catch (error) {
      console.error('❌ Error fetching channel details:', error);
      throw error;
    }
  }

  async getRecentVideos(channelId: string, lastChecked: string | null, minViews: number = 1000, forceLatest: boolean = false) {
    const apiKey = this.getCurrentApiKey();
    
    try {
      console.log(`📺 Fetching recent videos for channel: ${channelId}`);
      console.log(`📅 Last checked: ${lastChecked}, Min views: ${minViews}, Force latest: ${forceLatest}`);
      
      // First, get the channel's uploads playlist ID
      const channelResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${channelId}&key=${apiKey}`
      );
      
      if (!channelResponse.ok) {
        throw new Error(`Failed to fetch channel info: ${channelResponse.status}`);
      }
      
      const channelData = await channelResponse.json();
      const uploadsPlaylistId = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      
      if (!uploadsPlaylistId) {
        console.warn(`⚠️ No uploads playlist found for channel ${channelId}`);
        return [];
      }
      
      // Get recent videos from uploads playlist
      const publishedAfter = forceLatest ? null : lastChecked;
      let playlistUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=10&order=date&key=${apiKey}`;
      
      if (publishedAfter) {
        playlistUrl += `&publishedAfter=${publishedAfter}`;
      }
      
      console.log(`📡 Fetching playlist items from: ${uploadsPlaylistId}`);
      const playlistResponse = await fetch(playlistUrl);
      
      if (!playlistResponse.ok) {
        throw new Error(`Failed to fetch playlist items: ${playlistResponse.status}`);
      }
      
      const playlistData = await playlistResponse.json();
      const videoIds = playlistData.items?.map(item => item.snippet.resourceId.videoId) || [];
      
      if (videoIds.length === 0) {
        console.log(`📹 No new videos found for channel ${channelId}`);
        return [];
      }
      
      // Get detailed video information including statistics
      const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}&key=${apiKey}`;
      
      console.log(`📊 Fetching video details for ${videoIds.length} videos`);
      const videosResponse = await fetch(videosUrl);
      
      if (!videosResponse.ok) {
        throw new Error(`Failed to fetch video details: ${videosResponse.status}`);
      }
      
      const videosData = await videosResponse.json();
      const videos = videosData.items || [];
      
      // Filter by view count
      const filteredVideos = videos.filter(video => {
        const viewCount = parseInt(video.statistics?.viewCount || '0');
        return viewCount >= minViews;
      });
      
      console.log(`✅ Found ${filteredVideos.length} videos meeting criteria (${minViews}+ views)`);
      return filteredVideos;
      
    } catch (error) {
      console.error(`❌ Error fetching videos for channel ${channelId}:`, error);
      throw error;
    }
  }

  async updateApiKeyUsage(apiKey: string, quotaUsed: number = 1) {
    try {
      await this.supabase
        .from('youtube_api_keys')
        .update({
          daily_quota_used: quotaUsed,
          last_used_at: new Date().toISOString()
        })
        .eq('api_key', apiKey);
    } catch (error) {
      console.error('❌ Error updating API key usage:', error);
    }
  }
}
