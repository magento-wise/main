/**
 * Safe YouTube API Endpoints - Optimized for minimal quota consumption
 * 
 * Quota Costs:
 * - /channels: 1 unit
 * - /videos: 1 unit  
 * - /playlistItems: 1 unit
 * - /search: 100 units ❌ (avoid when possible)
 */

export interface SafeYouTubeEndpoint {
  name: string;
  url: string;
  quotaCost: number;
  purpose: string;
  safe: boolean;
}

export const SAFE_YOUTUBE_ENDPOINTS: SafeYouTubeEndpoint[] = [
  {
    name: 'Channel Validation',
    url: 'https://www.googleapis.com/youtube/v3/channels?part=snippet&id={channelId}&key={apiKey}',
    quotaCost: 1,
    purpose: 'Validate channel exists and get basic info',
    safe: true
  },
  {
    name: 'Channel Statistics',
    url: 'https://www.googleapis.com/youtube/v3/channels?part=statistics&id={channelId}&key={apiKey}',
    quotaCost: 1,
    purpose: 'Get subscriber count, video count, view count',
    safe: true
  },
  {
    name: 'Video Details',
    url: 'https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id={videoId}&key={apiKey}',
    quotaCost: 1,
    purpose: 'Get video information and statistics',
    safe: true
  },
  {
    name: 'Channel Uploads Playlist',
    url: 'https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id={channelId}&key={apiKey}',
    quotaCost: 1,
    purpose: 'Get uploads playlist ID for channel',
    safe: true
  },
  {
    name: 'Playlist Items',
    url: 'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId={playlistId}&maxResults=10&key={apiKey}',
    quotaCost: 1,
    purpose: 'Get recent videos from playlist',
    safe: true
  },
  {
    name: 'Most Popular Videos',
    url: 'https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=1&key={apiKey}',
    quotaCost: 1,
    purpose: 'Test API key with popular videos',
    safe: true
  }
];

export const EXPENSIVE_YOUTUBE_ENDPOINTS: SafeYouTubeEndpoint[] = [
  {
    name: 'Search Channels',
    url: 'https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q={query}&key={apiKey}',
    quotaCost: 100,
    purpose: 'Find channels by search term',
    safe: false
  },
  {
    name: 'Search Videos',
    url: 'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&q={query}&key={apiKey}',
    quotaCost: 100,
    purpose: 'Find videos by search term',
    safe: false
  }
];

/**
 * Build a safe YouTube API URL
 */
export function buildSafeYouTubeUrl(
  endpoint: SafeYouTubeEndpoint,
  params: Record<string, string>,
  apiKey: string
): string {
  let url = endpoint.url;
  
  // Replace placeholders
  Object.entries(params).forEach(([key, value]) => {
    url = url.replace(`{${key}}`, encodeURIComponent(value));
  });
  
  // Add API key
  url = url.replace('{apiKey}', apiKey);
  
  return url;
}

/**
 * Get the safest endpoint for a specific purpose
 */
export function getSafestEndpoint(purpose: string): SafeYouTubeEndpoint | null {
  const safeEndpoints = SAFE_YOUTUBE_ENDPOINTS.filter(ep => 
    ep.purpose.toLowerCase().includes(purpose.toLowerCase())
  );
  
  return safeEndpoints.length > 0 ? safeEndpoints[0] : null;
}

/**
 * Validate API key using the safest method
 */
export async function validateYouTubeApiKeySafely(apiKey: string): Promise<{
  isValid: boolean;
  quotaUsed: number;
  error?: string;
}> {
  try {
    // Use most popular videos endpoint - safest for validation
    const endpoint = SAFE_YOUTUBE_ENDPOINTS.find(ep => ep.name === 'Most Popular Videos');
    if (!endpoint) {
      throw new Error('Safe endpoint not found');
    }
    
    const url = buildSafeYouTubeUrl(endpoint, {}, apiKey);
    const response = await fetch(url);
    
    if (response.ok) {
      return {
        isValid: true,
        quotaUsed: endpoint.quotaCost
      };
    } else {
      const data = await response.json();
      return {
        isValid: false,
        quotaUsed: endpoint.quotaCost,
        error: data.error?.message || `HTTP ${response.status}`
      };
    }
  } catch (error: any) {
    return {
      isValid: false,
      quotaUsed: 1,
      error: error.message
    };
  }
}

/**
 * Get channel info safely (minimal quota usage)
 */
export async function getChannelInfoSafely(
  channelId: string, 
  apiKey: string
): Promise<{
  success: boolean;
  data?: any;
  quotaUsed: number;
  error?: string;
}> {
  try {
    // Use channel validation endpoint - only 1 quota unit
    const endpoint = SAFE_YOUTUBE_ENDPOINTS.find(ep => ep.name === 'Channel Validation');
    if (!endpoint) {
      throw new Error('Safe endpoint not found');
    }
    
    const url = buildSafeYouTubeUrl(endpoint, { channelId }, apiKey);
    const response = await fetch(url);
    
    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        data: data.items?.[0],
        quotaUsed: endpoint.quotaCost
      };
    } else {
      const data = await response.json();
      return {
        success: false,
        quotaUsed: endpoint.quotaCost,
        error: data.error?.message || `HTTP ${response.status}`
      };
    }
  } catch (error: any) {
    return {
      success: false,
      quotaUsed: 1,
      error: error.message
    };
  }
}

/**
 * Get recent videos safely (minimal quota usage)
 */
export async function getRecentVideosSafely(
  channelId: string,
  apiKey: string,
  maxResults: number = 5
): Promise<{
  success: boolean;
  videos?: any[];
  quotaUsed: number;
  error?: string;
}> {
  try {
    let totalQuotaUsed = 0;
    
    // Step 1: Get uploads playlist ID (1 quota unit)
    const playlistEndpoint = SAFE_YOUTUBE_ENDPOINTS.find(ep => ep.name === 'Channel Uploads Playlist');
    if (!playlistEndpoint) {
      throw new Error('Playlist endpoint not found');
    }
    
    const playlistUrl = buildSafeYouTubeUrl(playlistEndpoint, { channelId }, apiKey);
    const playlistResponse = await fetch(playlistUrl);
    totalQuotaUsed += playlistEndpoint.quotaCost;
    
    if (!playlistResponse.ok) {
      const data = await playlistResponse.json();
      return {
        success: false,
        quotaUsed: totalQuotaUsed,
        error: data.error?.message || `Playlist fetch failed: ${playlistResponse.status}`
      };
    }
    
    const playlistData = await playlistResponse.json();
    const uploadsPlaylistId = playlistData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    
    if (!uploadsPlaylistId) {
      return {
        success: false,
        quotaUsed: totalQuotaUsed,
        error: 'No uploads playlist found'
      };
    }
    
    // Step 2: Get recent videos from playlist (1 quota unit)
    const videosEndpoint = SAFE_YOUTUBE_ENDPOINTS.find(ep => ep.name === 'Playlist Items');
    if (!videosEndpoint) {
      throw new Error('Videos endpoint not found');
    }
    
    const videosUrl = buildSafeYouTubeUrl(videosEndpoint, { 
      playlistId: uploadsPlaylistId,
      maxResults: maxResults.toString()
    }, apiKey);
    
    const videosResponse = await fetch(videosUrl);
    totalQuotaUsed += videosEndpoint.quotaCost;
    
    if (!videosResponse.ok) {
      const data = await videosResponse.json();
      return {
        success: false,
        quotaUsed: totalQuotaUsed,
        error: data.error?.message || `Videos fetch failed: ${videosResponse.status}`
      };
    }
    
    const videosData = await videosResponse.json();
    
    return {
      success: true,
      videos: videosData.items || [],
      quotaUsed: totalQuotaUsed
    };
    
  } catch (error: any) {
    return {
      success: false,
      quotaUsed: 2, // Estimate
      error: error.message
    };
  }
}

/**
 * Check if an endpoint is safe to use
 */
export function isEndpointSafe(endpointName: string): boolean {
  const endpoint = SAFE_YOUTUBE_ENDPOINTS.find(ep => ep.name === endpointName);
  return endpoint?.safe || false;
}

/**
 * Get quota cost for an endpoint
 */
export function getEndpointQuotaCost(endpointName: string): number {
  const endpoint = SAFE_YOUTUBE_ENDPOINTS.find(ep => ep.name === endpointName) ||
                   EXPENSIVE_YOUTUBE_ENDPOINTS.find(ep => ep.name === endpointName);
  return endpoint?.quotaCost || 0;
} 