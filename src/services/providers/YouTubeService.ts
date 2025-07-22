import { UnifiedAPIService } from '../UnifiedAPIService';
import { RotatingAPIService } from '../RotatingAPIService';

export interface YouTubeVideoDetails {
  id: string;
  snippet: {
    title: string;
    description: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    thumbnails: {
      default?: { url: string };
      medium?: { url: string };
      high?: { url: string };
    };
  };
  statistics?: {
    viewCount: string;
    likeCount: string;
    commentCount: string;
  };
}

export interface YouTubeChannelDetails {
  id: string;
  snippet: {
    title: string;
    description: string;
    thumbnails: {
      default?: { url: string };
      medium?: { url: string };
      high?: { url: string };
    };
  };
  statistics?: {
    subscriberCount: string;
    videoCount: string;
    viewCount: string;
  };
}

export class YouTubeService {
  private static async makeRequest<T>(endpoint: string, params: Record<string, string>): Promise<T> {
    const result = await UnifiedAPIService.call<T>('youtube', async (apiKey: string) => {
      const url = new URL(`https://www.googleapis.com/youtube/v3${endpoint}`);
      url.searchParams.set('key', apiKey);
      
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });

      const response = await fetch(url.toString());

      if (!response.ok) {
        const errorBody = await response.text();
        let errorMessage = `YouTube API error: ${response.status}`;
        
        try {
          const errorJson = JSON.parse(errorBody);
          if (errorJson.error?.message) {
            errorMessage += ` - ${errorJson.error.message}`;
          }
        } catch {
          errorMessage += ` - ${errorBody}`;
        }

        const error = new Error(errorMessage);
        (error as any).status = response.status;
        (error as any).response = { status: response.status, data: errorBody };
        throw error;
      }

      return response.json();
    });

    if (!result.success) {
      throw new Error(result.error || 'YouTube API call failed');
    }
    return result.data!;
  }

  static async getVideoDetails(videoId: string): Promise<YouTubeVideoDetails> {
    const response = await this.makeRequest<{ items: YouTubeVideoDetails[] }>('/videos', {
      part: 'snippet,statistics',
      id: videoId,
    });

    if (!response.items || response.items.length === 0) {
      throw new Error(`Video not found: ${videoId}`);
    }

    return response.items[0];
  }

  static async getChannelDetails(channelId: string): Promise<YouTubeChannelDetails> {
    const response = await this.makeRequest<{ items: YouTubeChannelDetails[] }>('/channels', {
      part: 'snippet,statistics',
      id: channelId,
    });

    if (!response.items || response.items.length === 0) {
      throw new Error(`Channel not found: ${channelId}`);
    }

    return response.items[0];
  }

  static async searchVideos(query: string, maxResults: number = 10) {
    return this.makeRequest('/search', {
      part: 'snippet',
      q: query,
      type: 'video',
      maxResults: maxResults.toString(),
    });
  }

  static async getChannelVideos(channelId: string, maxResults: number = 50) {
    return this.makeRequest('/search', {
      part: 'snippet',
      channelId: channelId,
      type: 'video',
      order: 'date',
      maxResults: maxResults.toString(),
    });
  }

  static async testConnection(): Promise<{ valid: boolean; message: string }> {
    try {
      const result = await UnifiedAPIService.call('youtube', async (apiKey: string, keyId?: string) => {
        console.log(`🔍 YouTubeService: Testing connection with key: ${keyId?.substring(0, 8)}...`);
        
        const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&key=${apiKey}`);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${await response.text()}`);
        }

        return response.json();
      });

      if (result.success) {
        return { valid: true, message: 'YouTube API connection successful' };
      } else {
        return { valid: false, message: result.error || 'Connection failed' };
      }
    } catch (error: any) {
      return { valid: false, message: error?.message || 'Connection failed' };
    }
  }
}