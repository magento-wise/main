
export class TranscriptExtractor {
  private apiManager: any

  constructor(apiManager: any) {
    this.apiManager = apiManager
  }

  async extractTranscript(videoId: string): Promise<string | null> {
    try {
      console.log(`🎬 Extracting transcript for video: ${videoId}`)

      // Skip caption download attempts - YouTube API requires OAuth2 for captions
      // Go directly to fallback method using video metadata
      console.log(`📝 Using video metadata as content source for video: ${videoId}`)
      
      // Get video details to use description and title as content
      const videoUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}`
      const videoData = await this.apiManager.makeApiRequest(videoUrl)
      
      if (videoData.items && videoData.items.length > 0) {
        const description = videoData.items[0].snippet.description || ''
        const title = videoData.items[0].snippet.title || ''
        
        // Create comprehensive content from video metadata
        const content = `Video Title: ${title}\n\nDescription: ${description}`
        
        if (content.length > 100) {
          console.log(`📝 Successfully extracted content from video metadata: ${content.length} characters`)
          return this.cleanTranscript(content)
        }
        
        if (title.length > 20) {
          console.log(`📝 Using video title as minimal content: ${title.length} characters`)
          return `Video Title: ${title}\n\nThis video discusses: ${title}`
        }
      }

      console.log(`❌ No usable content found for video: ${videoId}`)
      return null

    } catch (error) {
      console.error(`❌ Error extracting content for ${videoId}:`, error)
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
      // Since we're using video metadata instead of captions, 
      // check if video has sufficient metadata
      const videoUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}`
      const videoData = await this.apiManager.makeApiRequest(videoUrl)
      
      if (videoData.items && videoData.items.length > 0) {
        const description = videoData.items[0].snippet.description || ''
        const title = videoData.items[0].snippet.title || ''
        return (description.length + title.length) > 50
      }
      
      return false
    } catch (error) {
      console.error(`Error checking content availability for ${videoId}:`, error)
      return false
    }
  }
}
