
export class TranscriptExtractor {
  private apiManager: any

  constructor(apiManager: any) {
    this.apiManager = apiManager
  }

  async extractTranscript(videoId: string): Promise<string | null> {
    try {
      console.log(`🎬 Extracting transcript for video: ${videoId}`)

      // First, try to get captions list from YouTube API
      const captionsUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${videoId}`
      const captionsData = await this.apiManager.makeApiRequest(captionsUrl)

      if (!captionsData.items || captionsData.items.length === 0) {
        console.log(`⚠️ No captions available for video: ${videoId}`)
        return null
      }

      // Find English captions or auto-generated ones
      let captionTrack = captionsData.items.find((caption: any) => 
        caption.snippet.language === 'en' && caption.snippet.trackKind === 'standard'
      )

      if (!captionTrack) {
        captionTrack = captionsData.items.find((caption: any) => 
          caption.snippet.language === 'en' && caption.snippet.trackKind === 'ASR'
        )
      }

      if (!captionTrack) {
        captionTrack = captionsData.items[0] // Take any available caption
      }

      console.log(`📝 Found caption track: ${captionTrack.snippet.language} (${captionTrack.snippet.trackKind})`)

      // Download the caption content
      const captionDownloadUrl = `https://www.googleapis.com/youtube/v3/captions/${captionTrack.id}`
      
      try {
        const captionContent = await this.apiManager.makeApiRequest(captionDownloadUrl)
        
        if (typeof captionContent === 'string' && captionContent.length > 100) {
          console.log(`✅ Successfully extracted transcript: ${captionContent.length} characters`)
          return this.cleanTranscript(captionContent)
        }
      } catch (downloadError) {
        console.log(`⚠️ Failed to download caption content: ${downloadError.message}`)
      }

      // Fallback: Try to extract from video description or use placeholder
      console.log(`⚠️ Caption download failed, trying fallback methods for video: ${videoId}`)
      
      // Get video details to use description as fallback
      const videoUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}`
      const videoData = await this.apiManager.makeApiRequest(videoUrl)
      
      if (videoData.items && videoData.items.length > 0) {
        const description = videoData.items[0].snippet.description || ''
        const title = videoData.items[0].snippet.title || ''
        
        if (description.length > 200) {
          console.log(`📝 Using video description as fallback transcript: ${description.length} characters`)
          return `Video Title: ${title}\n\nDescription: ${description}`
        }
        
        if (title.length > 20) {
          console.log(`📝 Using video title as minimal transcript: ${title.length} characters`)
          return `Video Title: ${title}\n\nNo transcript available, but this video discusses: ${title}`
        }
      }

      console.log(`❌ No usable transcript found for video: ${videoId}`)
      return null

    } catch (error) {
      console.error(`❌ Error extracting transcript for ${videoId}:`, error)
      return null
    }
  }

  private cleanTranscript(rawTranscript: string): string {
    try {
      // Remove XML tags if present
      let cleaned = rawTranscript.replace(/<[^>]*>/g, ' ')
      
      // Remove extra whitespace
      cleaned = cleaned.replace(/\s+/g, ' ').trim()
      
      // Remove timestamps if present (pattern like [00:00:00])
      cleaned = cleaned.replace(/\[\d{2}:\d{2}:\d{2}\]/g, ' ')
      
      // Remove common caption artifacts
      cleaned = cleaned.replace(/\[Music\]/gi, ' ')
      cleaned = cleaned.replace(/\[Applause\]/gi, ' ')
      cleaned = cleaned.replace(/\[Laughter\]/gi, ' ')
      
      // Clean up extra spaces again
      cleaned = cleaned.replace(/\s+/g, ' ').trim()
      
      return cleaned
    } catch (error) {
      console.error('Error cleaning transcript:', error)
      return rawTranscript
    }
  }

  async isTranscriptAvailable(videoId: string): Promise<boolean> {
    try {
      const captionsUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${videoId}`
      const captionsData = await this.apiManager.makeApiRequest(captionsUrl)
      return captionsData.items && captionsData.items.length > 0
    } catch (error) {
      console.error(`Error checking transcript availability for ${videoId}:`, error)
      return false
    }
  }
}
