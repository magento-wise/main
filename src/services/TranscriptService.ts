import { supabase } from "@/integrations/supabase/client";

export interface TranscriptData {
  video_id: string;
  transcript: string;
  created_at: string;
}

export const TranscriptService = {
  async getTranscript(videoId: string): Promise<TranscriptData | null> {
    try {
      const { data, error } = await supabase
        .from('youtube_transcript_master')
        .select('video_id, transcript, created_at')
        .eq('video_id', videoId)
        .single();

      if (error) {
        console.error('Error fetching transcript:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in getTranscript:', error);
      return null;
    }
  },

  async getTranscriptsForVideos(videoIds: string[]): Promise<Record<string, TranscriptData>> {
    try {
      const { data, error } = await supabase
        .from('youtube_transcript_master')
        .select('video_id, transcript, created_at')
        .in('video_id', videoIds);

      if (error) {
        console.error('Error fetching transcripts:', error);
        return {};
      }

      // Convert array to object with video_id as key
      const transcriptMap: Record<string, TranscriptData> = {};
      data?.forEach(transcript => {
        transcriptMap[transcript.video_id] = transcript;
      });

      return transcriptMap;
    } catch (error) {
      console.error('Error in getTranscriptsForVideos:', error);
      return {};
    }
  }
};
