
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
    
    // Check if key is near quota limit
    if (key.daily_quota_used >= key.daily_quota_limit * 0.9) {
      console.log(`⚠️ API key ${key.id} near quota limit, rotating...`)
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
    const maxRetries = this.availableKeys.length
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

        console.log(`🌐 Making YouTube API request to: ${endpoint}`)
        const response = await fetch(url.toString())
        
        if (!response.ok) {
          if (response.status === 403 || response.status === 429) {
            console.log(`⚠️ API key quota exceeded, rotating...`)
            await this.updateKeyUsage(key.id, key.daily_quota_limit, true)
            await this.rotateKey()
            attempt++
            continue
          }
          throw new Error(`YouTube API error: ${response.status} ${response.statusText}`)
        }

        const data = await response.json()
        
        // Update successful usage
        await this.updateKeyUsage(key.id, key.daily_quota_used + 1)
        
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

  async getRecentVideos(channelId: string, lastChecked: string, minViews = 1000) {
    try {
      // Get videos from the last 24-48 hours
      const publishedAfter = new Date(Math.max(
        new Date(lastChecked).getTime(),
        Date.now() - (48 * 60 * 60 * 1000) // 48 hours ago
      )).toISOString()

      // Search for recent videos
      const searchData = await this.makeApiRequest('search', {
        part: 'id,snippet',
        channelId: channelId,
        type: 'video',
        order: 'date',
        publishedAfter: publishedAfter,
        maxResults: 20
      })

      if (!searchData.items?.length) {
        return []
      }

      // Get detailed video information
      const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',')
      const videosData = await this.makeApiRequest('videos', {
        part: 'id,snippet,statistics,contentDetails',
        id: videoIds
      })

      // Filter by view count and return relevant videos
      return videosData.items?.filter((video: any) => {
        const views = parseInt(video.statistics?.viewCount || 0)
        return views >= minViews
      }) || []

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
