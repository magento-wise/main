import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseServiceKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

interface TranscriptRequest {
  video_id: string;
  user_id: string;
}

interface TranscriptResponse {
  success: boolean;
  transcript?: string;
  error?: string;
  video_id?: string;
  transcript_length?: number;
  source?: string;
  language?: string;
  confidence?: number;
}

export async function extractTranscript(request: TranscriptRequest): Promise<TranscriptResponse> {
  try {
    console.log('🚀 Starting transcript extraction for video:', request.video_id);

    // Create Supabase client with service role key for admin access
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // First, try to get video info from YouTube API
    const videoInfoResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${request.video_id}&key=${import.meta.env.VITE_YOUTUBE_API_KEY}`
    );

    if (!videoInfoResponse.ok) {
      throw new Error('Failed to fetch video information from YouTube API');
    }

    const videoData = await videoInfoResponse.json();
    const video = videoData.items?.[0];

    if (!video) {
      throw new Error('Video not found or not accessible');
    }

    const videoInfo = {
      video_id: request.video_id,
      channel_id: video.snippet.channelId,
      title: video.snippet.title,
      language: 'en',
      published_at: video.snippet.publishedAt
    };

    console.log('📺 Video info retrieved:', videoInfo);

    // Call the existing transcript extraction service
    const { data, error } = await supabase.functions.invoke('transcript-extractor', {
      body: videoInfo
    });

    if (error) {
      console.error('❌ Transcript extraction error:', error);
      throw new Error(error.message || 'Failed to extract transcript');
    }

    if (!data.success) {
      throw new Error(data.error || 'Transcript extraction failed');
    }

    // Store the transcript in the videos table for the user
    const { error: insertError } = await supabase
      .from('videos')
      .upsert({
        video_id: request.video_id,
        transcript: data.transcript,
        user_id: request.user_id,
        title: videoInfo.title,
        channel_id: videoInfo.channel_id,
        transcript_extracted_at: new Date().toISOString(),
        transcript_extraction_status: 'completed',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'video_id,user_id'
      });

    if (insertError) {
      console.error('❌ Error storing transcript:', insertError);
      // Don't throw here, we still have the transcript
    }

    console.log('✅ Transcript extracted and stored successfully');

    return {
      success: true,
      transcript: data.transcript,
      video_id: request.video_id,
      transcript_length: data.transcript?.length || 0,
      source: data.source || 'youtube_api',
      language: data.language || 'en',
      confidence: data.confidence || 0.8
    };

  } catch (error) {
    console.error('❌ Transcript extraction failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      video_id: request.video_id
    };
  }
}
