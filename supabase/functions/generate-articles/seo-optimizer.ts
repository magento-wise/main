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

      console.log('🎯 KEYWORD DENSITY-FOCUSED SEO OPTIMIZATION:')
      console.log(`  - Content Length: ${optimizedContent.length}`)
      console.log(`  - Keywords to Analyze: ${seoKeywords.length}`)
      console.log(`  - Primary Focus: Keyword Density Validation`)

      // Primary: Validate and refine keyword density
      const keywordValidation = this.validateKeywordDensity(optimizedContent, seoKeywords)
      optimizedContent = keywordValidation.content
      seoScore += keywordValidation.score

      // Secondary: Title optimization with keyword focus
      const titleOptimization = this.optimizeKeywordTitle(article.title, seoKeywords)
      optimizedTitle = titleOptimization.title
      seoScore += titleOptimization.score

      // Tertiary: Structure enhancement for keyword distribution
      const structureOptimization = this.optimizeKeywordStructure(optimizedContent, seoKeywords)
      optimizedContent = structureOptimization.content
      seoScore += structureOptimization.score

      // Final keyword density assessment
      const finalScore = this.calculateKeywordOptimizedScore(optimizedTitle, optimizedContent, seoKeywords, article.keywordAnalysis)

      console.log('✅ KEYWORD DENSITY OPTIMIZATION COMPLETE:')
      console.log(`  - Final SEO Score: ${Math.round((seoScore + finalScore) / 2)}`)
      console.log(`  - Keyword Density Validated: Yes`)
      console.log(`  - Distribution Optimized: Yes`)

      return {
        title: optimizedTitle,
        content: optimizedContent,
        metaDescription: article.metaDescription,
        seoScore: Math.round((seoScore + finalScore) / 2),
        keywordAnalysis: article.keywordAnalysis,
        optimizationReport: article.optimizationReport || 'Keyword density optimized'
      }

    } catch (error) {
      console.error('❌ Keyword density optimization failed:', error)
      return {
        ...article,
        seoScore: 0
      }
    }
  }

  private validateKeywordDensity(content: string, keywords: any[]) {
    let optimizedContent = content
    let score = 50 // Base score

    console.log('📊 KEYWORD DENSITY VALIDATION:')
    
    const wordCount = content.split(' ').length
    console.log(`  - Total Word Count: ${wordCount}`)
    
    // Primary keywords validation (0.8-1.2% target)
    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    
    for (const keyword of primaryKeywords.slice(0, 2)) {
      const keywordCount = this.countKeywordOccurrences(content, keyword.keyword_text)
      const density = (keywordCount / wordCount) * 100
      
      console.log(`  - Primary "${keyword.keyword_text}": ${density.toFixed(2)}% (${keywordCount} occurrences)`)

      if (density >= 0.8 && density <= 1.2) {
        score += 25
        console.log(`    ✅ Perfect density range: +25 points`)
      } else if (density < 0.8) {
        // Density too low - content likely needs more keyword integration
        const targetOccurrences = Math.ceil((1.0 * wordCount) / 100)
        const additionalNeeded = Math.max(0, targetOccurrences - keywordCount)
        
        if (additionalNeeded > 0 && additionalNeeded <= 3) {
          optimizedContent = this.addKeywordStrategically(optimizedContent, keyword.keyword_text, additionalNeeded)
          score += 15
          console.log(`    📈 Added ${additionalNeeded} strategic occurrences: +15 points`)
        } else {
          score += 8
          console.log(`    ⚠️ Density below optimal, but content preserved: +8 points`)
        }
      } else if (density > 1.5) {
        // Density too high - reduce with semantic variations
        optimizedContent = this.reduceKeywordDensityWithVariations(optimizedContent, keyword.keyword_text, density)
        score += 18
        console.log(`    📉 Reduced excessive density with variations: +18 points`)
      }
    }

    // Secondary keywords validation (0.3-0.7% target)
    const secondaryKeywords = keywords.filter(k => !k.is_primary && k.keyword_type === 'secondary')
    
    for (const keyword of secondaryKeywords.slice(0, 5)) {
      const keywordCount = this.countKeywordOccurrences(content, keyword.keyword_text)
      const density = (keywordCount / wordCount) * 100

      console.log(`  - Secondary "${keyword.keyword_text}": ${density.toFixed(2)}% (${keywordCount} occurrences)`)

      if (density >= 0.3 && density <= 0.7) {
        score += 10
        console.log(`    ✅ Optimal secondary density: +10 points`)
      } else if (density < 0.3 && keywordCount === 0) {
        optimizedContent = this.addKeywordStrategically(optimizedContent, keyword.keyword_text, 1)
        score += 6
        console.log(`    📈 Added strategic occurrence: +6 points`)
      }
    }

    console.log(`  - Keyword Density Validation Score: ${score}`)

    return {
      content: optimizedContent,
      score: Math.min(score, 100)
    }
  }

  private optimizeKeywordTitle(title: string, keywords: any[]) {
    let optimizedTitle = title
    let score = 40 // Base score

    console.log('🔍 KEYWORD TITLE OPTIMIZATION:')
    console.log(`  - Original: ${title}`)

    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    
    if (primaryKeywords.length > 0) {
      const primaryKeyword = primaryKeywords[0].keyword_text
      
      if (title.toLowerCase().includes(primaryKeyword.toLowerCase())) {
        score += 30
        console.log(`  - Primary keyword found in title: +30 points`)
      } else {
        optimizedTitle = this.insertKeywordInTitle(title, primaryKeyword)
        score += 20
        console.log(`  - Primary keyword inserted strategically: +20 points`)
      }
    }

    // Title length optimization (50-60 characters ideal)
    if (optimizedTitle.length >= 50 && optimizedTitle.length <= 60) {
      score += 20
      console.log(`  - Perfect title length: +20 points`)
    } else if (optimizedTitle.length > 70) {
      score -= 15
      console.log(`  - Title too long: -15 points`)
    }

    console.log(`  - Final Title: ${optimizedTitle}`)
    console.log(`  - Title Score: ${score}`)

    return {
      title: optimizedTitle,
      score: score
    }
  }

  private optimizeKeywordStructure(content: string, keywords: any[]) {
    let optimizedContent = content
    let score = 0

    console.log('🏗️ KEYWORD STRUCTURE OPTIMIZATION:')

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

    // Ensure primary keywords appear in strategic locations
    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    for (const keyword of primaryKeywords.slice(0, 2)) {
      const keywordText = keyword.keyword_text
      
      // Check for keyword in headings
      const headingRegex = /<h[23][^>]*>([^<]*)<\/h[23]>/gi
      const headings = content.match(headingRegex) || []
      
      const keywordInHeadings = headings.some(heading => 
        heading.toLowerCase().includes(keywordText.toLowerCase())
      )
      
      if (keywordInHeadings) {
        score += 15
        console.log(`  - Keyword "${keywordText}" strategically placed in headings: +15 points`)
      } else {
        optimizedContent = this.addKeywordToHeadingStrategically(optimizedContent, keywordText)
        score += 10
        console.log(`  - Added keyword to heading strategically: +10 points`)
      }

      // Check for keyword in first paragraph
      const firstParagraph = content.match(/<p[^>]*>([^<]*)<\/p>/i)?.[1] || content.substring(0, 200)
      if (firstParagraph.toLowerCase().includes(keywordText.toLowerCase())) {
        score += 12
        console.log(`  - Keyword in first paragraph: +12 points`)
      }

      // Check for keyword in conclusion/last paragraph
      const lastParagraph = content.match(/<p[^>]*>([^<]*)<\/p>/gi)?.slice(-1)[0] || content.substring(content.length - 200)
      if (lastParagraph.toLowerCase().includes(keywordText.toLowerCase())) {
        score += 10
        console.log(`  - Keyword in conclusion: +10 points`)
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

  private addKeywordStrategically(content: string, keyword: string, targetCount: number): string {
    let modifiedContent = content
    let addedCount = 0

    // Strategy 1: Add to strategic locations (headings, first/last paragraphs)
    if (addedCount < targetCount) {
      // Try to add to a subheading naturally
      const h2Match = modifiedContent.match(/<h2[^>]*>([^<]*)<\/h2>/i)
      if (h2Match && !h2Match[1].toLowerCase().includes(keyword.toLowerCase())) {
        modifiedContent = modifiedContent.replace(h2Match[0], 
          h2Match[0].replace(h2Match[1], `${h2Match[1]} ${keyword}`)
        )
        addedCount++
      }
    }

    // Strategy 2: Add to middle paragraphs contextually
    if (addedCount < targetCount) {
      const sentences = modifiedContent.split('.')
      if (sentences.length > 3) {
        const midPoint = Math.floor(sentences.length / 2)
        sentences[midPoint] = sentences[midPoint].replace(
          /\b(this approach|this method|this strategy)\b/i,
          `$1 for ${keyword}`
        )
        modifiedContent = sentences.join('.')
        addedCount++
      }
    }

    return modifiedContent
  }

  private reduceKeywordDensityWithVariations(content: string, keyword: string, currentDensity: number): string {
    const variations = this.generateAdvancedKeywordVariations(keyword)
    let modifiedContent = content
    
    // Replace every 3rd occurrence with a semantic variation
    let occurrenceCount = 0
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi')
    
    modifiedContent = modifiedContent.replace(regex, (match) => {
      occurrenceCount++
      if (occurrenceCount % 3 === 0 && variations.length > 0) {
        const variationIndex = Math.floor(occurrenceCount / 3) % variations.length
        return variations[variationIndex]
      }
      return match
    })

    return modifiedContent
  }

  private generateAdvancedKeywordVariations(keyword: string): string[] {
    const variations = []
    
    // Advanced semantic variations
    if (keyword.includes(' ')) {
      variations.push(keyword.replace(/s$/, ''))
      variations.push(`${keyword} solutions`)
      variations.push(`${keyword} strategies`)
      variations.push(`${keyword} approaches`)
      variations.push(`${keyword} methods`)
    }
    
    // Add contextual variations
    variations.push(`effective ${keyword}`)
    variations.push(`professional ${keyword}`)
    
    return variations.slice(0, 5) // Limit to 5 variations
  }

  private addKeywordToHeadingStrategically(content: string, keyword: string): string {
    const h2Regex = /<h2[^>]*>([^<]*)<\/h2>/i
    const match = content.match(h2Regex)
    
    if (match && !match[1].toLowerCase().includes(keyword.toLowerCase())) {
      return content.replace(h2Regex, `<h2>${match[1]} and ${keyword}</h2>`)
    }
    
    return content
  }

  private insertKeywordInTitle(title: string, keyword: string): string {
    if (title.length + keyword.length + 3 <= 65) {
      return `${keyword}: ${title}`
    } else if (title.includes(' - ')) {
      return title.replace(' - ', ` ${keyword} - `)
    } else if (title.includes(' | ')) {
      return title.replace(' | ', ` ${keyword} | `)
    }
    return title
  }

  private async addInternalLinks(content: string, keywords: any[]): Promise<string> {
    // Enhanced internal linking would integrate with existing articles
    // For now, return content as-is but this could be expanded
    return content
  }

  private calculateKeywordOptimizedScore(title: string, content: string, keywords: any[], keywordAnalysis?: string): number {
    let score = 0

    // Keyword density scoring (highest weight)
    for (const keyword of keywords.slice(0, 8)) {
      const wordCount = content.split(' ').length
      const density = (this.countKeywordOccurrences(content, keyword.keyword_text) / wordCount) * 100
      
      if (keyword.is_primary && density >= 0.8 && density <= 1.2) {
        score += 15 // Higher weight for primary keyword density
      } else if (!keyword.is_primary && density >= 0.3 && density <= 0.7) {
        score += 8 // Good weight for secondary keyword density
      } else if (density > 0 && density <= 2.0) {
        score += 4 // Some points for keyword presence within reasonable range
      }
    }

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

    console.log(`📊 KEYWORD-OPTIMIZED SEO SCORE:`)
    console.log(`  - Final Score: ${Math.min(score, 100)}/100`)
    console.log(`  - Keyword Density Weight: 60%`)
    console.log(`  - Content Quality Weight: 40%`)

    return Math.min(score, 100)
  }
}
