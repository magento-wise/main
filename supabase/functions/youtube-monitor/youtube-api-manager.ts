
export class YouTubeApiManager {
  private supabase: any
  private currentKeyIndex = 0
  private availableKeys: any[] = []

  constructor(supabase: any) {
    this.supabase = supabase
  }

  async initializeKeys() {
    const { data: keys, error } = await this.supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)
      .order('last_used_at', { ascending: true })

    if (error || !keys?.length) {
      throw new Error('No active YouTube API keys available')
    }

    this.availableKeys = keys
    console.log(`🔑 Initialized ${keys.length} YouTube API keys`)
  }

  async getCurrentKey() {
    if (this.availableKeys.length === 0) {
      await this.initializeKeys()
    }

    const key = this.availableKeys[this.currentKeyIndex]
    
    // Check if key is near quota limit (reduced threshold)
    if (key.daily_quota_used >= key.daily_quota_limit * 0.8) {
      console.log(`⚠️ API key ${key.id} near quota limit (${key.daily_quota_used}/${key.daily_quota_limit}), rotating...`)
      await this.rotateKey()
      return this.getCurrentKey()
    }

    return key
  }

  async rotateKey() {
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.availableKeys.length
    
    if (this.currentKeyIndex === 0) {
      // All keys cycled, refresh from database
      await this.initializeKeys()
    }
  }

  async updateKeyUsage(keyId: string, quotaUsed: number, hasError = false) {
    const updates: any = {
      daily_quota_used: quotaUsed,
      last_used_at: new Date().toISOString()
    }

    if (hasError) {
      updates.error_count = this.supabase.rpc('increment', { x: 1 })
    }

    await this.supabase
      .from('youtube_api_keys')
      .update(updates)
      .eq('id', keyId)
  }

  async makeApiRequest(endpoint: string, params: Record<string, any> = {}) {
    const maxRetries = Math.max(this.availableKeys.length, 3)
    let attempt = 0

    while (attempt < maxRetries) {
      const key = await this.getCurrentKey()
      
      try {
        const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`)
        url.searchParams.append('key', key.api_key)
        
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null) {
            url.searchParams.append(k, v.toString())
          }
        })

        console.log(`🌐 Making YouTube API request to: ${endpoint} (attempt ${attempt + 1})`)
        const response = await fetch(url.toString())
        
        if (!response.ok) {
          const errorText = await response.text()
          console.error(`❌ YouTube API error: ${response.status} ${response.statusText} - ${errorText}`)
          
          if (response.status === 403 || response.status === 429) {
            console.log(`⚠️ API key quota exceeded or forbidden, rotating...`)
            await this.updateKeyUsage(key.id, key.daily_quota_limit, true)
            await this.rotateKey()
            attempt++
            continue
          }
          throw new Error(`YouTube API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        const data = await response.json()
        
        // Update successful usage
        await this.updateKeyUsage(key.id, key.daily_quota_used + 1)
        
        console.log(`✅ API request successful, found ${data.items?.length || 0} items`)
        return data

      } catch (error) {
        console.error(`❌ API request failed with key ${key.id}:`, error)
        await this.updateKeyUsage(key.id, key.daily_quota_used, true)
        
        if (attempt === maxRetries - 1) {
          throw error
        }
        
        await this.rotateKey()
        attempt++
      }
    }

    throw new Error('All YouTube API keys exhausted')
  }

  async getRecentVideos(channelId: string, lastChecked: string, minViews = 500) {
    try {
      console.log(`🔍 Checking channel ${channelId} for videos since ${lastChecked}`)
      
      // Get videos from the last 7 days (increased window)
      const publishedAfter = new Date(Math.max(
        new Date(lastChecked).getTime(),
        Date.now() - (7 * 24 * 60 * 60 * 1000) // 7 days ago
      )).toISOString()

      console.log(`📅 Looking for videos published after: ${publishedAfter}`)

      // Search for recent videos
      const searchData = await this.makeApiRequest('search', {
        part: 'id,snippet',
        channelId: channelId,
        type: 'video',
        order: 'date',
        publishedAfter: publishedAfter,
        maxResults: 50
      })

      if (!searchData.items?.length) {
        console.log(`📺 No videos found for channel ${channelId} since ${publishedAfter}`)
        return []
      }

      console.log(`📹 Found ${searchData.items.length} potential videos for channel ${channelId}`)

      // Get detailed video information
      const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',')
      const videosData = await this.makeApiRequest('videos', {
        part: 'id,snippet,statistics,contentDetails',
        id: videoIds
      })

      // Filter by view count with lower threshold and return relevant videos
      const filteredVideos = videosData.items?.filter((video: any) => {
        const views = parseInt(video.statistics?.viewCount || 0)
        const publishedAt = new Date(video.snippet?.publishedAt)
        const lastCheckedDate = new Date(lastChecked)
        
        console.log(`📊 Video "${video.snippet?.title}": ${views} views, published ${publishedAt.toISOString()}`)
        
        // Check if video is newer than last check AND meets minimum views
        return publishedAt > lastCheckedDate && views >= minViews
      }) || []

      console.log(`✅ Filtered to ${filteredVideos.length} qualifying videos (min ${minViews} views, newer than ${lastChecked})`)
      
      return filteredVideos

    } catch (error) {
      console.error(`❌ Failed to get videos for channel ${channelId}:`, error)
      return []
    }
  }

  async getVideoDetails(videoId: string) {
    return this.makeApiRequest('videos', {
      part: 'id,snippet,statistics,contentDetails',
      id: videoId
    })
  }
}
