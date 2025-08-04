// YouTube Proxy Utility
// This utility provides a unified way to make YouTube API calls through proxy

interface YouTubeApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export class YouTubeProxy {
  private static readonly PROXY_BASE_URL = '/api/youtube';
  private static readonly DIRECT_BASE_URL = 'https://www.googleapis.com';

  /**
   * Make a YouTube API call with proxy fallback
   */
  static async makeRequest<T = any>(
    endpoint: string,
    params: Record<string, string>,
    apiKey: string
  ): Promise<YouTubeApiResponse<T>> {
    const queryString = new URLSearchParams(params).toString();
    // Fix: Remove the duplicate /youtube/v3 from endpoint since PROXY_BASE_URL already includes /api/youtube
    const cleanEndpoint = endpoint.startsWith('/youtube/v3') ? endpoint : `/youtube/v3${endpoint}`;
    const proxyUrl = `${this.PROXY_BASE_URL}${cleanEndpoint}?${queryString}`;
    const directUrl = `${this.DIRECT_BASE_URL}${cleanEndpoint}?${queryString}`;

    try {
      // Try proxy first
      console.log('🔄 Trying YouTube API proxy...');
      const proxyResponse = await fetch(proxyUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (proxyResponse.ok) {
        const data = await proxyResponse.json();
        console.log('✅ Proxy request successful');
        return { success: true, data };
      }

      throw new Error(`Proxy failed: ${proxyResponse.status}`);

    } catch (proxyError) {
      console.log('⚠️ Proxy failed, trying direct call...');
      
      try {
        const directResponse = await fetch(directUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (directResponse.ok) {
          const data = await directResponse.json();
          console.log('✅ Direct request successful');
          return { success: true, data };
        }

        throw new Error(`Direct call failed: ${directResponse.status}`);

      } catch (directError) {
        console.error('❌ Both proxy and direct calls failed');
        return {
          success: false,
          error: directError instanceof Error ? directError.message : 'Unknown error'
        };
      }
    }
  }

  /**
   * Search for YouTube channels
   */
  static async searchChannels(query: string, apiKey: string) {
    return this.makeRequest('/search', {
      part: 'snippet',
      q: query,
      type: 'channel',
      maxResults: '1',
      key: apiKey,
    }, apiKey);
  }

  /**
   * Get channel information
   */
  static async getChannelInfo(channelId: string, apiKey: string) {
    return this.makeRequest('/channels', {
      part: 'snippet,statistics',
      id: channelId,
      key: apiKey,
    }, apiKey);
  }

  /**
   * Get channel videos
   */
  static async getChannelVideos(channelId: string, apiKey: string, maxResults: number = 50) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const publishedAfter = thirtyDaysAgo.toISOString();

    return this.makeRequest('/search', {
      part: 'snippet',
      channelId,
      publishedAfter,
      type: 'video',
      order: 'date',
      maxResults: maxResults.toString(),
      key: apiKey,
    }, apiKey);
  }

  /**
   * Get video details
   */
  static async getVideoInfo(videoId: string, apiKey: string) {
    return this.makeRequest('/videos', {
      part: 'snippet,statistics',
      id: videoId,
      key: apiKey,
    }, apiKey);
  }

  /**
   * Validate a YouTube channel
   */
  static async validateChannel(input: string, apiKey: string) {
    // Extract channel identifier
    let channelIdentifier = input;
    
    if (input.startsWith('http')) {
      const patterns = [
        /youtube\.com\/channel\/([a-zA-Z0-9_-]+)(\?|$)/,
        /youtube\.com\/@([a-zA-Z0-9_-]+)(\?|$)/,
        /youtube\.com\/c\/([a-zA-Z0-9_-]+)(\?|$)/,
        /youtube\.com\/user\/([a-zA-Z0-9_-]+)(\?|$)/,
      ];

      for (const pattern of patterns) {
        const match = input.match(pattern);
        if (match) {
          channelIdentifier = match[1];
          break;
        }
      }
    }

    // If it's already a channel ID, validate it directly
    if (channelIdentifier.startsWith('UC') && channelIdentifier.length === 24) {
      const result = await this.getChannelInfo(channelIdentifier, apiKey);
      
      if (!result.success || !result.data?.items || result.data.items.length === 0) {
        return {
          success: false,
          valid: false,
          error: 'Channel not found',
          message: 'Channel validation failed'
        };
      }

      const channel = result.data.items[0];
      return {
        success: true,
        valid: true,
        channelData: {
          channelId: channel.id,
          title: channel.snippet.title,
          description: channel.snippet.description,
          subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
          viewCount: parseInt(channel.statistics?.viewCount || '0'),
          videoCount: parseInt(channel.statistics?.videoCount || '0'),
          thumbnailUrl: channel.snippet.thumbnails?.default?.url || '',
        },
        message: 'Channel validated successfully'
      };
    }

    // Otherwise, search for the channel
    const searchResult = await this.searchChannels(channelIdentifier, apiKey);
    
    if (!searchResult.success || !searchResult.data?.items || searchResult.data.items.length === 0) {
      return {
        success: false,
        valid: false,
        error: `Channel not found: ${channelIdentifier}`,
        message: 'Channel validation failed'
      };
    }

    const channelId = searchResult.data.items[0].id.channelId;
    const channelInfo = await this.getChannelInfo(channelId, apiKey);
    
    if (!channelInfo.success || !channelInfo.data?.items || channelInfo.data.items.length === 0) {
      return {
        success: false,
        valid: false,
        error: 'Channel not found',
        message: 'Channel validation failed'
      };
    }

    const channel = channelInfo.data.items[0];
    return {
      success: true,
      valid: true,
      channelData: {
        channelId: channel.id,
        title: channel.snippet.title,
        description: channel.snippet.description,
        subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
        viewCount: parseInt(channel.statistics?.viewCount || '0'),
        videoCount: parseInt(channel.statistics?.videoCount || '0'),
        thumbnailUrl: channel.snippet.thumbnails?.default?.url || '',
      },
      message: 'Channel validated successfully'
    };
  }
}

// Convenience functions
export const youtubeProxy = {
  searchChannels: YouTubeProxy.searchChannels.bind(YouTubeProxy),
  getChannelInfo: YouTubeProxy.getChannelInfo.bind(YouTubeProxy),
  getChannelVideos: YouTubeProxy.getChannelVideos.bind(YouTubeProxy),
  getVideoInfo: YouTubeProxy.getVideoInfo.bind(YouTubeProxy),
  validateChannel: YouTubeProxy.validateChannel.bind(YouTubeProxy),
  makeRequest: YouTubeProxy.makeRequest.bind(YouTubeProxy),
}; 