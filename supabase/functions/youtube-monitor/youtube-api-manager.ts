
export class YouTubeApiManager {
  private apiKeys: Array<{id: string, api_key: string, quota_used: number, quota_limit: number}> = [];
  private currentKeyIndex = 0;
  private supabase: any;

  constructor(supabase: any) {
    this.supabase = supabase;
  }

  async initialize() {
    console.log('🔑 Initializing YouTube API Manager...');
    
    // Use smart API selector for better key management
    await this.refreshAvailableKeys();
  }

  private async refreshAvailableKeys() {
    try {
      // Get keys with quota information via smart selector
      const response = await this.supabase.functions.invoke('smart-youtube-api-selector', {
        body: { 
          operation: 'channel_extract', 
          requiredQuota: 1, 
          fallbackCount: 10 // Get all available keys
        }
      });

      if (response.error) {
        console.error('❌ Error from smart API selector:', response.error);
        throw new Error('Failed to get available YouTube API keys');
      }

      const { primaryKey, fallbackKeys } = response.data;
      this.apiKeys = [primaryKey, ...(fallbackKeys || [])].map(key => ({
        id: key.id,
        api_key: key.api_key,
        quota_used: key.daily_quota_limit - key.remainingQuota,
        quota_limit: key.daily_quota_limit || 10000
      }));

      console.log(`✅ Loaded ${this.apiKeys.length} available YouTube API keys`);
      
      if (this.apiKeys.length === 0) {
        throw new Error('No YouTube API keys with available quota. Please add more keys or wait for quota reset.');
      }
    } catch (error) {
      console.error('❌ Error refreshing API keys:', error);
      throw error;
    }
  }

  private getCurrentApiKey(): string {
    if (this.apiKeys.length === 0) {
      throw new Error('No YouTube API keys available');
    }
    return this.apiKeys[this.currentKeyIndex].api_key;
  }

  private getCurrentKeyInfo() {
    if (this.apiKeys.length === 0) {
      throw new Error('No YouTube API keys available');
    }
    return this.apiKeys[this.currentKeyIndex];
  }

  private async rotateToNextKey() {
    const originalIndex = this.currentKeyIndex;
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
    
    // If we've cycled through all keys, refresh the list to get updated quotas
    if (this.currentKeyIndex === 0 && originalIndex > 0) {
      console.log('🔄 Cycled through all keys, refreshing available keys...');
      await this.refreshAvailableKeys();
    } else {
      console.log(`🔄 Rotated to API key ${this.currentKeyIndex + 1}/${this.apiKeys.length}`);
    }
  }

  private async markKeyAsExceeded(keyId: string) {
    try {
      console.log(`⚠️ Marking key ${keyId.substring(0, 8)} as quota exceeded`);
      
      // Update the key's quota usage to mark it as exceeded
      await this.supabase.rpc('increment_api_key_errors', {
        key_id: keyId,
        quota_used: 10000 // Mark as exceeded
      });
        
      // Remove this key from current session
      this.apiKeys = this.apiKeys.filter(k => k.id !== keyId);
      
      // Reset index if needed
      if (this.currentKeyIndex >= this.apiKeys.length) {
        this.currentKeyIndex = 0;
      }
      
      console.log(`🗑️ Removed exceeded key, ${this.apiKeys.length} keys remaining`);
    } catch (error) {
      console.error('❌ Error marking key as exceeded:', error);
    }
  }

  async getChannelDetails(channelId: string) {
    return this.executeWithFailover(async (apiKey, keyInfo) => {
      const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`;
      
      console.log(`📡 Fetching channel details for: ${channelId} using key ${keyInfo.id.substring(0, 8)}`);
      const response = await fetch(url);
      
      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          throw new Error(`QUOTA_EXCEEDED:${response.status}`);
        }
        throw new Error(`YouTube API error: ${response.status}`);
      }
      
      const data = await response.json();
      await this.updateApiKeyUsage(keyInfo.id, 1);
      return data.items?.[0] || null;
    });
  }

  private async executeWithFailover<T>(operation: (apiKey: string, keyInfo: any) => Promise<T>): Promise<T> {
    let lastError: Error | null = null;
    const maxRetries = this.apiKeys.length;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      if (this.apiKeys.length === 0) {
        throw new Error('No YouTube API keys available after failover attempts');
      }
      
      const keyInfo = this.getCurrentKeyInfo();
      const apiKey = keyInfo.api_key;
      
      try {
        const result = await operation(apiKey, keyInfo);
        return result;
      } catch (error: any) {
        lastError = error;
        
        if (error.message.includes('QUOTA_EXCEEDED')) {
          console.warn(`⚠️ API quota exceeded for key ${keyInfo.id.substring(0, 8)}, trying next key...`);
          await this.markKeyAsExceeded(keyInfo.id);
          
          if (this.apiKeys.length === 0) {
            console.log('🔄 No more keys available, attempting to refresh...');
            await this.refreshAvailableKeys();
          }
          
          if (this.apiKeys.length > 0) {
            continue; // Try next key
          }
        }
        
        // For non-quota errors, rotate and try once more
        if (attempt === 0) {
          await this.rotateToNextKey();
          continue;
        }
        
        throw error;
      }
    }
    
    throw lastError || new Error('All YouTube API keys failed');
  }

  async getRecentVideos(channelId: string, lastChecked: string | null, minViews: number = 1000, forceLatest: boolean = false) {
    return this.executeWithFailover(async (apiKey, keyInfo) => {
      console.log(`📺 Fetching recent videos for channel: ${channelId} using key ${keyInfo.id.substring(0, 8)}`);
      console.log(`📅 Last checked: ${lastChecked}, Min views: ${minViews}, Force latest: ${forceLatest}`);
      
      // First, get the channel's uploads playlist ID
      const channelResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${channelId}&key=${apiKey}`
      );
      
      if (!channelResponse.ok) {
        if (channelResponse.status === 403 || channelResponse.status === 429) {
          throw new Error(`QUOTA_EXCEEDED:${channelResponse.status}`);
        }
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
        if (playlistResponse.status === 403 || playlistResponse.status === 429) {
          throw new Error(`QUOTA_EXCEEDED:${playlistResponse.status}`);
        }
        throw new Error(`Failed to fetch playlist items: ${playlistResponse.status}`);
      }
      
      const playlistData = await playlistResponse.json();
      const videoIds = playlistData.items?.map(item => item.snippet.resourceId.videoId) || [];
      
      if (videoIds.length === 0) {
        console.log(`📹 No new videos found for channel ${channelId}`);
        await this.updateApiKeyUsage(keyInfo.id, 2); // 2 API calls used
        return [];
      }
      
      // Get detailed video information including statistics
      const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}&key=${apiKey}`;
      
      console.log(`📊 Fetching video details for ${videoIds.length} videos`);
      const videosResponse = await fetch(videosUrl);
      
      if (!videosResponse.ok) {
        if (videosResponse.status === 403 || videosResponse.status === 429) {
          throw new Error(`QUOTA_EXCEEDED:${videosResponse.status}`);
        }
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
      await this.updateApiKeyUsage(keyInfo.id, 3); // 3 API calls used total
      return filteredVideos;
    });
  }

  async updateApiKeyUsage(keyId: string, quotaUsed: number = 1) {
    try {
      // Use RPC function to increment usage
      const { error } = await this.supabase.rpc('increment_api_key_usage', {
        key_id: keyId,
        quota_increment: quotaUsed
      });

      if (error) {
        console.error('❌ Error updating API key usage:', error);
      } else {
        console.log(`📊 Updated API key ${keyId.substring(0, 8)} usage by ${quotaUsed}`);
      }
    } catch (error) {
      console.error('❌ Error updating API key usage:', error);
    }
  }
}
