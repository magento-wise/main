
export class SEOOptimizer {
  private supabase: any

  constructor(supabase: any) {
    this.supabase = supabase
  }

  async optimizeArticle(article: any, seoKeywords: any[], customerSettings: any) {
    try {
      let optimizedContent = article.content
      let optimizedTitle = article.title
      let seoScore = 0

      // Optimize title
      const titleOptimization = this.optimizeTitle(article.title, seoKeywords)
      optimizedTitle = titleOptimization.title
      seoScore += titleOptimization.score

      // Optimize content for keywords
      const contentOptimization = this.optimizeContent(optimizedContent, seoKeywords)
      optimizedContent = contentOptimization.content
      seoScore += contentOptimization.score

      // Add internal linking opportunities
      optimizedContent = await this.addInternalLinks(optimizedContent, seoKeywords)

      // Calculate overall SEO score
      const overallScore = this.calculateSEOScore(optimizedTitle, optimizedContent, seoKeywords)

      return {
        title: optimizedTitle,
        content: optimizedContent,
        metaDescription: article.metaDescription,
        seoScore: Math.round((seoScore + overallScore) / 2)
      }

    } catch (error) {
      console.error('❌ SEO optimization failed:', error)
      return {
        ...article,
        seoScore: 0
      }
    }
  }

  private optimizeTitle(title: string, keywords: any[]) {
    let optimizedTitle = title
    let score = 50 // Base score

    // Get primary keywords
    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    
    if (primaryKeywords.length > 0) {
      const primaryKeyword = primaryKeywords[0].keyword_text
      
      // Check if primary keyword is in title
      if (title.toLowerCase().includes(primaryKeyword.toLowerCase())) {
        score += 25
      } else {
        // Try to add primary keyword to title naturally
        optimizedTitle = this.insertKeywordInTitle(title, primaryKeyword)
        score += 15
      }
    }

    // Optimize title length (50-60 characters is ideal)
    if (optimizedTitle.length >= 50 && optimizedTitle.length <= 60) {
      score += 15
    } else if (optimizedTitle.length > 70) {
      score -= 10
    }

    return {
      title: optimizedTitle,
      score: score
    }
  }

  private insertKeywordInTitle(title: string, keyword: string): string {
    // Simple keyword insertion strategy
    if (title.length + keyword.length + 3 <= 70) {
      // Try to add at the beginning if it makes sense
      const words = title.split(' ')
      if (words.length >= 3) {
        return `${keyword}: ${title}`
      }
    }
    return title // Return original if can't optimize
  }

  private optimizeContent(content: string, keywords: any[]) {
    let optimizedContent = content
    let score = 50 // Base score

    const wordCount = content.split(' ').length
    
    // Check keyword density for primary keywords
    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    const secondaryKeywords = keywords.filter(k => !k.is_primary && k.keyword_type === 'secondary')

    // Optimize primary keyword density (1-2%)
    for (const keyword of primaryKeywords.slice(0, 2)) {
      const keywordCount = this.countKeywordOccurrences(content, keyword.keyword_text)
      const density = (keywordCount / wordCount) * 100

      if (density >= 1 && density <= 2) {
        score += 15
      } else if (density < 1) {
        // Try to add keyword naturally
        optimizedContent = this.addKeywordNaturally(optimizedContent, keyword.keyword_text, 2)
        score += 10
      }
    }

    // Check for secondary keywords (0.5-1%)
    for (const keyword of secondaryKeywords.slice(0, 5)) {
      const keywordCount = this.countKeywordOccurrences(content, keyword.keyword_text)
      const density = (keywordCount / wordCount) * 100

      if (density >= 0.5 && density <= 1) {
        score += 5
      } else if (density < 0.5) {
        optimizedContent = this.addKeywordNaturally(optimizedContent, keyword.keyword_text, 1)
        score += 3
      }
    }

    // Check for proper heading structure
    if (content.includes('<h2>')) score += 10
    if (content.includes('<h3>')) score += 5

    return {
      content: optimizedContent,
      score: Math.min(score, 100)
    }
  }

  private countKeywordOccurrences(content: string, keyword: string): number {
    const text = content.toLowerCase().replace(/<[^>]*>/g, ' ')
    const regex = new RegExp(`\\b${keyword.toLowerCase()}\\b`, 'g')
    return (text.match(regex) || []).length
  }

  private addKeywordNaturally(content: string, keyword: string, targetCount: number): string {
    // Simple strategy: try to add keyword in a few strategic places
    let modifiedContent = content
    let addedCount = 0

    // Try to add in subheadings
    if (addedCount < targetCount) {
      modifiedContent = modifiedContent.replace(
        /<h3>([^<]+)<\/h3>/,
        `<h3>$1 and ${keyword}</h3>`
      )
      addedCount++
    }

    // Try to add in conclusion
    if (addedCount < targetCount) {
      modifiedContent = modifiedContent.replace(
        /In conclusion/i,
        `In conclusion, ${keyword} is essential and`
      )
      addedCount++
    }

    return modifiedContent
  }

  private async addInternalLinks(content: string, keywords: any[]): Promise<string> {
    // This would integrate with existing articles to find linking opportunities
    // For now, return content as-is
    return content
  }

  private calculateSEOScore(title: string, content: string, keywords: any[]): number {
    let score = 0

    // Title optimization (30 points)
    if (title.length >= 50 && title.length <= 60) score += 15
    const primaryKeyword = keywords.find(k => k.is_primary)?.keyword_text
    if (primaryKeyword && title.toLowerCase().includes(primaryKeyword.toLowerCase())) {
      score += 15
    }

    // Content structure (40 points)
    if (content.includes('<h2>')) score += 10
    if (content.includes('<h3>')) score += 10
    if (content.includes('<ul>') || content.includes('<ol>')) score += 10
    if (content.includes('<strong>')) score += 5
    if (content.includes('<em>')) score += 5

    // Word count (15 points)
    const wordCount = content.split(' ').length
    if (wordCount >= 800 && wordCount <= 2500) score += 15

    // Keyword optimization (15 points)
    for (const keyword of keywords.slice(0, 3)) {
      if (content.toLowerCase().includes(keyword.keyword_text.toLowerCase())) {
        score += 5
      }
    }

    return Math.min(score, 100)
  }
}
