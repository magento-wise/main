
export class TranscriptExtractor {
  private apiManager: any

  constructor(apiManager: any) {
    this.apiManager = apiManager
  }

  async extractTranscript(videoId: string): Promise<string | null> {
    try {
      // Try to get captions first
      const captionsData = await this.apiManager.makeApiRequest('captions', {
        part: 'id,snippet',
        videoId: videoId
      })

      if (!captionsData.items?.length) {
        console.log(`⚠️ No captions available for video ${videoId}`)
        return null
      }

      // Find the best caption track (prefer manual over auto-generated)
      const caption = this.selectBestCaption(captionsData.items)
      
      if (!caption) {
        console.log(`⚠️ No suitable caption track found for video ${videoId}`)
        return null
      }

      // Download caption content
      const transcript = await this.downloadCaption(caption.id)
      
      if (!transcript) {
        console.log(`⚠️ Failed to download caption for video ${videoId}`)
        return null
      }

      // Clean and format transcript
      return this.cleanTranscript(transcript)

    } catch (error) {
      console.error(`❌ Failed to extract transcript for ${videoId}:`, error)
      return null
    }
  }

  private selectBestCaption(captions: any[]) {
    // Prefer English captions
    const englishCaptions = captions.filter(cap => 
      cap.snippet.language === 'en' || cap.snippet.language === 'en-US'
    )

    if (englishCaptions.length === 0) {
      return captions[0] // Fallback to first available
    }

    // Prefer manual captions over auto-generated
    const manualCaptions = englishCaptions.filter(cap => 
      cap.snippet.trackKind !== 'ASR'
    )

    return manualCaptions.length > 0 ? manualCaptions[0] : englishCaptions[0]
  }

  private async downloadCaption(captionId: string): Promise<string | null> {
    try {
      const key = await this.apiManager.getCurrentKey()
      const url = `https://www.googleapis.com/youtube/v3/captions/${captionId}?key=${key.api_key}&tfmt=srt`
      
      const response = await fetch(url)
      
      if (!response.ok) {
        throw new Error(`Failed to download caption: ${response.status}`)
      }

      return await response.text()

    } catch (error) {
      console.error(`❌ Failed to download caption ${captionId}:`, error)
      return null
    }
  }

  private cleanTranscript(rawTranscript: string): string {
    if (!rawTranscript) return ''

    // Remove SRT formatting (timestamps, sequence numbers)
    let cleaned = rawTranscript
      .replace(/^\d+$/gm, '') // Remove sequence numbers
      .replace(/\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}/g, '') // Remove timestamps
      .replace(/\[.*?\]/g, '') // Remove bracketed content like [Music]
      .replace(/<.*?>/g, '') // Remove HTML tags
      .replace(/\n\s*\n/g, '\n') // Remove extra blank lines
      .replace(/^\s+|\s+$/g, '') // Trim whitespace

    // Join lines and clean up spacing
    cleaned = cleaned
      .split('\n')
      .filter(line => line.trim().length > 0)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()

    return cleaned
  }

  async validateTranscriptQuality(transcript: string): Promise<number> {
    if (!transcript) return 0

    const wordCount = transcript.split(' ').length
    const avgWordLength = transcript.replace(/\s/g, '').length / wordCount
    const uniqueWords = new Set(transcript.toLowerCase().split(' ')).size
    const repetitionRatio = uniqueWords / wordCount

    // Simple quality score (0-1)
    let score = 0
    
    // Length factor (prefer 500-5000 words)
    if (wordCount >= 500 && wordCount <= 5000) {
      score += 0.4
    } else if (wordCount > 200) {
      score += 0.2
    }

    // Word variety factor
    if (repetitionRatio > 0.3) {
      score += 0.3
    }

    // Average word length (prefer 4-8 characters)
    if (avgWordLength >= 4 && avgWordLength <= 8) {
      score += 0.3
    }

    return Math.min(score, 1.0)
  }
}
