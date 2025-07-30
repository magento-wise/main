import { supabase } from './supabase';

/**
 * Centralized transcript management utilities
 * All transcript operations should go through these functions
 */

export interface VideoTranscript {
  video_id: string;
  title?: string;
  channel_name?: string;
  transcript: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Get transcript for a specific video from centralized storage
 */
export async function getVideoTranscript(videoId: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('videos')
      .select('transcript')
      .eq('video_id', videoId)
      .single();

    if (error) {
      console.error('Error fetching transcript:', error);
      return null;
    }

    return data?.transcript || null;
  } catch (error) {
    console.error('Error in getVideoTranscript:', error);
    return null;
  }
}

/**
 * Update transcript for a specific video in centralized storage
 */
export async function updateVideoTranscript(videoId: string, transcript: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('videos')
      .upsert({
        video_id: videoId,
        transcript: transcript,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'video_id'
      });

    if (error) {
      console.error('Error updating transcript:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in updateVideoTranscript:', error);
    return false;
  }
}

/**
 * Get all transcripts for a user's videos
 */
export async function getUserVideoTranscripts(userId: string): Promise<VideoTranscript[]> {
  try {
    const { data, error } = await supabase
      .from('videos')
      .select('video_id, title, channel_name, transcript, created_at, updated_at')
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '');

    if (error) {
      console.error('Error fetching user transcripts:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getUserVideoTranscripts:', error);
    return [];
  }
}

/**
 * Check if a video has a transcript
 */
export async function hasVideoTranscript(videoId: string): Promise<boolean> {
  const transcript = await getVideoTranscript(videoId);
  return transcript !== null && transcript.trim() !== '';
}

/**
 * Get transcript with fallback to other tables (for backward compatibility)
 */
export async function getTranscriptWithFallback(videoId: string): Promise<string | null> {
  // First try centralized storage
  let transcript = await getVideoTranscript(videoId);
  
  if (transcript) {
    return transcript;
  }

  // Fallback to content_queue (deprecated)
  try {
    const { data, error } = await supabase
      .from('content_queue')
      .select('transcript')
      .eq('video_id', videoId)
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '')
      .single();

    if (!error && data?.transcript) {
      // Migrate to centralized storage
      await updateVideoTranscript(videoId, data.transcript);
      return data.transcript;
    }
  } catch (error) {
    console.error('Error in content_queue fallback:', error);
  }

  // Fallback to articles table (deprecated)
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('transcript')
      .eq('video_id', videoId)
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '')
      .single();

    if (!error && data?.transcript) {
      // Migrate to centralized storage
      await updateVideoTranscript(videoId, data.transcript);
      return data.transcript;
    }
  } catch (error) {
    console.error('Error in articles fallback:', error);
  }

  return null;
}

/**
 * Migrate all transcripts to centralized storage
 */
export async function migrateAllTranscripts(): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  try {
    // Migrate from content_queue
    const { data: queueData, error: queueError } = await supabase
      .from('content_queue')
      .select('video_id, transcript')
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '');

    if (!queueError && queueData) {
      for (const item of queueData) {
        const result = await updateVideoTranscript(item.video_id, item.transcript);
        if (result) success++;
        else failed++;
      }
    }

    // Migrate from articles
    const { data: articlesData, error: articlesError } = await supabase
      .from('articles')
      .select('video_id, transcript')
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '');

    if (!articlesError && articlesData) {
      for (const item of articlesData) {
        const result = await updateVideoTranscript(item.video_id, item.transcript);
        if (result) success++;
        else failed++;
      }
    }

  } catch (error) {
    console.error('Error in migrateAllTranscripts:', error);
    failed++;
  }

  return { success, failed };
} 