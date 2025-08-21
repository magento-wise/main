import { createClient } from "jsr:@supabase/supabase-js@2";

export interface ThirdPartyTranscriptResult {
  success: boolean;
  transcript?: string;
  service?: string;
  error?: string;
  cost?: number;
}

export class ThirdPartyTranscriptService {
  private static readonly ASSEMBLY_AI_KEY = Deno.env.get("ASSEMBLY_AI_KEY");
  private static readonly OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
  private static supabase: any;

  static initialize(supabaseClient: any) {
    this.supabase = supabaseClient;
  }

  static async extractTranscript(videoId: string, videoUrl: string): Promise<ThirdPartyTranscriptResult> {
    try {
      console.log(`🔄 Attempting third-party transcript extraction for video: ${videoId}`);

      // Try AssemblyAI first (most reliable for YouTube)
      if (this.ASSEMBLY_AI_KEY) {
        const assemblyResult = await this.tryAssemblyAI(videoId, videoUrl);
        if (assemblyResult.success) {
          return assemblyResult;
        }
      }

      // Fallback to OpenAI Whisper if AssemblyAI fails
      if (this.OPENAI_API_KEY) {
        const whisperResult = await this.tryOpenAIWhisper(videoId, videoUrl);
        if (whisperResult.success) {
          return whisperResult;
        }
      }

      return {
        success: false,
        error: "No third-party services available or all services failed"
      };

    } catch (error) {
      console.error('❌ Third-party transcript extraction error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  private static async tryAssemblyAI(videoId: string, videoUrl: string): Promise<ThirdPartyTranscriptResult> {
    try {
      console.log(`🎯 Trying AssemblyAI for video: ${videoId}`);

      // Submit transcription job
      const submitResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
        method: 'POST',
        headers: {
          'Authorization': this.ASSEMBLY_AI_KEY!,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          audio_url: videoUrl,
          language_code: 'en',
          auto_highlights: false,
          auto_chapters: false,
          entity_detection: false,
          sentiment_analysis: false
        })
      });

      if (!submitResponse.ok) {
        throw new Error(`AssemblyAI submit failed: ${submitResponse.status}`);
      }

      const submitData = await submitResponse.json();
      const jobId = submitData.id;

      // Poll for completion (with timeout)
      const maxAttempts = 30; // 5 minutes max
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds

        const statusResponse = await fetch(`https://api.assemblyai.com/v2/transcript/${jobId}`, {
          headers: {
            'Authorization': this.ASSEMBLY_AI_KEY!
          }
        });

        if (!statusResponse.ok) {
          throw new Error(`AssemblyAI status check failed: ${statusResponse.status}`);
        }

        const statusData = await statusResponse.json();

        if (statusData.status === 'completed') {
          return {
            success: true,
            transcript: statusData.text,
            service: 'AssemblyAI',
            cost: 0.00025 // Approximate cost per minute
          };
        } else if (statusData.status === 'error') {
          throw new Error(`AssemblyAI transcription failed: ${statusData.error}`);
        }
      }

      throw new Error('AssemblyAI transcription timed out');

    } catch (error) {
      console.error('❌ AssemblyAI error:', error);
      return {
        success: false,
        error: `AssemblyAI failed: ${error.message}`
      };
    }
  }

  private static async tryOpenAIWhisper(videoId: string, videoUrl: string): Promise<ThirdPartyTranscriptResult> {
    try {
      console.log(`🎯 Trying OpenAI Whisper for video: ${videoId}`);

      // Note: OpenAI Whisper requires audio file download
      // This is a simplified implementation - in production you'd need to download the audio
      
      // For now, return a placeholder indicating Whisper is available
      return {
        success: false,
        error: 'OpenAI Whisper requires audio file download - not implemented yet',
        service: 'OpenAI Whisper'
      };

    } catch (error) {
      console.error('❌ OpenAI Whisper error:', error);
      return {
        success: false,
        error: `OpenAI Whisper failed: ${error.message}`
      };
    }
  }

  static async logThirdPartyUsage(videoId: string, service: string, success: boolean, cost?: number): Promise<void> {
    try {
      if (!this.supabase) {
        console.warn('Supabase client not initialized for third-party usage logging');
        return;
      }

      await this.supabase
        .from('third_party_transcript_usage')
        .insert({
          video_id: videoId,
          service: service,
          success: success,
          cost: cost || 0,
          used_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Failed to log third-party usage:', error);
    }
  }
}
