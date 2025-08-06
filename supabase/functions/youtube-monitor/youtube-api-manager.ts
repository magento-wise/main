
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
    console.log(`🎥 Getting recent videos for channel: ${channelId}`)
    console.log(`📅 Last checked: ${lastChecked}`)
    console.log(`👀 Min views: ${minViews}`)
    console.log(`⚡ Force latest: ${forceLatest}`)

    return await this.executeWithFailover(async (apiKey, keyInfo) => {
      try {
        // Get channel's upload playlist ID
        const channelResponse = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${channelId}&key=${apiKey}`
        )

        if (!channelResponse.ok) {
          throw new Error(`Failed to get channel details: ${channelResponse.status}`)
        }

        const channelData = await channelResponse.json()
        
        if (!channelData.items || channelData.items.length === 0) {
          throw new Error('Channel not found')
        }

        const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads
        console.log(`📋 Uploads playlist ID: ${uploadsPlaylistId}`)

        // Get videos from uploads playlist
        const videosResponse = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&key=${apiKey}`
        )

        if (!videosResponse.ok) {
          throw new Error(`Failed to get playlist videos: ${videosResponse.status}`)
        }

        const videosData = await videosResponse.json()
        const videos = videosData.items || []

        console.log(`📊 Found ${videos.length} videos in playlist`)

        // Filter videos by date and get detailed info
        const filteredVideos = []
        const now = new Date()
        const lastCheckedDate = lastChecked ? new Date(lastChecked) : null

        for (const video of videos) {
          const publishedAt = new Date(video.snippet.publishedAt)
          
          // Skip if video is older than last check (unless forceLatest is true)
          if (lastCheckedDate && publishedAt <= lastCheckedDate && !forceLatest) {
            continue
          }

          // Get detailed video info including duration and view count
          const videoResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${video.snippet.resourceId.videoId}&key=${apiKey}`
          )

          if (!videoResponse.ok) {
            console.warn(`⚠️ Failed to get video details for ${video.snippet.resourceId.videoId}`)
            continue
          }

          const videoData = await videoResponse.json()
          
          if (!videoData.items || videoData.items.length === 0) {
            continue
          }

          const videoInfo = videoData.items[0]
          const viewCount = parseInt(videoInfo.statistics.viewCount || '0')
          
          // Skip videos with insufficient views
          if (viewCount < minViews) {
            console.log(`👀 Skipping video ${videoInfo.snippet.title} - only ${viewCount} views`)
            continue
          }

          filteredVideos.push({
            video_id: videoInfo.id,
            title: videoInfo.snippet.title,
            description: videoInfo.snippet.description,
            published_at: videoInfo.snippet.publishedAt,
            duration: videoInfo.contentDetails.duration,
            views: viewCount,
            snippet: videoInfo.snippet
          })
        }

        console.log(`✅ Found ${filteredVideos.length} recent videos meeting criteria`)
        return filteredVideos

      } catch (error) {
        console.error('❌ Error getting recent videos:', error)
        throw error
      }
    })
  }

  async getChannelVideos(channelId: string, days: number = 30) {
    console.log(`🎥 Getting videos for channel: ${channelId} (last ${days} days)`)

    return await this.executeWithFailover(async (apiKey, keyInfo) => {
      try {
        // First, check if we have cached data that's recent enough
        const cachedVideos = await this.getCachedVideos(channelId, days)
        if (cachedVideos && cachedVideos.length > 0) {
          console.log(`✅ Using cached data: ${cachedVideos.length} videos found in cache`)
          return cachedVideos
        }

        // If no cache or cache is stale, fetch from YouTube API
        console.log(`🔄 Cache miss - fetching fresh data from YouTube API`)

        // Get channel's upload playlist ID
        const channelResponse = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${channelId}&key=${apiKey}`
        )

        if (!channelResponse.ok) {
          throw new Error(`Failed to get channel details: ${channelResponse.status}`)
        }

        const channelData = await channelResponse.json()
        
        if (!channelData.items || channelData.items.length === 0) {
          throw new Error('Channel not found')
        }

        const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads
        console.log(`📋 Uploads playlist ID: ${uploadsPlaylistId}`)

        // Calculate the date threshold (only if days > 0)
        let thresholdDate: Date | null = null
        if (days > 0) {
          thresholdDate = new Date()
          thresholdDate.setDate(thresholdDate.getDate() - days)
          console.log(`📅 Filtering videos from: ${thresholdDate.toISOString()}`)
        } else {
          console.log(`📅 Getting all videos (no date filter)`)
        }

        // Get videos from uploads playlist
        const videosResponse = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&key=${apiKey}`
        )

        if (!videosResponse.ok) {
          throw new Error(`Failed to get playlist videos: ${videosResponse.status}`)
        }

        const videosData = await videosResponse.json()
        const videos = videosData.items || []

        console.log(`📊 Found ${videos.length} videos in playlist`)

        // Filter videos by date and get detailed info
        const filteredVideos = []

        for (const video of videos) {
          const publishedAt = new Date(video.snippet.publishedAt)
          
          // Skip if video is older than the threshold (only if threshold is set)
          if (thresholdDate && publishedAt < thresholdDate) {
            continue
          }

          // Get detailed video info including duration and view count
          const videoResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${video.snippet.resourceId.videoId}&key=${apiKey}`
          )

          if (!videoResponse.ok) {
            console.warn(`⚠️ Failed to get video details for ${video.snippet.resourceId.videoId}`)
            continue
          }

          const videoData = await videoResponse.json()
          
          if (!videoData.items || videoData.items.length === 0) {
            continue
          }

          const videoInfo = videoData.items[0]
          const viewCount = parseInt(videoInfo.statistics.viewCount || '0')

          const videoData = {
            video_id: videoInfo.id,
            title: videoInfo.snippet.title,
            description: videoInfo.snippet.description,
            published_at: videoInfo.snippet.publishedAt,
            duration: videoInfo.contentDetails.duration,
            views: viewCount,
            snippet: videoInfo.snippet
          }

          filteredVideos.push(videoData)

          // Cache this video data
          await this.cacheVideoData(channelId, videoData)
        }

        console.log(`✅ Found ${filteredVideos.length} videos in the last ${days} days`)
        return filteredVideos

      } catch (error) {
        console.error('❌ Error getting channel videos:', error)
        throw error
      }
    })
  }

  private async getCachedVideos(channelId: string, days: number): Promise<any[]> {
    try {
      console.log(`🔍 Checking cache for channel: ${channelId}`)
      
      // Get channel record to find the database ID
      const { data: channel, error: channelError } = await this.supabase
        .from('youtube_channels')
        .select('id')
        .eq('channel_id', channelId)
        .single()

      if (channelError || !channel) {
        console.log(`❌ Channel not found in database: ${channelId}`)
        return []
      }

      // Calculate cache validity period (1 hour for recent data, 6 hours for older data)
      const cacheValidityHours = days <= 30 ? 1 : 6
      const cacheThreshold = new Date()
      cacheThreshold.setHours(cacheThreshold.getHours() - cacheValidityHours)

      // Query cached videos
      const { data: cachedVideos, error: cacheError } = await this.supabase
        .from('youtube_videos')
        .select('*')
        .eq('channel_id', channel.id)
        .gte('updated_at', cacheThreshold.toISOString())
        .order('published_at', { ascending: false })

      if (cacheError) {
        console.error('❌ Error querying cache:', cacheError)
        return []
      }

      if (!cachedVideos || cachedVideos.length === 0) {
        console.log(`📭 No cached data found for channel: ${channelId}`)
        return []
      }

      // Filter by date if needed
      if (days > 0) {
        const thresholdDate = new Date()
        thresholdDate.setDate(thresholdDate.getDate() - days)
        
        const filteredVideos = cachedVideos.filter(video => {
          const publishedAt = new Date(video.published_at)
          return publishedAt >= thresholdDate
        })

        console.log(`📊 Cache hit: ${filteredVideos.length} videos from cache (filtered from ${cachedVideos.length} total)`)
        return filteredVideos
      }

      console.log(`📊 Cache hit: ${cachedVideos.length} videos from cache`)
      return cachedVideos

    } catch (error) {
      console.error('❌ Error checking cache:', error)
      return []
    }
  }

  private async cacheVideoData(channelId: string, videoData: any): Promise<void> {
    try {
      // Get channel record to find the database ID
      const { data: channel, error: channelError } = await this.supabase
        .from('youtube_channels')
        .select('id')
        .eq('channel_id', channelId)
        .single()

      if (channelError || !channel) {
        console.log(`❌ Channel not found for caching: ${channelId}`)
        return
      }

      // Parse duration to seconds
      const durationInSeconds = this.parseDuration(videoData.duration)

      // Upsert video data to cache
      const { error: upsertError } = await this.supabase
        .from('youtube_videos')
        .upsert({
          video_id: videoData.video_id,
          channel_id: channel.id,
          title: videoData.title,
          description: videoData.description,
          published_at: videoData.published_at,
          thumbnail_url: videoData.snippet?.thumbnails?.medium?.url || videoData.snippet?.thumbnails?.default?.url,
          duration: videoData.duration,
          view_count: videoData.views,
          like_count: videoData.snippet?.likeCount || 0,
          status: 'new',
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'video_id'
        })

      if (upsertError) {
        console.error('❌ Error caching video data:', upsertError)
      } else {
        console.log(`💾 Cached video: ${videoData.title}`)
      }

    } catch (error) {
      console.error('❌ Error caching video data:', error)
    }
  }

  private parseDuration(duration: string): number {
    const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if (!matches) return 0
    
    const hours = parseInt(matches[1] || '0', 10)
    const minutes = parseInt(matches[2] || '0', 10)
    const seconds = parseInt(matches[3] || '0', 10)
    
    return hours * 3600 + minutes * 60 + seconds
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
