
export class ContentProcessor {
  private supabase: any

  constructor(supabase: any) {
    this.supabase = supabase
  }

  async generateTopic(videoTitle: string, transcript: string): Promise<string> {
    try {
      // Extract key themes from video title and transcript
      const keywords = this.extractKeywords(videoTitle + ' ' + transcript.substring(0, 1000))
      
      // Use the most relevant keywords as topic
      return keywords.slice(0, 3).join(', ') || 'General Content'

    } catch (error) {
      console.error('❌ Failed to generate topic:', error)
      return 'General Content'
    }
  }

  private extractKeywords(text: string): string[] {
    // Simple keyword extraction (can be enhanced with NLP)
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)

    // Count word frequency
    const wordCount = new Map<string, number>()
    words.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1)
    })

    // Filter common stop words
    const stopWords = new Set([
      'this', 'that', 'with', 'have', 'will', 'from', 'they', 'know',
      'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when',
      'come', 'here', 'just', 'like', 'long', 'make', 'many', 'over',
      'such', 'take', 'than', 'them', 'well', 'were', 'what'
    ])

    // Get top keywords
    return Array.from(wordCount.entries())
      .filter(([word]) => !stopWords.has(word))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word)
  }

  calculatePriority(viewCount: string, likeCount: string, publishedAt: string, basePriority = 3): number {
    const views = parseInt(viewCount) || 0
    const likes = parseInt(likeCount) || 0
    const hoursOld = (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60)

    let priority = basePriority

    // Boost priority for high-performing videos
    if (views > 100000) priority -= 1
    if (views > 500000) priority -= 1
    if (likes > 1000) priority -= 1

    // Boost priority for recent videos
    if (hoursOld < 24) priority -= 1
    if (hoursOld < 6) priority -= 1

    // Ensure priority stays within bounds (1-5)
    return Math.max(1, Math.min(5, priority))
  }

  async getCustomerPreferences(customerId: string) {
    const { data: customer, error } = await this.supabase
      .from('customers')
      .select(`
        strategy_settings,
        audience_challenges,
        audience_aspirations,
        brand_settings
      `)
      .eq('id', customerId)
      .single()

    if (error) {
      console.error(`❌ Failed to get customer preferences:`, error)
      return null
    }

    return customer
  }

  async shouldProcessContent(videoId: string, customerId: string): Promise<boolean> {
    try {
      // Check if already processed
      const { data: existing } = await this.supabase
        .from('content_queue')
        .select('id')
        .eq('video_id', videoId)
        .eq('client_id', customerId)
        .single()

      if (existing) {
        return false
      }

      // Check customer's content limits and preferences
      const customer = await this.getCustomerPreferences(customerId)
      if (!customer) {
        return false
      }

      // Check monthly limits (if applicable)
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)

      const { count } = await this.supabase
        .from('articles')
        .select('id', { count: 'exact' })
        .eq('customer_id', customerId)
        .gte('created_at', startOfMonth.toISOString())

      // For now, assume unlimited (can add limits based on customer plan)
      return true

    } catch (error) {
      console.error('❌ Error checking if content should be processed:', error)
      return false
    }
  }
}
