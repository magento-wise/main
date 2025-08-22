/**
 * Enhanced YouTube Transcript Service
 * Provides multiple fallback methods for transcript extraction
 */

export class EnhancedTranscriptService {
  private apiManager: any;
  private supabase: any;
  
  constructor(apiManager: any, supabase?: any) {
    this.apiManager = apiManager;
    this.supabase = supabase;
  }

  /**
   * Extract transcript using multiple fallback methods
   */
  async extractTranscript(videoId: string, userId?: string): Promise<string> {
    console.log(`🎯 Starting enhanced transcript extraction for video: ${videoId}`);
    
    let transcript: string | null = null;
    let source = 'fallback';
    let confidence = 0.3;
    
    // Method 1: Try YouTube Caption API (official but limited)
    try {
      const captionTranscript = await this.extractViaYouTubeCaptionAPI(videoId);
      if (captionTranscript && captionTranscript.length > 100) {
        console.log(`✅ SUCCESS: YouTube Caption API - ${captionTranscript.length} chars`);
        transcript = captionTranscript;
        source = 'youtube_captions';
        confidence = 0.9;
      }
    } catch (error) {
      console.log(`❌ YouTube Caption API failed: ${error.message}`);
    }

    // Method 2: Try third-party transcript extraction (if available)
    if (!transcript) {
      try {
        const thirdPartyTranscript = await this.extractViaThirdPartyService(videoId);
        if (thirdPartyTranscript && thirdPartyTranscript.length > 100) {
          console.log(`✅ SUCCESS: Third-party service - ${thirdPartyTranscript.length} chars`);
          transcript = thirdPartyTranscript;
          source = 'third_party';
          confidence = 0.8;
        }
      } catch (error) {
        console.log(`❌ Third-party service failed: ${error.message}`);
      }
    }

    // Method 3: Extract from video metadata
    if (!transcript) {
      try {
        const metadataTranscript = await this.extractFromVideoMetadata(videoId);
        if (metadataTranscript && metadataTranscript.length > 100) {
          console.log(`✅ SUCCESS: Video metadata - ${metadataTranscript.length} chars`);
          transcript = metadataTranscript;
          source = 'youtube_auto';
          confidence = 0.6;
        }
      } catch (error) {
        console.log(`❌ Video metadata extraction failed: ${error.message}`);
      }
    }

    // Method 4: Fallback to AI-generated content based on title
    if (!transcript) {
      console.log(`⚠️ All extraction methods failed, using AI fallback`);
      transcript = await this.generateAIFallbackTranscript(videoId);
      source = 'fallback';
      confidence = 0.3;
    }

    // Store the extracted transcript in youtube_transcript_master table
    if (transcript && this.supabase) {
      await this.storeTranscript(videoId, transcript, source, confidence, userId);
    }

    return transcript || '';
  }

  /**
   * Method 1: YouTube Caption API extraction
   */
  private async extractViaYouTubeCaptionAPI(videoId: string): Promise<string | null> {
    const apiKey = this.apiManager.getCurrentApiKey();
    
    // Get captions list
    const captionsUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${videoId}&key=${apiKey}`;
    const response = await fetch(captionsUrl);
    
    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        await this.apiManager.rotateToNextKey();
        throw new Error(`QUOTA_EXCEEDED:${response.status}`);
      }
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    await this.apiManager.updateApiKeyUsage(this.apiManager.getCurrentKeyInfo().id, 1);
    
    if (!data.items || data.items.length === 0) {
      throw new Error('No captions available');
    }
    
    // For now, return indication that captions exist
    // Full implementation would require OAuth2 for caption download
    throw new Error('Caption download requires OAuth2 authentication');
  }

    try {
      console.log(`🌐 Attempting youtube-transcript-api for video: ${videoId}`);
      
      // Method 2a: Try youtube-transcript API service
      const transcriptApiResult = await this.tryYouTubeTranscriptAPI(videoId);
      if (transcriptApiResult) {
        return transcriptApiResult;
      }
      
      // Method 2b: Try alternative transcript services
      const alternativeResult = await this.tryAlternativeTranscriptServices(videoId);
      if (alternativeResult) {
        return alternativeResult;
      }
      
      throw new Error('All third-party services failed or unavailable');
      
    } catch (error) {
      console.log(`⚠️ Third-party transcript extraction failed: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Try YouTube Transcript API (third-party service)
   */
  private async tryYouTubeTranscriptAPI(videoId: string): Promise<string | null> {
    try {
      // Try multiple public transcript API endpoints
      const apiEndpoints = [
        `https://youtube-transcript-api.vercel.app/api/transcript?videoId=${videoId}`,
        `https://youtube-transcript.p.rapidapi.com/youtube-transcript?videoId=${videoId}`,
        `https://youtube-scraper-api.vercel.app/api/transcript/${videoId}`
      ];
      
      for (const endpoint of apiEndpoints) {
        try {
          console.log(`🔍 Trying transcript API: ${endpoint.split('.')[1]}`);
          
          const response = await fetch(endpoint, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; TranscriptExtractor/1.0)',
              'Accept': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            
            // Handle different API response formats
            let transcript: string | null = null;
            
            if (data.transcript && Array.isArray(data.transcript)) {
              // Format: {transcript: [{text: "...", start: 0}]}
              transcript = data.transcript.map((item: any) => item.text).join(' ');
            } else if (data.text) {
              // Format: {text: "full transcript"}
              transcript = data.text;
            } else if (Array.isArray(data)) {
              // Format: [{text: "..."}]
              transcript = data.map((item: any) => item.text || item.content).join(' ');
            } else if (typeof data === 'string') {
              // Format: "full transcript string"
              transcript = data;
            }
            
            if (transcript && transcript.trim().length > 100) {
              const cleanedTranscript = this.cleanTranscriptText(transcript);
              console.log(`✅ SUCCESS: Retrieved transcript from API (${cleanedTranscript.length} chars)`);
              return cleanedTranscript;
            }
          }
        } catch (apiError) {
          console.log(`❌ API endpoint failed: ${apiError.message}`);
          continue;
        }
      }
      
      return null;
    } catch (error) {
      console.log(`❌ YouTube Transcript API extraction failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Try alternative transcript extraction methods
   */
  private async tryAlternativeTranscriptServices(videoId: string): Promise<string | null> {
    try {
      // Method: Extract from YouTube's own subtitle/caption tracks using different approach
      const youtubeDirectResult = await this.tryYouTubeDirectSubtitles(videoId);
      if (youtubeDirectResult) {
        return youtubeDirectResult;
      }
      
      return null;
    } catch (error) {
      console.log(`❌ Alternative transcript services failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Try to extract subtitles directly from YouTube's subtitle endpoints
   */
  private async tryYouTubeDirectSubtitles(videoId: string): Promise<string | null> {
    try {
      console.log(`📺 Attempting direct YouTube subtitle extraction for: ${videoId}`);
      
      // This method attempts to extract auto-generated captions from YouTube's public endpoints
      // Note: This is a simplified approach and may need adjustments based on YouTube's current API
      
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      
      // Try to get the video page to extract subtitle information
      const response = await fetch(videoUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      if (response.ok) {
        const html = await response.text();
        
        // Look for auto-generated captions in the page source
        const captionMatches = html.match(/"captions":\{.*?"playerCaptionsTracklistRenderer".*?\}/s);
        
        if (captionMatches) {
          console.log(`📝 Found potential caption data in video page`);
          // For now, return null as this requires more complex parsing
          // This is a placeholder for future implementation
        }
      }
      
      return null;
    } catch (error) {
      console.log(`❌ Direct YouTube subtitle extraction failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Clean and normalize transcript text
   */
  private cleanTranscriptText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\[.*?\]/g, '') // Remove text in brackets (like [Music])
      .replace(/\(.*?\)/g, '') // Remove text in parentheses for timestamps
      .replace(/[^\w\s.,!?\-'"]/g, '') // Keep only alphanumeric, spaces, and basic punctuation
      .trim();
>>>>>>> Stashed changes
  /**
   * Method 2: Third-party transcript service
   * This would integrate with services like youtube-transcript-api or similar
   */
  private async extractViaThirdPartyService(videoId: string): Promise<string | null> {
    try {
      console.log(`🌐 Attempting youtube-transcript-api for video: ${videoId}`);
      
      // Method 2a: Try youtube-transcript API service
      const transcriptApiResult = await this.tryYouTubeTranscriptAPI(videoId);
      if (transcriptApiResult) {
        return transcriptApiResult;
      }
      
      // Method 2b: Try alternative transcript services
      const alternativeResult = await this.tryAlternativeTranscriptServices(videoId);
      if (alternativeResult) {
        return alternativeResult;
      }
      
      throw new Error('All third-party services failed or unavailable');
      
    } catch (error) {
      console.log(`⚠️ Third-party transcript extraction failed: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Try YouTube Transcript API (third-party service)
   */
  private async tryYouTubeTranscriptAPI(videoId: string): Promise<string | null> {
    try {
      // Try multiple public transcript API endpoints
      const apiEndpoints = [
        `https://youtube-transcript-api.vercel.app/api/transcript?videoId=${videoId}`,
        `https://youtube-transcript.p.rapidapi.com/youtube-transcript?videoId=${videoId}`,
        `https://youtube-scraper-api.vercel.app/api/transcript/${videoId}`
      ];
      
      for (const endpoint of apiEndpoints) {
        try {
          console.log(`🔍 Trying transcript API: ${endpoint.split('.')[1]}`);
          
          const response = await fetch(endpoint, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; TranscriptExtractor/1.0)',
              'Accept': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            
            // Handle different API response formats
            let transcript: string | null = null;
            
            if (data.transcript && Array.isArray(data.transcript)) {
              // Format: {transcript: [{text: "...", start: 0}]}
              transcript = data.transcript.map((item: any) => item.text).join(' ');
            } else if (data.text) {
              // Format: {text: "full transcript"}
              transcript = data.text;
            } else if (Array.isArray(data)) {
              // Format: [{text: "..."}]
              transcript = data.map((item: any) => item.text || item.content).join(' ');
            } else if (typeof data === 'string') {
              // Format: "full transcript string"
              transcript = data;
            }
            
            if (transcript && transcript.trim().length > 100) {
              const cleanedTranscript = this.cleanTranscriptText(transcript);
              console.log(`✅ SUCCESS: Retrieved transcript from API (${cleanedTranscript.length} chars)`);
              return cleanedTranscript;
            }
          }
        } catch (apiError) {
          console.log(`❌ API endpoint failed: ${apiError.message}`);
          continue;
        }
      }
      
      return null;
    } catch (error) {
      console.log(`❌ YouTube Transcript API extraction failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Try alternative transcript extraction methods
   */
  private async tryAlternativeTranscriptServices(videoId: string): Promise<string | null> {
    try {
      // Method: Extract from YouTube's own subtitle/caption tracks using different approach
      const youtubeDirectResult = await this.tryYouTubeDirectSubtitles(videoId);
      if (youtubeDirectResult) {
        return youtubeDirectResult;
      }
      
      return null;
    } catch (error) {
      console.log(`❌ Alternative transcript services failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Try to extract subtitles directly from YouTube's subtitle endpoints
   */
  private async tryYouTubeDirectSubtitles(videoId: string): Promise<string | null> {
    try {
      console.log(`📺 Attempting direct YouTube subtitle extraction for: ${videoId}`);
      
      // This method attempts to extract auto-generated captions from YouTube's public endpoints
      // Note: This is a simplified approach and may need adjustments based on YouTube's current API
      
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      
      // Try to get the video page to extract subtitle information
      const response = await fetch(videoUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      if (response.ok) {
        const html = await response.text();
        
        // Look for auto-generated captions in the page source
        const captionMatches = html.match(/"captions":\{.*?"playerCaptionsTracklistRenderer".*?\}/s);
        
        if (captionMatches) {
          console.log(`📝 Found potential caption data in video page`);
          // For now, return null as this requires more complex parsing
          // This is a placeholder for future implementation
        }
      }
      
      return null;
    } catch (error) {
      console.log(`❌ Direct YouTube subtitle extraction failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Clean and normalize transcript text
   */
  private cleanTranscriptText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\[.*?\]/g, '') // Remove text in brackets (like [Music])
      .replace(/\(.*?\)/g, '') // Remove text in parentheses for timestamps
      .replace(/[^\w\s.,!?\-'"]/g, '') // Keep only alphanumeric, spaces, and basic punctuation
      .trim();
=======
    try {
      console.log(`🌐 Attempting youtube-transcript-api for video: ${videoId}`);
      
      // Method 2a: Try youtube-transcript API service
      const transcriptApiResult = await this.tryYouTubeTranscriptAPI(videoId);
      if (transcriptApiResult) {
        return transcriptApiResult;
      }
      
      // Method 2b: Try alternative transcript services
      const alternativeResult = await this.tryAlternativeTranscriptServices(videoId);
      if (alternativeResult) {
        return alternativeResult;
      }
      
      throw new Error('All third-party services failed or unavailable');
      
    } catch (error) {
      console.log(`⚠️ Third-party transcript extraction failed: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Try YouTube Transcript API (third-party service)
   */
  private async tryYouTubeTranscriptAPI(videoId: string): Promise<string | null> {
    try {
      // Try multiple public transcript API endpoints
      const apiEndpoints = [
        `https://youtube-transcript-api.vercel.app/api/transcript?videoId=${videoId}`,
        `https://youtube-transcript.p.rapidapi.com/youtube-transcript?videoId=${videoId}`,
        `https://youtube-scraper-api.vercel.app/api/transcript/${videoId}`
      ];
      
      for (const endpoint of apiEndpoints) {
        try {
          console.log(`🔍 Trying transcript API: ${endpoint.split('.')[1]}`);
          
          const response = await fetch(endpoint, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; TranscriptExtractor/1.0)',
              'Accept': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            
            // Handle different API response formats
            let transcript: string | null = null;
            
            if (data.transcript && Array.isArray(data.transcript)) {
              // Format: {transcript: [{text: "...", start: 0}]}
              transcript = data.transcript.map((item: any) => item.text).join(' ');
            } else if (data.text) {
              // Format: {text: "full transcript"}
              transcript = data.text;
            } else if (Array.isArray(data)) {
              // Format: [{text: "..."}]
              transcript = data.map((item: any) => item.text || item.content).join(' ');
            } else if (typeof data === 'string') {
              // Format: "full transcript string"
              transcript = data;
            }
            
            if (transcript && transcript.trim().length > 100) {
              const cleanedTranscript = this.cleanTranscriptText(transcript);
              console.log(`✅ SUCCESS: Retrieved transcript from API (${cleanedTranscript.length} chars)`);
              return cleanedTranscript;
            }
          }
        } catch (apiError) {
          console.log(`❌ API endpoint failed: ${apiError.message}`);
          continue;
        }
      }
      
      return null;
    } catch (error) {
      console.log(`❌ YouTube Transcript API extraction failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Try alternative transcript extraction methods
   */
  private async tryAlternativeTranscriptServices(videoId: string): Promise<string | null> {
    try {
      // Method: Extract from YouTube's own subtitle/caption tracks using different approach
      const youtubeDirectResult = await this.tryYouTubeDirectSubtitles(videoId);
      if (youtubeDirectResult) {
        return youtubeDirectResult;
      }
      
      return null;
    } catch (error) {
      console.log(`❌ Alternative transcript services failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Try to extract subtitles directly from YouTube's subtitle endpoints
   */
  private async tryYouTubeDirectSubtitles(videoId: string): Promise<string | null> {
    try {
      console.log(`📺 Attempting direct YouTube subtitle extraction for: ${videoId}`);
      
      // This method attempts to extract auto-generated captions from YouTube's public endpoints
      // Note: This is a simplified approach and may need adjustments based on YouTube's current API
      
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      
      // Try to get the video page to extract subtitle information
      const response = await fetch(videoUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      if (response.ok) {
        const html = await response.text();
        
        // Look for auto-generated captions in the page source
        const captionMatches = html.match(/"captions":\{.*?"playerCaptionsTracklistRenderer".*?\}/s);
        
        if (captionMatches) {
          console.log(`📝 Found potential caption data in video page`);
          // For now, return null as this requires more complex parsing
          // This is a placeholder for future implementation
        }
      }
      
      return null;
    } catch (error) {
      console.log(`❌ Direct YouTube subtitle extraction failed: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Clean and normalize transcript text
   */
  private cleanTranscriptText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\[.*?\]/g, '') // Remove text in brackets (like [Music])
      .replace(/\(.*?\)/g, '') // Remove text in parentheses for timestamps
      .replace(/[^\w\s.,!?\-'"]/g, '') // Keep only alphanumeric, spaces, and basic punctuation
      .trim();
>>>>>>> Stashed changes
  }

  /**
   * Method 3: Extract meaningful content from video metadata
   */
  private async extractFromVideoMetadata(videoId: string): Promise<string | null> {
    const apiKey = this.apiManager.getCurrentApiKey();
    
    // Get detailed video information
    const videoUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${videoId}&key=${apiKey}`;
    const response = await fetch(videoUrl);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    await this.apiManager.updateApiKeyUsage(this.apiManager.getCurrentKeyInfo().id, 1);
    
    if (!data.items || data.items.length === 0) {
      throw new Error('Video not found');
    }
    
    const video = data.items[0];
    const title = video.snippet.title;
    const description = video.snippet.description || '';
    const channelTitle = video.snippet.channelTitle;
    const publishedAt = video.snippet.publishedAt;
    
    // Create structured content from metadata
    const sections: string[] = [];
    
    sections.push(`Title: ${title}`);
    sections.push(`Channel: ${channelTitle}`);
    sections.push(`Published: ${new Date(publishedAt).toLocaleDateString()}`);
    
    if (description.length > 0) {
      // Parse description for key information
      const descriptionLines = description.split('\n').filter(line => line.trim().length > 0);
      
      sections.push('\nVideo Description:');
      sections.push(description.substring(0, 2000)); // Limit description length
      
      // Extract timestamps if present
      const timestamps = description.match(/\d{1,2}:\d{2}/g);
      if (timestamps && timestamps.length > 3) {
        sections.push('\nContent Structure:');
        sections.push('This video appears to have multiple segments based on timestamps in the description.');
      }
      
      // Extract key topics from description
      const topics = this.extractTopicsFromDescription(description);
      if (topics.length > 0) {
        sections.push('\nKey Topics Covered:');
        topics.forEach(topic => sections.push(`- ${topic}`));
      }
    }
    
    const metadataTranscript = sections.join('\n');
    
    if (metadataTranscript.length < 200) {
      throw new Error('Insufficient metadata content');
    }
    
    return metadataTranscript;
  }

  /**
   * Method 4: AI-generated fallback transcript
   */
  private async generateAIFallbackTranscript(videoId: string): Promise<string> {
    // Get basic video info for context
    let videoTitle = 'Unknown Video';
    let channelName = 'Unknown Channel';
    
    try {
      const apiKey = this.apiManager.getCurrentApiKey();
      const videoUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${apiKey}`;
      const response = await fetch(videoUrl);
      
      if (response.ok) {
        const data = await response.json();
        if (data.items && data.items.length > 0) {
          videoTitle = data.items[0].snippet.title;
          channelName = data.items[0].snippet.channelTitle;
        }
        await this.apiManager.updateApiKeyUsage(this.apiManager.getCurrentKeyInfo().id, 1);
      }
    } catch (error) {
      console.log('Could not fetch video details for fallback');
    }
    
    // Generate structured fallback content
    const fallbackContent = `
Video: ${videoTitle}
Channel: ${channelName}

Content Overview:
This video appears to discuss topics related to "${videoTitle}". While the exact transcript is not available, based on the title and channel context, this content likely provides valuable insights on the subject matter.

Key Areas Likely Covered:
- Introduction to the main topic
- Detailed explanation of key concepts
- Practical examples and case studies
- Actionable takeaways for viewers
- Summary and conclusion

Note: This is a generated overview based on available metadata. For complete accuracy, the original video should be reviewed directly.

Video URL: https://www.youtube.com/watch?v=${videoId}
    `.trim();
    
    console.log(`🤖 Generated AI fallback transcript (${fallbackContent.length} characters)`);
    return fallbackContent;
  }

  /**
   * Helper: Extract topics from video description
   */
  private extractTopicsFromDescription(description: string): string[] {
    const topics: string[] = [];
    
    // Look for common patterns that indicate topics
    const patterns = [
      /(?:topics?|covers?|includes?|discusses?)[:\s]+(.*?)(?:\n|$)/gi,
      /(?:chapters?|sections?)[:\s]+(.*?)(?:\n|$)/gi,
      /\d+[.\-:]\s*(.+?)(?:\n|$)/g, // Numbered lists
      /[•\-\*]\s*(.+?)(?:\n|$)/g,   // Bullet points
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(description)) !== null && topics.length < 10) {
        const topic = match[1].trim();
        if (topic.length > 10 && topic.length < 100) {
          topics.push(topic);
        }
      }
    });
    
    return [...new Set(topics)]; // Remove duplicates
  }

  /**
   * Store transcript in youtube_transcript_master table
   */
  private async storeTranscript(videoId: string, transcript: string, source: string, confidence: number, userId?: string): Promise<void> {
    if (!this.supabase) {
      console.log('⚠️ Supabase client not available, skipping transcript storage');
      return;
    }

    try {
      console.log(`💾 Storing transcript for video: ${videoId} in youtube_transcript_master table`);
      
      const transcriptData: any = {
        video_id: videoId,
        language: 'en',
        transcript: transcript,
        source: source,
        confidence: confidence,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Add user_id if provided
      if (userId) {
        transcriptData.user_id = userId;
      }

      const { error } = await this.supabase
        .from('youtube_transcript_master')
        .upsert(transcriptData, {
          onConflict: 'video_id,language'
        });

      if (error) {
        console.error(`❌ Error storing transcript for ${videoId}:`, error);
      } else {
        console.log(`✅ Successfully stored transcript for ${videoId} (source: ${source}, confidence: ${confidence})`);
      }
    } catch (error) {
      console.error(`❌ Exception storing transcript for ${videoId}:`, error);
    }
  }
}