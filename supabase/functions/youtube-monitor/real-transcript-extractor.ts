/**
 * Real Transcript Extractor for YouTube Videos
 * Replaces fallback system with actual transcript extraction
 */

interface TranscriptItem {
  text: string;
  duration: number;
  offset: number;
}

interface TranscriptResult {
  transcript: string;
  confidence: number;
  source: 'youtube_captions' | 'auto_generated' | 'fallback';
  language: string;
}

export class RealTranscriptExtractor {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Extract real transcript from YouTube video
   */
  async extractRealTranscript(videoId: string): Promise<TranscriptResult | null> {
    console.log(`🎯 Starting real transcript extraction for video: ${videoId}`);

    try {
      // Method 1: Try youtube-transcript library (if available)
      const libraryResult = await this.tryYouTubeTranscriptLibrary(videoId);
      if (libraryResult) {
        console.log(`✅ Real transcript extracted via library: ${libraryResult.transcript.length} chars`);
        return libraryResult;
      }

      // Method 2: Try YouTube API captions (requires OAuth2 - implement if needed)
      const apiResult = await this.tryYouTubeAPICaption(videoId);
      if (apiResult) {
        console.log(`✅ Real transcript extracted via API: ${apiResult.transcript.length} chars`);
        return apiResult;
      }

      // Method 3: Try third-party transcript service
      const thirdPartyResult = await this.tryThirdPartyService(videoId);
      if (thirdPartyResult) {
        console.log(`✅ Real transcript extracted via third-party: ${thirdPartyResult.transcript.length} chars`);
        return thirdPartyResult;
      }

      // Method 4: Enhanced fallback with better content analysis
      console.log(`⚠️ No real transcript available for ${videoId}, using enhanced fallback`);
      return await this.generateEnhancedFallback(videoId);

    } catch (error) {
      console.error(`❌ Error in real transcript extraction for ${videoId}:`, error);
      return await this.generateEnhancedFallback(videoId);
    }
  }

  /**
   * Try using youtube-transcript library (client-side)
   */
  private async tryYouTubeTranscriptLibrary(videoId: string): Promise<TranscriptResult | null> {
    try {
      // This would require youtube-transcript npm package
      // For now, we'll simulate the call structure
      
      const response = await fetch(`https://www.youtube.com/watch?v=${videoId}`);
      const html = await response.text();
      
      // Look for transcript data in the page HTML
      const transcriptMatch = html.match(/"captions":\s*(\{[^}]+\})/);
      if (transcriptMatch) {
        // Extract and parse caption data
        // This is a simplified version - real implementation would be more complex
        const captionData = JSON.parse(transcriptMatch[1]);
        
        if (captionData && captionData.playerCaptionsTracklistRenderer) {
          const tracks = captionData.playerCaptionsTracklistRenderer.captionTracks;
          if (tracks && tracks.length > 0) {
            const firstTrack = tracks[0];
            const captionUrl = firstTrack.baseUrl;
            
            // Fetch the actual captions
            const captionResponse = await fetch(captionUrl);
            const captionXml = await captionResponse.text();
            
            const transcript = this.parseTranscriptXML(captionXml);
            if (transcript && transcript.length > 100) {
              return {
                transcript,
                confidence: firstTrack.isTranslatable ? 0.9 : 0.7,
                source: 'youtube_captions',
                language: firstTrack.languageCode || 'en'
              };
            }
          }
        }
      }
    } catch (error) {
      console.warn(`YouTube transcript library failed for ${videoId}:`, error);
    }
    
    return null;
  }

  /**
   * Try YouTube API captions endpoint (requires OAuth2)
   */
  private async tryYouTubeAPICaption(videoId: string): Promise<TranscriptResult | null> {
    try {
      // Get available captions
      const captionsResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${videoId}&key=${this.apiKey}`
      );

      if (!captionsResponse.ok) {
        return null;
      }

      const captionsData = await captionsResponse.json();
      const captions = captionsData.items || [];

      if (captions.length === 0) {
        return null;
      }

      // Find best caption track
      const bestCaption = this.selectBestCaptionTrack(captions);
      if (!bestCaption) {
        return null;
      }

      // Note: This requires OAuth2 authentication to actually download
      // For now, we acknowledge this limitation
      console.log(`🔒 Found captions for ${videoId} but OAuth2 required for download`);
      
      return null; // Cannot download without OAuth2

    } catch (error) {
      console.warn(`YouTube API captions failed for ${videoId}:`, error);
      return null;
    }
  }

  /**
   * Try third-party transcript service
   */
  private async tryThirdPartyService(videoId: string): Promise<TranscriptResult | null> {
    try {
      // This could integrate with services like:
      // - AssemblyAI
      // - Rev.ai
      // - OpenAI Whisper API
      // - Custom transcript extraction service
      
      // For now, return null as these require additional setup
      console.log(`🔌 Third-party services not configured for ${videoId}`);
      return null;
      
    } catch (error) {
      console.warn(`Third-party service failed for ${videoId}:`, error);
      return null;
    }
  }

  /**
   * Generate enhanced fallback with better content analysis
   */
  private async generateEnhancedFallback(videoId: string): Promise<TranscriptResult> {
    try {
      // Get comprehensive video metadata
      const videoResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${videoId}&key=${this.apiKey}`
      );

      if (videoResponse.ok) {
        const videoData = await videoResponse.json();
        if (videoData.items && videoData.items.length > 0) {
          const video = videoData.items[0];
          const title = video.snippet?.title || '';
          const description = video.snippet?.description || '';
          const tags = video.snippet?.tags || [];
          
          // Create more comprehensive fallback
          const enhancedContent = this.createEnhancedFallbackContent(title, description, tags, videoId);
          
          return {
            transcript: enhancedContent,
            confidence: 0.3, // Low confidence since it's fallback
            source: 'fallback',
            language: 'en'
          };
        }
      }
    } catch (error) {
      console.error(`Error creating enhanced fallback for ${videoId}:`, error);
    }

    // Ultimate fallback
    return {
      transcript: `[FALLBACK] Video analysis for ${videoId}. Real transcript extraction failed. This video requires manual review for content analysis.`,
      confidence: 0.1,
      source: 'fallback',
      language: 'en'
    };
  }

  /**
   * Create enhanced fallback content from video metadata
   */
  private createEnhancedFallbackContent(title: string, description: string, tags: string[], videoId: string): string {
    const sections = [];
    
    // Add title analysis
    if (title) {
      sections.push(`Video Title: ${title}`);
    }
    
    // Add key topics from tags
    if (tags.length > 0) {
      const topTags = tags.slice(0, 10).join(', ');
      sections.push(`Key Topics: ${topTags}`);
    }
    
    // Add description summary (first 500 chars)
    if (description) {
      const summary = description.substring(0, 500);
      sections.push(`Content Summary: ${summary}${description.length > 500 ? '...' : ''}`);
    }
    
    // Add metadata note
    sections.push(`[NOTE: This is enhanced metadata analysis for video ${videoId}. Real transcript extraction was not available.]`);
    
    return sections.join('\n\n');
  }

  /**
   * Parse transcript XML from YouTube
   */
  private parseTranscriptXML(xml: string): string {
    try {
      // Parse XML caption content
      const textMatches = xml.match(/<text[^>]*>([^<]+)<\/text>/g);
      if (!textMatches) {
        return '';
      }

      const transcriptParts = textMatches.map(match => {
        const textMatch = match.match(/<text[^>]*>([^<]+)<\/text>/);
        return textMatch ? this.cleanTranscriptText(textMatch[1]) : '';
      });

      return transcriptParts.filter(part => part.length > 0).join(' ');
    } catch (error) {
      console.error('Error parsing transcript XML:', error);
      return '';
    }
  }

  /**
   * Clean and normalize transcript text
   */
  private cleanTranscriptText(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .replace(/\[.*?\]/g, '') // Remove bracketed text like [Music]
      .replace(/\(.*?\)/g, '') // Remove parenthetical text
      .trim();
  }

  /**
   * Select the best caption track from available options
   */
  private selectBestCaptionTrack(captions: any[]): any | null {
    // Priority: manual English > manual other > auto English > auto other
    
    // Manual English
    let best = captions.find(cap => 
      !cap.snippet.trackKind?.includes('ASR') && 
      cap.snippet.language === 'en'
    );
    
    if (best) return best;
    
    // Manual any language
    best = captions.find(cap => !cap.snippet.trackKind?.includes('ASR'));
    if (best) return best;
    
    // Auto-generated English
    best = captions.find(cap => cap.snippet.language === 'en');
    if (best) return best;
    
    // Any available
    return captions.length > 0 ? captions[0] : null;
  }

  /**
   * Quality assessment of extracted transcript
   */
  assessTranscriptQuality(transcript: string, source: string): number {
    if (!transcript || transcript.length < 50) return 0.1;
    
    let score = 0.5; // Base score
    
    // Source quality
    switch (source) {
      case 'youtube_captions':
        score += 0.4;
        break;
      case 'auto_generated':
        score += 0.2;
        break;
      case 'fallback':
        score = 0.3;
        break;
    }
    
    // Length quality
    if (transcript.length > 500) score += 0.1;
    if (transcript.length > 1500) score += 0.1;
    
    // Content quality indicators
    const wordCount = transcript.split(' ').length;
    if (wordCount > 100) score += 0.1;
    if (wordCount > 300) score += 0.1;
    
    // Fallback penalty
    if (transcript.includes('[FALLBACK]')) score = Math.min(score, 0.3);
    
    return Math.min(score, 1.0);
  }
}