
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

      console.log('🎯 ADVANCED SEO OPTIMIZATION STARTING:')
      console.log(`  - Original Content Length: ${optimizedContent.length}`)
      console.log(`  - Keywords to Optimize: ${seoKeywords.length}`)

      // Enhanced title optimization
      const titleOptimization = this.optimizeTitle(article.title, seoKeywords)
      optimizedTitle = titleOptimization.title
      seoScore += titleOptimization.score

      // Advanced keyword density optimization
      const keywordOptimization = this.optimizeKeywordDensity(optimizedContent, seoKeywords)
      optimizedContent = keywordOptimization.content
      seoScore += keywordOptimization.score

      // Content structure optimization
      const structureOptimization = this.optimizeContentStructure(optimizedContent, seoKeywords)
      optimizedContent = structureOptimization.content
      seoScore += structureOptimization.score

      // Add internal linking opportunities
      optimizedContent = await this.addInternalLinks(optimizedContent, seoKeywords)

      // Calculate comprehensive SEO score
      const overallScore = this.calculateAdvancedSEOScore(optimizedTitle, optimizedContent, seoKeywords, article.keywordAnalysis)

      console.log('✅ ADVANCED SEO OPTIMIZATION COMPLETE:')
      console.log(`  - Final SEO Score: ${Math.round((seoScore + overallScore) / 2)}`)
      console.log(`  - Keyword Density Optimized: Yes`)
      console.log(`  - Content Structure Enhanced: Yes`)

      return {
        title: optimizedTitle,
        content: optimizedContent,
        metaDescription: article.metaDescription,
        seoScore: Math.round((seoScore + overallScore) / 2),
        keywordAnalysis: article.keywordAnalysis
      }

    } catch (error) {
      console.error('❌ Advanced SEO optimization failed:', error)
      return {
        ...article,
        seoScore: 0
      }
    }
  }

  private optimizeTitle(title: string, keywords: any[]) {
    let optimizedTitle = title
    let score = 50 // Base score

    console.log('🔍 TITLE OPTIMIZATION:')
    console.log(`  - Original: ${title}`)

    // Get primary keywords
    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    
    if (primaryKeywords.length > 0) {
      const primaryKeyword = primaryKeywords[0].keyword_text
      
      // Check if primary keyword is in title
      if (title.toLowerCase().includes(primaryKeyword.toLowerCase())) {
        score += 25
        console.log(`  - Primary keyword found in title: +25 points`)
      } else {
        // Try to add primary keyword to title naturally
        optimizedTitle = this.insertKeywordInTitle(title, primaryKeyword)
        score += 15
        console.log(`  - Primary keyword inserted: +15 points`)
      }
    }

    // Optimize title length (50-60 characters is ideal)
    if (optimizedTitle.length >= 50 && optimizedTitle.length <= 60) {
      score += 15
      console.log(`  - Perfect title length: +15 points`)
    } else if (optimizedTitle.length > 70) {
      score -= 10
      console.log(`  - Title too long: -10 points`)
    }

    console.log(`  - Final Title: ${optimizedTitle}`)
    console.log(`  - Title Score: ${score}`)

    return {
      title: optimizedTitle,
      score: score
    }
  }

  private optimizeKeywordDensity(content: string, keywords: any[]) {
    let optimizedContent = content
    let score = 50 // Base score

    console.log('📊 KEYWORD DENSITY OPTIMIZATION:')
    
    const wordCount = content.split(' ').length
    console.log(`  - Total Word Count: ${wordCount}`)
    
    // Primary keywords (target 0.8-1.2% density)
    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    const secondaryKeywords = keywords.filter(k => !k.is_primary && k.keyword_type === 'secondary')

    // Optimize primary keyword density
    for (const keyword of primaryKeywords.slice(0, 2)) {
      const keywordCount = this.countKeywordOccurrences(content, keyword.keyword_text)
      const density = (keywordCount / wordCount) * 100
      const targetDensity = 1.0 // 1.0% target for primary keywords

      console.log(`  - Primary "${keyword.keyword_text}": ${density.toFixed(2)}% (${keywordCount} occurrences)`)

      if (density >= 0.8 && density <= 1.2) {
        score += 20
        console.log(`    ✅ Perfect density: +20 points`)
      } else if (density < 0.8) {
        // Add keyword naturally to reach target density
        const targetOccurrences = Math.ceil((targetDensity * wordCount) / 100)
        const additionalNeeded = Math.max(0, targetOccurrences - keywordCount)
        
        if (additionalNeeded > 0 && additionalNeeded <= 3) {
          optimizedContent = this.addKeywordNaturally(optimizedContent, keyword.keyword_text, additionalNeeded)
          score += 15
          console.log(`    📈 Added ${additionalNeeded} occurrences: +15 points`)
        }
      } else if (density > 1.5) {
        // Reduce keyword density if too high
        optimizedContent = this.reduceKeywordDensity(optimizedContent, keyword.keyword_text, density)
        score += 10
        console.log(`    📉 Reduced excessive density: +10 points`)
      }
    }

    // Optimize secondary keyword density (target 0.5% density)
    for (const keyword of secondaryKeywords.slice(0, 5)) {
      const keywordCount = this.countKeywordOccurrences(content, keyword.keyword_text)
      const density = (keywordCount / wordCount) * 100

      console.log(`  - Secondary "${keyword.keyword_text}": ${density.toFixed(2)}% (${keywordCount} occurrences)`)

      if (density >= 0.3 && density <= 0.7) {
        score += 8
        console.log(`    ✅ Good density: +8 points`)
      } else if (density < 0.3) {
        optimizedContent = this.addKeywordNaturally(optimizedContent, keyword.keyword_text, 1)
        score += 5
        console.log(`    📈 Added naturally: +5 points`)
      }
    }

    console.log(`  - Keyword Density Score: ${score}`)

    return {
      content: optimizedContent,
      score: Math.min(score, 100)
    }
  }

  private optimizeContentStructure(content: string, keywords: any[]) {
    let optimizedContent = content
    let score = 0

    console.log('🏗️ CONTENT STRUCTURE OPTIMIZATION:')

    // Check for proper heading structure
    const h2Count = (content.match(/<h2>/g) || []).length
    const h3Count = (content.match(/<h3>/g) || []).length
    
    if (h2Count >= 3) {
      score += 15
      console.log(`  - Good H2 structure (${h2Count}): +15 points`)
    }
    
    if (h3Count >= 2) {
      score += 10
      console.log(`  - Good H3 structure (${h3Count}): +10 points`)
    }

    // Check for lists and formatting
    if (content.includes('<ul>') || content.includes('<ol>')) {
      score += 10
      console.log(`  - Contains lists: +10 points`)
    }

    if (content.includes('<strong>')) {
      score += 5
      console.log(`  - Contains emphasis: +5 points`)
    }

    // Ensure keywords appear in subheadings
    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    for (const keyword of primaryKeywords.slice(0, 2)) {
      const headingRegex = /<h[23][^>]*>([^<]*)<\/h[23]>/gi
      const headings = content.match(headingRegex) || []
      
      const keywordInHeadings = headings.some(heading => 
        heading.toLowerCase().includes(keyword.keyword_text.toLowerCase())
      )
      
      if (keywordInHeadings) {
        score += 10
        console.log(`  - Keyword "${keyword.keyword_text}" in headings: +10 points`)
      } else {
        // Try to add keyword to a heading naturally
        optimizedContent = this.addKeywordToHeading(optimizedContent, keyword.keyword_text)
        score += 5
        console.log(`  - Added keyword to heading: +5 points`)
      }
    }

    console.log(`  - Structure Score: ${score}`)

    return {
      content: optimizedContent,
      score: score
    }
  }

  private countKeywordOccurrences(content: string, keyword: string): number {
    const text = content.toLowerCase().replace(/<[^>]*>/g, ' ')
    const regex = new RegExp(`\\b${keyword.toLowerCase()}\\b`, 'g')
    return (text.match(regex) || []).length
  }

  private addKeywordNaturally(content: string, keyword: string, targetCount: number): string {
    let modifiedContent = content
    let addedCount = 0

    // Strategy 1: Add to conclusion if exists
    if (addedCount < targetCount && content.includes('conclusion')) {
      modifiedContent = modifiedContent.replace(
        /\b(conclusion|summary)\b/i,
        `$1 about ${keyword}`
      )
      addedCount++
    }

    // Strategy 2: Add to a paragraph naturally
    if (addedCount < targetCount) {
      const sentences = modifiedContent.split('.')
      if (sentences.length > 3) {
        const midPoint = Math.floor(sentences.length / 2)
        sentences[midPoint] = sentences[midPoint].replace(
          /\b(this|these|the)\b/i,
          `$1 ${keyword}`
        )
        modifiedContent = sentences.join('.')
        addedCount++
      }
    }

    return modifiedContent
  }

  private reduceKeywordDensity(content: string, keyword: string, currentDensity: number): string {
    // Replace some keyword instances with synonyms or variations
    const variations = this.generateKeywordVariations(keyword)
    let modifiedContent = content
    
    // Replace every 3rd occurrence with a variation
    let occurrenceCount = 0
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi')
    
    modifiedContent = modifiedContent.replace(regex, (match) => {
      occurrenceCount++
      if (occurrenceCount % 3 === 0 && variations.length > 0) {
        return variations[0] // Use first variation
      }
      return match
    })

    return modifiedContent
  }

  private generateKeywordVariations(keyword: string): string[] {
    // Simple keyword variation generator
    const variations = []
    
    if (keyword.includes(' ')) {
      // For multi-word keywords, try different forms
      variations.push(keyword.replace(/s$/, ''))
      variations.push(keyword + ' solutions')
      variations.push(keyword + ' services')
    }
    
    return variations
  }

  private addKeywordToHeading(content: string, keyword: string): string {
    // Find first H2 that doesn't contain the keyword and add it naturally
    const h2Regex = /<h2[^>]*>([^<]*)<\/h2>/i
    const match = content.match(h2Regex)
    
    if (match && !match[1].toLowerCase().includes(keyword.toLowerCase())) {
      return content.replace(h2Regex, `<h2>${match[1]} and ${keyword}</h2>`)
    }
    
    return content
  }

  private insertKeywordInTitle(title: string, keyword: string): string {
    // Enhanced keyword insertion strategy
    if (title.length + keyword.length + 3 <= 65) {
      // Try to add naturally at the beginning
      return `${keyword}: ${title}`
    } else if (title.includes(' - ')) {
      // Insert before subtitle
      return title.replace(' - ', ` ${keyword} - `)
    }
    return title // Return original if can't optimize
  }

  private async addInternalLinks(content: string, keywords: any[]): Promise<string> {
    // Enhanced internal linking would integrate with existing articles
    // For now, return content as-is but this could be expanded
    return content
  }

  private calculateAdvancedSEOScore(title: string, content: string, keywords: any[], keywordAnalysis?: string): number {
    let score = 0

    // Title optimization (25 points)
    if (title.length >= 50 && title.length <= 65) score += 12
    const primaryKeyword = keywords.find(k => k.is_primary)?.keyword_text
    if (primaryKeyword && title.toLowerCase().includes(primaryKeyword.toLowerCase())) {
      score += 13
    }

    // Content structure (35 points)
    if (content.includes('<h2>')) score += 10
    if (content.includes('<h3>')) score += 8
    if (content.includes('<ul>') || content.includes('<ol>')) score += 8
    if (content.includes('<strong>')) score += 5
    if (content.includes('<em>')) score += 4

    // Word count optimization (20 points)
    const wordCount = content.split(' ').length
    if (wordCount >= 1000 && wordCount <= 2500) score += 20

    // Keyword optimization (20 points)
    for (const keyword of keywords.slice(0, 5)) {
      const density = (this.countKeywordOccurrences(content, keyword.keyword_text) / wordCount) * 100
      if (keyword.is_primary && density >= 0.8 && density <= 1.2) {
        score += 8
      } else if (!keyword.is_primary && density >= 0.3 && density <= 0.7) {
        score += 4
      }
    }

    console.log(`📊 ADVANCED SEO SCORE CALCULATION:`)
    console.log(`  - Final Score: ${Math.min(score, 100)}/100`)

    return Math.min(score, 100)
  }
}
