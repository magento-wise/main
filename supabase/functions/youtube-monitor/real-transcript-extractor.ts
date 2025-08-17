import { createClient } from '@supabase/supabase-url';

interface TranscriptResult {
  transcript: string;
  language: string;
  confidence: number;
  source: 'youtube_captions' | 'youtube_auto' | 'third_party' | 'fallback';
  quality_score: number;
}

export class RealTranscriptExtractor {
  private supabase: any;
  private youtubeApiKey: string;

  constructor(supabaseUrl: string, supabaseKey: string, youtubeApiKey: string) {
    this.supabase = createClient(supabaseUrl, supabaseKey);
    this.youtubeApiKey = youtubeApiKey;
  }

  /**
   * Extract real transcript from YouTube video using multiple methods
   */
  async extractRealTranscript(videoId: string): Promise<TranscriptResult | null> {
    console.log(`🎯 Starting real transcript extraction for video: ${videoId}`);

    try {
      // Method 1: Try YouTube Captions API (requires OAuth2)
      const captionsResult = await this.tryYouTubeCaptionsAPI(videoId);
      if (captionsResult) {
        console.log(`✅ Successfully extracted real captions for ${videoId}`);
        return captionsResult;
      }

      // Method 2: Try YouTube Transcript API (third-party service)
      const transcriptResult = await this.tryYouTubeTranscriptAPI(videoId);
      if (transcriptResult) {
        console.log(`✅ Successfully extracted transcript via API for ${videoId}`);
        return transcriptResult;
      }

      // Method 3: Try AssemblyAI or OpenAI Whisper (if configured)
      const aiResult = await this.tryAITranscription(videoId);
      if (aiResult) {
        console.log(`✅ Successfully extracted transcript via AI for ${videoId}`);
        return aiResult;
      }

      // Method 4: Fallback to video metadata (last resort)
      console.log(`⚠️ No real transcript available for ${videoId}, using fallback`);
      return await this.createFallbackTranscript(videoId);

    } catch (error) {
      console.error(`❌ Error extracting transcript for ${videoId}:`, error);
      return await this.createFallbackTranscript(videoId);
    }
  }

  /**
   * Method 1: YouTube Captions API (requires OAuth2)
   */
  private async tryYouTubeCaptionsAPI(videoId: string): Promise<TranscriptResult | null> {
    try {
      // This requires OAuth2 authentication - implement if you have OAuth2 setup
      console.log(`🔐 Attempting YouTube Captions API for ${videoId} (requires OAuth2)`);
      
      // For now, return null to try other methods
      // TODO: Implement OAuth2 authentication for YouTube Captions API
      return null;
    } catch (error) {
      console.log(`⚠️ YouTube Captions API failed for ${videoId}:`, error);
      return null;
    }
  }

  /**
   * Method 2: YouTube Transcript API (third-party service)
   */
  private async tryYouTubeTranscriptAPI(videoId: string): Promise<TranscriptResult | null> {
    try {
      console.log(`🌐 Attempting YouTube Transcript API for ${videoId}`);
      
      // Use youtube-transcript-api or similar service
      const response = await fetch(`https://youtube-transcript-api.vercel.app/api/transcript?videoId=${videoId}`);
      
      if (response.ok) {
        const data = await response.json();
        
        if (data.transcript && data.transcript.length > 0) {
          const transcript = data.transcript
            .map((item: any) => item.text)
            .join(' ')
            .trim();

          if (transcript.length > 50) { // Minimum meaningful length
            return {
              transcript: this.cleanTranscriptText(transcript),
              language: data.language || 'en',
              confidence: 0.85,
              source: 'youtube_captions',
              quality_score: this.assessTranscriptQuality(transcript, 'youtube_captions')
            };
          }
        }
      }
      
      return null;
    } catch (error) {
      console.log(`⚠️ YouTube Transcript API failed for ${videoId}:`, error);
      return null;
    }
  }

  /**
   * Method 3: AI Transcription (AssemblyAI or OpenAI Whisper)
   */
  private async tryAITranscription(videoId: string): Promise<TranscriptResult | null> {
    try {
      console.log(`🤖 Attempting AI transcription for ${videoId}`);
      
      // Get video audio URL (requires additional setup)
      const audioUrl = await this.getVideoAudioUrl(videoId);
      if (!audioUrl) {
        return null;
      }

      // Try AssemblyAI first
      const assemblyResult = await this.tryAssemblyAI(audioUrl);
      if (assemblyResult) {
        return assemblyResult;
      }

      // Try OpenAI Whisper as fallback
      const whisperResult = await this.tryOpenAIWhisper(audioUrl);
      if (whisperResult) {
        return whisperResult;
      }

      return null;
    } catch (error) {
      console.log(`⚠️ AI transcription failed for ${videoId}:`, error);
      return null;
    }
  }

  /**
   * Get video audio URL for AI transcription
   */
  private async getVideoAudioUrl(videoId: string): Promise<string | null> {
    try {
      // This would require youtube-dl or similar library
      // For now, return null to skip AI transcription
      console.log(`📹 Audio URL extraction not implemented for ${videoId}`);
      return null;
    } catch (error) {
      console.log(`⚠️ Failed to get audio URL for ${videoId}:`, error);
      return null;
    }
  }

  /**
   * Try AssemblyAI transcription
   */
  private async tryAssemblyAI(audioUrl: string): Promise<TranscriptResult | null> {
    try {
      // Check if AssemblyAI key is configured
      const { data: keys } = await this.supabase
        .from('platform_api_keys')
        .select('api_key')
        .eq('provider', 'assemblyai')
        .eq('status', 'active')
        .single();

      if (!keys?.api_key) {
        return null;
      }

      // AssemblyAI transcription implementation
      // This would require the actual API call
      console.log(`🎙️ AssemblyAI transcription not fully implemented`);
      return null;
    } catch (error) {
      console.log(`⚠️ AssemblyAI transcription failed:`, error);
      return null;
    }
  }

  /**
   * Try OpenAI Whisper transcription
   */
  private async tryOpenAIWhisper(audioUrl: string): Promise<TranscriptResult | null> {
    try {
      // Check if OpenAI key is configured
      const { data: keys } = await this.supabase
        .from('platform_api_keys')
        .select('api_key')
        .eq('provider', 'openai')
        .eq('status', 'active')
        .single();

      if (!keys?.api_key) {
        return null;
      }

      // OpenAI Whisper transcription implementation
      // This would require the actual API call
      console.log(`🎙️ OpenAI Whisper transcription not fully implemented`);
      return null;
    } catch (error) {
      console.log(`⚠️ OpenAI Whisper transcription failed:`, error);
      return null;
    }
  }

  /**
   * Create fallback transcript from video metadata
   */
  private async createFallbackTranscript(videoId: string): Promise<TranscriptResult> {
    try {
      console.log(`📋 Creating fallback transcript for ${videoId}`);
      
      // Get video details from YouTube API
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${this.youtubeApiKey}`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data.items && data.items.length > 0) {
          const video = data.items[0];
          const title = video.snippet?.title || '';
          const description = video.snippet?.description || '';
          
          // Create meaningful fallback content
          const fallbackContent = this.createMeaningfulFallback(title, description);
          
          return {
            transcript: fallbackContent,
            language: 'en',
            confidence: 0.3, // Low confidence for fallback
            source: 'fallback',
            quality_score: this.assessTranscriptQuality(fallbackContent, 'fallback')
          };
        }
      }
      
      // Ultimate fallback
      return {
        transcript: `[FALLBACK] Video analysis for ${videoId}`,
        language: 'en',
        confidence: 0.1,
        source: 'fallback',
        quality_score: 0.1
      };
    } catch (error) {
      console.error(`❌ Error creating fallback transcript for ${videoId}:`, error);
      return {
        transcript: `[ERROR] Failed to extract transcript for ${videoId}`,
        language: 'en',
        confidence: 0.0,
        source: 'fallback',
        quality_score: 0.0
      };
    }
  }

  /**
   * Create meaningful fallback content from title and description
   */
  private createMeaningfulFallback(title: string, description: string): string {
    // Extract key information from description
    const lines = description.split('\n').filter(line => line.trim().length > 0);
    const meaningfulLines = lines.slice(0, 5); // Take first 5 meaningful lines
    
    let fallback = title;
    
    if (meaningfulLines.length > 0) {
      fallback += '. ' + meaningfulLines.join('. ');
    }
    
    // Clean and limit length
    fallback = this.cleanTranscriptText(fallback);
    return fallback.substring(0, 1000); // Limit to 1000 characters
  }

  /**
   * Assess transcript quality based on content and source
   */
  private assessTranscriptQuality(transcript: string, source: string): number {
    if (!transcript || transcript.length < 10) {
      return 0.0;
    }

    let baseScore = 0.0;

    // Base score by source
    switch (source) {
      case 'youtube_captions':
        baseScore = 0.9;
        break;
      case 'youtube_auto':
        baseScore = 0.7;
        break;
      case 'third_party':
        baseScore = 0.8;
        break;
      case 'fallback':
        baseScore = 0.3;
        break;
      default:
        baseScore = 0.5;
    }

    // Adjust based on content quality
    const wordCount = transcript.split(' ').length;
    const hasPunctuation = /[.!?]/.test(transcript);
    const hasCapitalization = /[A-Z]/.test(transcript);
    const hasNumbers = /\d/.test(transcript);
    
    let qualityMultiplier = 1.0;
    
    if (wordCount > 50) qualityMultiplier += 0.1;
    if (wordCount > 100) qualityMultiplier += 0.1;
    if (hasPunctuation) qualityMultiplier += 0.1;
    if (hasCapitalization) qualityMultiplier += 0.05;
    if (hasNumbers) qualityMultiplier += 0.05;

    // Penalize for common fallback indicators
    if (transcript.includes('[FALLBACK]')) qualityMultiplier *= 0.5;
    if (transcript.includes('[ERROR]')) qualityMultiplier *= 0.3;
    if (transcript.length < 50) qualityMultiplier *= 0.7;

    return Math.min(1.0, baseScore * qualityMultiplier);
  }

  /**
   * Clean transcript text
   */
  private cleanTranscriptText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\[.*?\]/g, '') // Remove text in brackets (like [Music])
      .replace(/\(.*?\)/g, '') // Remove text in parentheses
      .replace(/[^\w\s.,!?-]/g, '') // Keep only alphanumeric, spaces, and basic punctuation
      .trim();
  }

  /**
   * Store transcript in database
   */
  async storeTranscript(videoId: string, result: TranscriptResult): Promise<void> {
    try {
      await this.supabase
        .from('youtube_transcript_master')
        .upsert({
          video_id: videoId,
          language: result.language,
          transcript: result.transcript,
          source: result.source,
          confidence: result.confidence,
          quality_score: result.quality_score,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'video_id,language'
        });

      console.log(`✅ Stored transcript for ${videoId} with quality score: ${result.quality_score}`);
    } catch (error) {
      console.error(`❌ Error storing transcript for ${videoId}:`, error);
    }
  }
}
