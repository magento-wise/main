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
  user_id: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Get transcript for a specific video from centralized storage (user-specific)
 */
export async function getVideoTranscript(videoId: string, userId?: string): Promise<string | null> {
  try {
    let query = supabase
      .from('videos')
      .select('transcript')
      .eq('video_id', videoId);

    // If userId is provided, filter by user for security
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query.single();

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
 * Update transcript for a specific video in centralized storage (user-specific)
 */
export async function updateVideoTranscript(videoId: string, transcript: string, userId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('videos')
      .upsert({
        video_id: videoId,
        transcript: transcript,
        user_id: userId,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,video_id'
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
 * Get all transcripts for the current user's videos
 */
export async function getUserVideoTranscripts(): Promise<VideoTranscript[]> {
  try {
    const { data, error } = await supabase
      .from('videos')
      .select('video_id, title, channel_name, transcript, user_id, created_at, updated_at')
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
 * Get all transcripts for a specific user (admin function)
 */
export async function getTranscriptsByUserId(userId: string): Promise<VideoTranscript[]> {
  try {
    const { data, error } = await supabase
      .from('videos')
      .select('video_id, title, channel_name, transcript, user_id, created_at, updated_at')
      .eq('user_id', userId)
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '');

    if (error) {
      console.error('Error fetching transcripts by user ID:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getTranscriptsByUserId:', error);
    return [];
  }
}

/**
 * Check if a video has a transcript (user-specific)
 */
export async function hasVideoTranscript(videoId: string, userId?: string): Promise<boolean> {
  const transcript = await getVideoTranscript(videoId, userId);
  return transcript !== null && transcript.trim() !== '';
}

/**
 * Get transcript with fallback to other tables (for backward compatibility)
 */
export async function getTranscriptWithFallback(videoId: string, userId?: string): Promise<string | null> {
  // First try centralized storage
  let transcript = await getVideoTranscript(videoId, userId);
  
  if (transcript) {
    return transcript;
  }

  // Fallback to content_queue (deprecated) - only if userId matches
  if (userId) {
    try {
      const { data, error } = await supabase
        .from('content_queue')
        .select('transcript')
        .eq('video_id', videoId)
        .eq('client_id', userId)
        .not('transcript', 'is', null)
        .not('transcript', 'eq', '')
        .single();

      if (!error && data?.transcript) {
        // Migrate to centralized storage
        await updateVideoTranscript(videoId, data.transcript, userId);
        return data.transcript;
      }
    } catch (error) {
      console.error('Error in content_queue fallback:', error);
    }
  }

  // Fallback to articles table (deprecated) - only if userId matches
  if (userId) {
    try {
      const { data, error } = await supabase
        .from('articles')
        .select('transcript')
        .eq('video_id', videoId)
        .eq('customer_id', userId)
        .not('transcript', 'is', null)
        .not('transcript', 'eq', '')
        .single();

      if (!error && data?.transcript) {
        // Migrate to centralized storage
        await updateVideoTranscript(videoId, data.transcript, userId);
        return data.transcript;
      }
    } catch (error) {
      console.error('Error in articles fallback:', error);
    }
  }

  return null;
}

/**
 * Migrate all transcripts to centralized storage (user-specific)
 */
export async function migrateAllTranscripts(userId?: string): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  try {
    // Migrate from content_queue
    let queueQuery = supabase
      .from('content_queue')
      .select('video_id, transcript, client_id')
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '');

    if (userId) {
      queueQuery = queueQuery.eq('client_id', userId);
    }

    const { data: queueData, error: queueError } = await queueQuery;

    if (!queueError && queueData) {
      for (const item of queueData) {
        if (item.client_id) {
          const result = await updateVideoTranscript(item.video_id, item.transcript, item.client_id);
          if (result) success++;
          else failed++;
        }
      }
    }

    // Migrate from articles
    let articlesQuery = supabase
      .from('articles')
      .select('video_id, transcript, customer_id')
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '');

    if (userId) {
      articlesQuery = articlesQuery.eq('customer_id', userId);
    }

    const { data: articlesData, error: articlesError } = await articlesQuery;

    if (!articlesError && articlesData) {
      for (const item of articlesData) {
        if (item.customer_id) {
          const result = await updateVideoTranscript(item.video_id, item.transcript, item.customer_id);
          if (result) success++;
          else failed++;
        }
      }
    }

  } catch (error) {
    console.error('Error in migrateAllTranscripts:', error);
    failed++;
  }

  return { success, failed };
}

/**
 * Delete transcript for a specific video (user-specific)
 */
export async function deleteVideoTranscript(videoId: string, userId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('videos')
      .delete()
      .eq('video_id', videoId)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting transcript:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in deleteVideoTranscript:', error);
    return false;
  }
}

/**
 * Get transcript statistics for a user
 */
export async function getTranscriptStats(userId: string): Promise<{
  totalTranscripts: number;
  totalCharacters: number;
  averageLength: number;
  lastUpdated: string | null;
}> {
  try {
    const { data, error } = await supabase
      .from('videos')
      .select('transcript, updated_at')
      .eq('user_id', userId)
      .not('transcript', 'is', null)
      .not('transcript', 'eq', '');

    if (error) {
      console.error('Error fetching transcript stats:', error);
      return { totalTranscripts: 0, totalCharacters: 0, averageLength: 0, lastUpdated: null };
    }

    const transcripts = data || [];
    const totalTranscripts = transcripts.length;
    const totalCharacters = transcripts.reduce((sum, t) => sum + (t.transcript?.length || 0), 0);
    const averageLength = totalTranscripts > 0 ? Math.round(totalCharacters / totalTranscripts) : 0;
    const lastUpdated = transcripts.length > 0 
      ? transcripts.reduce((latest, t) => 
          t.updated_at && (!latest || t.updated_at > latest) ? t.updated_at : latest, null)
      : null;

    return { totalTranscripts, totalCharacters, averageLength, lastUpdated };
  } catch (error) {
    console.error('Error in getTranscriptStats:', error);
    return { totalTranscripts: 0, totalCharacters: 0, averageLength: 0, lastUpdated: null };
  }
} 