export class YouTubeApiManager {
  private supabase: any
  private currentKeyIndex = 0
  private availableKeys: any[] = []
  private failedKeys: Set<string> = new Set()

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

    this.availableKeys = keys.filter(key => !this.failedKeys.has(key.id))
    console.log(`🔑 Initialized ${this.availableKeys.length} YouTube API keys (${keys.length} total, ${this.failedKeys.size} failed)`)
    
    if (this.availableKeys.length === 0) {
      // Reset failed keys if all have failed
      this.failedKeys.clear()
      this.availableKeys = keys
      console.log(`🔄 Reset failed keys, now have ${this.availableKeys.length} available keys`)
    }
  }

  async getCurrentKey() {
    if (this.availableKeys.length === 0) {
      await this.initializeKeys()
    }

    if (this.availableKeys.length === 0) {
      throw new Error('No available YouTube API keys')
    }

    const key = this.availableKeys[this.currentKeyIndex]
    
    // Check if key is near quota limit
    if (key.daily_quota_used >= key.daily_quota_limit * 0.85) {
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
      console.log('🔄 All keys cycled, refreshing from database...')
      await this.initializeKeys()
    }
  }

  async markKeyAsFailed(keyId: string, permanent = false) {
    if (permanent) {
      this.failedKeys.add(keyId)
      console.log(`❌ Marking key ${keyId} as permanently failed`)
      
      // Remove from available keys
      this.availableKeys = this.availableKeys.filter(key => key.id !== keyId)
      
      // Adjust current index if needed
      if (this.currentKeyIndex >= this.availableKeys.length) {
        this.currentKeyIndex = 0
      }
    }
  }

  async updateKeyUsage(keyId: string, quotaUsed: number, hasError = false) {
    try {
      const updates: any = {
        daily_quota_used: quotaUsed,
        last_used_at: new Date().toISOString()
      }

      if (hasError) {
        // Fix the SQL error by using proper increment
        const { data: currentKey } = await this.supabase
          .from('youtube_api_keys')
          .select('error_count')
          .eq('id', keyId)
          .single()

        if (currentKey) {
          updates.error_count = (currentKey.error_count || 0) + 1
        }
      }

      const { error } = await this.supabase
        .from('youtube_api_keys')
        .update(updates)
        .eq('id', keyId)

      if (error) {
        console.error(`Failed to update key usage for ${keyId}:`, error)
      }
    } catch (error) {
      console.error(`Error updating key usage for ${keyId}:`, error)
    }
  }

  async makeApiRequest(endpoint: string, params: Record<string, any> = {}) {
    const maxRetries = Math.max(this.availableKeys.length * 2, 5)
    let attempt = 0
    let lastError: any = null

    while (attempt < maxRetries) {
      try {
        const key = await this.getCurrentKey()
        
        const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`)
        url.searchParams.append('key', key.api_key)
        
        // Validate and sanitize parameters
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') {
            // Clean channel IDs and other parameters
            let cleanValue = v.toString().trim()
            if (k === 'channelId' && cleanValue.length !== 24) {
              throw new Error(`Invalid channel ID format: ${cleanValue}`)
            }
            url.searchParams.append(k, cleanValue)
          }
        })

        console.log(`🌐 Making YouTube API request to: ${endpoint} (attempt ${attempt + 1}/${maxRetries}) with key ${key.id.substring(0, 8)}`)
        
        const response = await fetch(url.toString())
        
        if (!response.ok) {
          const errorText = await response.text()
          console.error(`❌ YouTube API error: ${response.status} ${response.statusText} - ${errorText}`)
          
          // Parse error details
          let errorData: any = {}
          try {
            errorData = JSON.parse(errorText)
          } catch (e) {
            errorData = { error: { message: errorText } }
          }

          const errorMessage = errorData.error?.message || errorText
          const errorReason = errorData.error?.errors?.[0]?.reason || 'unknown'

          // Handle different error types
          if (response.status === 403) {
            if (errorMessage.includes('quota') || errorReason === 'quotaExceeded') {
              console.log(`⚠️ Quota exceeded for key ${key.id}, rotating...`)
              await this.updateKeyUsage(key.id, key.daily_quota_limit, true)
              await this.rotateKey()
            } else if (errorReason === 'forbidden' || errorMessage.includes('disabled')) {
              console.log(`⚠️ API key ${key.id} disabled or forbidden, marking as failed`)
              await this.updateKeyUsage(key.id, key.daily_quota_used, true)
              await this.markKeyAsFailed(key.id, true)
            }
          } else if (response.status === 429) {
            console.log(`⚠️ Rate limit exceeded for key ${key.id}, rotating...`)
            await this.updateKeyUsage(key.id, key.daily_quota_used + 1, true)
            await this.rotateKey()
          } else if (response.status === 400 && errorReason === 'badRequest') {
            // Don't retry bad requests, they won't work with any key
            console.log(`⚠️ Bad request - invalid parameters: ${errorMessage}`)
            throw new Error(`Invalid request parameters: ${errorMessage}`)
          } else {
            // Other errors - try next key
            await this.updateKeyUsage(key.id, key.daily_quota_used, true)
            await this.rotateKey()
          }
          
          lastError = new Error(`YouTube API error: ${response.status} ${response.statusText} - ${errorMessage}`)
          attempt++
          continue
        }

        const data = await response.json()
        
        // Update successful usage
        await this.updateKeyUsage(key.id, key.daily_quota_used + 1)
        
        console.log(`✅ API request successful, found ${data.items?.length || 0} items`)
        return data

      } catch (error) {
        console.error(`❌ API request failed:`, error)
        lastError = error
        
        if (error.message?.includes('Invalid channel ID') || error.message?.includes('Invalid request parameters')) {
          // Don't retry for invalid parameters
          throw error
        }
        
        const key = await this.getCurrentKey().catch(() => null)
        if (key) {
          await this.updateKeyUsage(key.id, key.daily_quota_used, true)
          await this.rotateKey()
        }
        
        attempt++
      }
    }

    throw lastError || new Error('All YouTube API keys exhausted')
  }

  async getRecentVideos(channelId: string, lastChecked: string, minViews = 500, forceLatest = false) {
    try {
      // Validate channel ID format
      if (!channelId || typeof channelId !== 'string' || channelId.trim().length === 0) {
        console.log(`⚠️ Invalid channel ID: ${channelId}`)
        return []
      }

      const cleanChannelId = channelId.trim()
      if (cleanChannelId.length !== 24 || !cleanChannelId.startsWith('UC')) {
        console.log(`⚠️ Invalid channel ID format: ${cleanChannelId}`)
        return []
      }

      console.log(`🔍 Checking channel ${cleanChannelId} for videos${forceLatest ? ' (latest video mode)' : ` since ${lastChecked}`}`)
      
      let searchParams: any = {
        part: 'id,snippet',
        channelId: cleanChannelId,
        type: 'video',
        order: 'date',
        maxResults: forceLatest ? 5 : 50
      }

      // If not forcing latest, use the time filter
      if (!forceLatest) {
        const publishedAfter = new Date(Math.max(
          new Date(lastChecked).getTime(),
          Date.now() - (7 * 24 * 60 * 60 * 1000) // 7 days ago
        )).toISOString()
        searchParams.publishedAfter = publishedAfter
        console.log(`📅 Looking for videos published after: ${publishedAfter}`)
      } else {
        console.log(`📅 Getting latest videos from channel`)
      }

      // Search for recent videos
      const searchData = await this.makeApiRequest('search', searchParams)

      if (!searchData.items?.length) {
        console.log(`📺 No videos found for channel ${cleanChannelId}`)
        return []
      }

      console.log(`📹 Found ${searchData.items.length} potential videos for channel ${cleanChannelId}`)

      // Get detailed video information
      const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',')
      const videosData = await this.makeApiRequest('videos', {
        part: 'id,snippet,statistics,contentDetails',
        id: videoIds
      })

      // Filter by view count and return relevant videos
      const filteredVideos = videosData.items?.filter((video: any) => {
        const views = parseInt(video.statistics?.viewCount || 0)
        const publishedAt = new Date(video.snippet?.publishedAt)
        const lastCheckedDate = new Date(lastChecked)
        
        console.log(`📊 Video "${video.snippet?.title}": ${views} views, published ${publishedAt.toISOString()}`)
        
        // If forcing latest, check if meets minimum views. Otherwise, check if newer than last check AND meets minimum views
        if (forceLatest) {
          return views >= minViews
        } else {
          return publishedAt > lastCheckedDate && views >= minViews
        }
      }) || []

      console.log(`✅ Filtered to ${filteredVideos.length} qualifying videos (min ${minViews} views${forceLatest ? '' : `, newer than ${lastChecked}`})`)
      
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

  // Add method to reset failed keys (useful for admin)
  async resetFailedKeys() {
    this.failedKeys.clear()
    await this.initializeKeys()
    console.log(`🔄 Reset all failed keys, now have ${this.availableKeys.length} available keys`)
  }

  // Get current status of all keys
  getKeyStatus() {
    return {
      totalKeys: this.availableKeys.length,
      currentKeyIndex: this.currentKeyIndex,
      failedKeys: Array.from(this.failedKeys),
      currentKey: this.availableKeys[this.currentKeyIndex]?.id || null
    }
  }
}
