
export class YouTubeApiManager {
  private apiKeys: any[] = []
  private currentKeyIndex = 0
  private failedKeys = new Set<string>()
  private supabase: any

  constructor(supabase: any) {
    this.supabase = supabase
  }

  async initialize() {
    console.log('🔑 Initializing YouTube API Manager...')
    
    const { data: keys, error } = await this.supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('❌ Failed to fetch API keys:', error)
      throw new Error(`Failed to fetch API keys: ${error.message}`)
    }

    if (!keys || keys.length === 0) {
      console.error('❌ No active YouTube API keys found')
      throw new Error('No active YouTube API keys found. Please add at least one valid API key.')
    }

    // Filter out keys that are over quota or have too many errors
    const usableKeys = keys.filter(key => {
      const quotaUsed = key.daily_quota_used || 0
      const quotaLimit = key.daily_quota_limit || 10000
      const errorCount = key.error_count || 0
      
      // Skip keys that are over 95% quota or have more than 10 errors
      if (quotaUsed >= quotaLimit * 0.95) {
        console.log(`⚠️ Skipping key ${key.id}: over quota (${quotaUsed}/${quotaLimit})`)
        return false
      }
      
      if (errorCount > 10) {
        console.log(`⚠️ Skipping key ${key.id}: too many errors (${errorCount})`)
        return false
      }
      
      return true
    })

    if (usableKeys.length === 0) {
      console.error('❌ No usable YouTube API keys found (all over quota or error limit)')
      throw new Error('All YouTube API keys are over quota or have too many errors. Please add new keys or wait for quota reset.')
    }

    this.apiKeys = usableKeys
    console.log(`🔑 Initialized ${this.apiKeys.length} usable YouTube API keys out of ${keys.length} total`)
    
    return this.apiKeys.length
  }

  async getCurrentApiKey() {
    if (this.apiKeys.length === 0) {
      throw new Error('No API keys available')
    }

    // If all keys have failed, refresh from database
    if (this.failedKeys.size >= this.apiKeys.length) {
      console.log('🔄 All keys failed, reinitializing...')
      this.failedKeys.clear()
      await this.initialize()
      this.currentKeyIndex = 0
    }

    let attempts = 0
    while (attempts < this.apiKeys.length) {
      const currentKey = this.apiKeys[this.currentKeyIndex]
      
      if (!this.failedKeys.has(currentKey.id)) {
        return currentKey.api_key
      }
      
      // Move to next key
      this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length
      attempts++
    }

    throw new Error('All API keys have failed')
  }

  async markKeyAsFailed(apiKey: string, error: any) {
    const currentKey = this.apiKeys.find(key => key.api_key === apiKey)
    if (!currentKey) return

    console.log(`❌ Marking API key ${currentKey.id} as failed: ${error.message}`)
    this.failedKeys.add(currentKey.id)

    // Update error count in database
    await this.supabase
      .from('youtube_api_keys')
      .update({ 
        error_count: (currentKey.error_count || 0) + 1,
        last_error: error.message,
        updated_at: new Date().toISOString()
      })
      .eq('id', currentKey.id)

    // Move to next key
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length
  }

  async updateQuotaUsage(apiKey: string, quotaUsed: number) {
    const currentKey = this.apiKeys.find(key => key.api_key === apiKey)
    if (!currentKey) return

    await this.supabase
      .from('youtube_api_keys')
      .update({ 
        daily_quota_used: (currentKey.daily_quota_used || 0) + quotaUsed,
        last_used_at: new Date().toISOString()
      })
      .eq('id', currentKey.id)
  }

  async makeApiRequest(url: string, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const apiKey = await this.getCurrentApiKey()
        const requestUrl = `${url}&key=${apiKey}`
        
        console.log(`🌐 Making YouTube API request (attempt ${attempt}/${retries})`)
        
        const response = await fetch(requestUrl)
        
        if (!response.ok) {
          const errorText = await response.text()
          let errorData
          try {
            errorData = JSON.parse(errorText)
          } catch {
            errorData = { error: { message: errorText } }
          }

          // Handle quota exceeded
          if (response.status === 403 && errorData.error?.message?.includes('quota')) {
            console.log(`⚠️ Quota exceeded for current key, trying next key...`)
            await this.markKeyAsFailed(apiKey, new Error('Quota exceeded'))
            continue
          }

          // Handle other API errors
          if (response.status >= 400) {
            await this.markKeyAsFailed(apiKey, new Error(errorData.error?.message || 'API request failed'))
            if (attempt === retries) {
              throw new Error(`YouTube API error: ${errorData.error?.message || 'Unknown error'}`)
            }
            continue
          }
        }

        // Success - update quota usage (estimate 1 unit per request)
        await this.updateQuotaUsage(apiKey, 1)
        
        const data = await response.json()
        return data

      } catch (error) {
        console.error(`❌ API request failed (attempt ${attempt}/${retries}):`, error)
        
        if (attempt === retries) {
          throw error
        }
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
      }
    }
  }

  async getRecentVideos(channelId: string, lastChecked: string | null, minViews: number = 1000, forceLatest: boolean = false) {
    try {
      console.log(`📺 Getting videos for channel: ${channelId}`)
      
      // Get channel uploads playlist
      const channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${channelId}`
      const channelData = await this.makeApiRequest(channelUrl)
      
      if (!channelData.items || channelData.items.length === 0) {
        throw new Error(`Channel not found: ${channelId}`)
      }

      const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads
      
      // Get recent videos from uploads playlist
      const videosUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&order=date`
      const videosData = await this.makeApiRequest(videosUrl)

      if (!videosData.items) {
        return []
      }

      // Get video statistics
      const videoIds = videosData.items.map((item: any) => item.snippet.resourceId.videoId).join(',')
      const statsUrl = `https://www.googleapis.com/youtube/v3/videos?part=statistics,contentDetails&id=${videoIds}`
      const statsData = await this.makeApiRequest(statsUrl)

      // Combine video data with statistics
      const videos = videosData.items.map((item: any) => {
        const stats = statsData.items?.find((stat: any) => stat.id === item.snippet.resourceId.videoId)
        return {
          id: item.snippet.resourceId.videoId,
          snippet: item.snippet,
          statistics: stats?.statistics || {},
          contentDetails: stats?.contentDetails || {}
        }
      })

      // Filter videos based on criteria
      const filteredVideos = videos.filter((video: any) => {
        const publishedAt = new Date(video.snippet.publishedAt)
        const viewCount = parseInt(video.statistics.viewCount || '0')
        
        // For manual runs, get latest videos regardless of last checked time
        if (forceLatest) {
          return viewCount >= minViews
        }
        
        // For automatic runs, only get videos newer than last checked
        if (lastChecked) {
          const lastCheckedDate = new Date(lastChecked)
          return publishedAt > lastCheckedDate && viewCount >= minViews
        }
        
        // If no last checked date, get videos from last 7 days
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        return publishedAt > weekAgo && viewCount >= minViews
      })

      console.log(`📹 Found ${filteredVideos.length} videos matching criteria`)
      return filteredVideos

    } catch (error) {
      console.error(`❌ Error getting videos for channel ${channelId}:`, error)
      throw error
    }
  }

  getKeyStatus() {
    return {
      totalKeys: this.apiKeys.length,
      currentKey: this.currentKeyIndex + 1,
      failedKeys: Array.from(this.failedKeys)
    }
  }
}
