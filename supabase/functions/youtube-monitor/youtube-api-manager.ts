
export class YouTubeApiManager {
  private apiKeys: Array<{id: string, api_key: string, quota_used: number, quota_limit: number}> = [];
  private currentKeyIndex = 0;
  private supabase: any;
  private rotationService: any;

  constructor(supabase: any) {
    this.supabase = supabase;
    this.initializeRotationService();
  }

  private async initializeRotationService() {
    // Initialize proactive rotation via edge function
    try {
      console.log('🔄 Attempting to initialize rotation service...');
      await this.supabase.functions.invoke('api-rotation-automation', {
        body: { operation: 'get_rotation_status' }
      });
      console.log('✅ Rotation service initialized');
    } catch (error) {
      console.warn('⚠️ Could not initialize rotation service:', error);
      // Don't throw error, just continue without rotation service
    }
  }

  async initialize() {
    console.log('🔑 Initializing YouTube API Manager with proactive rotation...');
    
    try {
      // Get current active key from rotation system
      await this.refreshAvailableKeys();
      
      // Trigger rotation check to ensure optimal key selection
      await this.checkRotationTriggers();
      
      console.log('✅ YouTube API Manager initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing YouTube API Manager:', error);
      throw error;
    }
  }

  private async refreshAvailableKeys() {
    try {
      console.log('🔍 Fetching available YouTube API keys...');
      
      // Use proactive rotation system to get optimal keys
      const { data, error } = await this.supabase
        .from('platform_api_keys')
        .select('id, api_key, daily_quota_used, daily_quota_limit, request_count, last_used_at, status')
        .eq('provider', 'youtube')
        .eq('status', 'active')
        .order('last_rotation_at', { ascending: true, nullsFirst: true })
        .order('daily_quota_used', { ascending: true });

      if (error) {
        console.error('❌ Error loading API keys from rotation system:', error);
        throw new Error(`Failed to get YouTube API keys from rotation system: ${error.message}`);
      }

      // Filter keys with available quota
      const availableKeys = (data || []).filter(key => 
        key.daily_quota_used < key.daily_quota_limit * 0.95 // 95% threshold
      );

      this.apiKeys = availableKeys.map(key => ({
        id: key.id,
        api_key: key.api_key,
        quota_used: key.daily_quota_used || 0,
        quota_limit: key.daily_quota_limit || 10000
      }));

      console.log(`✅ Loaded ${this.apiKeys.length} available YouTube API keys via rotation system`);
      
      if (this.apiKeys.length === 0) {
        // Trigger rotation check to see if we can activate more keys
        await this.triggerRotationCheck();
        throw new Error('No YouTube API keys with available quota. Rotation system engaged to find alternatives.');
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
    console.log('🔄 Triggering proactive rotation system...');
    
    // Use the new rotation service instead of manual rotation
    await this.triggerRotationCheck();
    
    // Refresh keys to get the newly rotated active key
    await this.refreshAvailableKeys();
    
    console.log(`✅ Proactive rotation completed, using ${this.apiKeys.length} available keys`);
  }

  private async markKeyAsExceeded(keyId: string) {
    try {
      console.log(`⚠️ Key ${keyId.substring(0, 8)} quota exceeded - triggering rotation`);
      
      // Mark key as quota exceeded in rotation system
      await this.supabase
        .from('platform_api_keys')
        .update({ 
          status: 'quota_exceeded',
          daily_quota_used: 10000, // Mark as fully used
          updated_at: new Date().toISOString()
        })
        .eq('id', keyId);

      // Trigger automatic rotation to next available key
      await this.triggerRotationCheck();
        
      // Remove this key from current session
      this.apiKeys = this.apiKeys.filter(k => k.id !== keyId);
      
      // Reset index if needed
      if (this.currentKeyIndex >= this.apiKeys.length) {
        this.currentKeyIndex = 0;
      }
      
      console.log(`🔄 Rotation triggered, ${this.apiKeys.length} keys remaining`);
    } catch (error) {
      console.error('❌ Error handling quota exceeded:', error);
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
      // Update usage and request count for rotation system
      await this.supabase.rpc('increment_api_request_count', {
        key_id: keyId,
        increment_amount: 1
      });

      // Update quota usage
      const { data: currentKey } = await this.supabase
        .from('platform_api_keys')
        .select('daily_quota_used, request_count')
        .eq('id', keyId)
        .single();

      if (currentKey) {
        const newUsage = (currentKey.daily_quota_used || 0) + quotaUsed;
        const newRequestCount = (currentKey.request_count || 0) + 1;
        
        await this.supabase
          .from('platform_api_keys')
          .update({
            daily_quota_used: newUsage,
            request_count: newRequestCount,
            last_used_at: new Date().toISOString()
          })
          .eq('id', keyId);

        console.log(`📊 Updated key ${keyId.substring(0, 8)}: +${quotaUsed} quota, +1 request (total: ${newRequestCount})`);

        // Check if rotation is needed based on usage
        await this.checkRotationTriggers();
      }
    } catch (error) {
      console.error('❌ Error updating API key usage:', error);
    }
  }

  /**
   * Check if rotation triggers are met and rotate if needed
   */
  private async checkRotationTriggers() {
    try {
      await this.supabase.functions.invoke('api-rotation-automation', {
        body: { operation: 'quota_based_rotation' }
      });
    } catch (error) {
      console.warn('⚠️ Could not check rotation triggers:', error);
    }
  }

  /**
   * Trigger immediate rotation check
   */
  private async triggerRotationCheck() {
    try {
      const response = await this.supabase.functions.invoke('api-rotation-automation', {
        body: { operation: 'time_based_rotation' }
      });
      
      if (response.data?.rotations > 0) {
        console.log(`✅ Rotation system performed ${response.data.rotations} rotations`);
      }
    } catch (error) {
      console.warn('⚠️ Could not trigger rotation:', error);
    }
  }
}
