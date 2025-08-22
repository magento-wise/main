import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseServiceKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

/**
 * Converts a YouTube channel ID to the modern @handle format
 * @param channelId - The YouTube channel ID (e.g., UC_x5XG1OV2P6uZZ5FSM9Ttw)
 * @returns Promise<string> - The modern @handle URL format
 */
export async function convertChannelIdToHandleUrl(channelId: string): Promise<string> {
  try {
    // First, try to get the channel's custom URL from our database if we have it
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Check if we already have this channel with a handle URL
    const { data: existingChannel } = await supabase
      .from('youtube_channels')
      .select('channel_url, channel_name')
      .eq('channel_id', channelId)
      .single();

    if (existingChannel?.channel_url && existingChannel.channel_url.includes('@')) {
      return existingChannel.channel_url;
    }

    // If we have the channel name, try to construct the handle URL
    if (existingChannel?.channel_name) {
      // Convert channel name to handle format (lowercase, no spaces, no special chars)
      const handle = existingChannel.channel_name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 30); // YouTube handles are limited to 30 chars
      
      return `https://www.youtube.com/@${handle}`;
    }

    // If we don't have the data, make an API call to get the channel info
    const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
    if (!apiKey) {
      console.warn('YouTube API key not available, using fallback format');
      return `https://www.youtube.com/channel/${channelId}`;
    }

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${channelId}&key=${apiKey}`
    );

    if (!response.ok) {
      console.warn('Failed to fetch channel info, using fallback format');
      return `https://www.youtube.com/channel/${channelId}`;
    }

    const data = await response.json();
    const channel = data.items?.[0];

    if (!channel) {
      console.warn('Channel not found, using fallback format');
      return `https://www.youtube.com/channel/${channelId}`;
    }

    // Try to get the custom URL from the channel snippet
    const customUrl = channel.snippet?.customUrl;
    if (customUrl) {
      // Remove the @ symbol if present and construct the URL
      const handle = customUrl.replace('@', '');
      return `https://www.youtube.com/@${handle}`;
    }

    // If no custom URL, try to create one from the channel title
    const channelTitle = channel.snippet?.title;
    if (channelTitle) {
      const handle = channelTitle
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 30);
      
      return `https://www.youtube.com/@${handle}`;
    }

    // Fallback to the old format if we can't determine the handle
    console.warn('Could not determine handle, using fallback format');
    return `https://www.youtube.com/channel/${channelId}`;

  } catch (error) {
    console.error('Error converting channel ID to handle URL:', error);
    // Fallback to the old format
    return `https://www.youtube.com/channel/${channelId}`;
  }
}

/**
 * Extracts channel ID from various YouTube URL formats
 * @param url - YouTube URL in any format
 * @returns string | null - The channel ID or null if not found
 */
export function extractChannelIdFromUrl(url: string): string | null {
  const patterns = [
    /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/@([a-zA-Z0-9_-]+)/,
    /youtu\.be\/channel\/([a-zA-Z0-9_-]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  
  return null;
}

/**
 * Checks if a URL is already in the modern @handle format
 * @param url - YouTube URL to check
 * @returns boolean - True if URL is in @handle format
 */
export function isHandleUrl(url: string): boolean {
  return url.includes('/@');
}

/**
 * Converts any YouTube URL to the modern @handle format
 * @param url - YouTube URL in any format
 * @returns Promise<string> - The modern @handle URL format
 */
export async function convertToHandleUrl(url: string): Promise<string> {
  // If it's already in @handle format, return as is
  if (isHandleUrl(url)) {
    return url;
  }

  // Extract channel ID from the URL
  const channelId = extractChannelIdFromUrl(url);
  if (!channelId) {
    throw new Error('Could not extract channel ID from URL');
  }

  // Convert to handle format
  return await convertChannelIdToHandleUrl(channelId);
}
