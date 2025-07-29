import { UnifiedAPIService } from '../UnifiedAPIService';
import { RotatingAPIService } from '../RotatingAPIService';
import { AutomatedKeyRotationService } from '../AutomatedKeyRotationService';
import { APICallLogger } from '../APICallLogger';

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
  private static logger = APICallLogger.getInstance();

  private static getQuotaCost(endpoint: string): number {
    // YouTube API v3 quota costs per endpoint
    const quotaCosts: Record<string, number> = {
      '/videos': 1,
      '/channels': 1,
      '/search': 100,
      '/playlistItems': 1,
      '/playlists': 1,
      '/commentThreads': 1,
      '/comments': 1,
    };
    return quotaCosts[endpoint] || 1;
  }

  private static async makeTrackedRequest<T>(
    endpoint: string, 
    params: Record<string, string>,
    functionName: string
  ): Promise<T> {
    const startTime = Date.now();
    const quotaCost = this.getQuotaCost(endpoint);
    
    try {
      const result = await this.makeRequest<T>(endpoint, params);
      const responseTime = Date.now() - startTime;
      
      // Log successful call
      await this.logger.logCall({
        endpoint,
        quota_cost: quotaCost,
        function_name: functionName,
        status_code: 200,
        response_time_ms: responseTime,
        success: true,
        video_id: params.id || undefined,
        channel_id: params.channelId || undefined,
        request_params: params,
        response_size: JSON.stringify(result).length
      });
      
      return result;
    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      
      // Log failed call
      await this.logger.logCall({
        endpoint,
        quota_cost: quotaCost,
        function_name: functionName,
        status_code: error.status || 0,
        response_time_ms: responseTime,
        success: false,
        error_message: error.message,
        video_id: params.id || undefined,
        channel_id: params.channelId || undefined,
        request_params: params
      });
      
      throw error;
    }
  }

  private static async makeRequest<T>(endpoint: string, params: Record<string, string>): Promise<T> {
    const result = await UnifiedAPIService.call<T>('youtube', async (apiKey: string, keyId?: string) => {
      const url = new URL(`https://www.googleapis.com/youtube/v3${endpoint}`);
      url.searchParams.set('key', apiKey);
      
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });

      try {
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
          
          // Handle specific error types and trigger automated rotation
          if (keyId) {
            if (response.status === 403 && errorMessage.includes('quotaExceeded')) {
              console.log(`🔄 Quota exceeded for key ${keyId}, triggering automated rotation`);
              await AutomatedKeyRotationService.handleQuotaExhaustion(keyId);
            } else if (response.status === 403 || response.status === 401) {
              console.log(`🔄 Key ${keyId} failed with status ${response.status}, triggering rotation`);
              await AutomatedKeyRotationService.handleKeyFailure(keyId, errorMessage);
            }
          }
          
          throw error;
        }

        return response.json();
      } catch (fetchError: any) {
        // Handle network errors and trigger rotation if we have a keyId
        if (keyId && fetchError.name === 'TypeError' && fetchError.message.includes('fetch')) {
          console.log(`🔄 Network error for key ${keyId}, triggering rotation`);
          await AutomatedKeyRotationService.handleKeyFailure(keyId, `Network error: ${fetchError.message}`);
        }
        throw fetchError;
      }
    });

    if (!result.success) {
      // If all keys failed, try to get rotation status for better error reporting
      const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
      const errorMessage = `YouTube API call failed: ${result.error}. Active keys: ${rotationStatus.activeKeys}, Disabled: ${rotationStatus.disabledKeys}`;
      throw new Error(errorMessage);
    }
    return result.data!;
  }

  static async getVideoDetails(videoId: string): Promise<YouTubeVideoDetails> {
    const response = await this.makeTrackedRequest<{ items: YouTubeVideoDetails[] }>('/videos', {
      part: 'snippet,statistics',
      id: videoId,
    }, 'getVideoDetails');

    if (!response.items || response.items.length === 0) {
      throw new Error(`Video not found: ${videoId}`);
    }

    return response.items[0];
  }

  static async getChannelDetails(channelId: string): Promise<YouTubeChannelDetails> {
    const response = await this.makeTrackedRequest<{ items: YouTubeChannelDetails[] }>('/channels', {
      part: 'snippet,statistics',
      id: channelId,
    }, 'getChannelDetails');

    if (!response.items || response.items.length === 0) {
      throw new Error(`Channel not found: ${channelId}`);
    }

    return response.items[0];
  }

  static async searchVideos(query: string, maxResults: number = 10) {
    return this.makeTrackedRequest('/search', {
      part: 'snippet',
      q: query,
      type: 'video',
      maxResults: maxResults.toString(),
    }, 'searchVideos');
  }

  static async getChannelVideos(channelId: string, maxResults: number = 50) {
    return this.makeTrackedRequest('/search', {
      part: 'snippet',
      channelId: channelId,
      type: 'video',
      order: 'date',
      maxResults: maxResults.toString(),
    }, 'getChannelVideos');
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