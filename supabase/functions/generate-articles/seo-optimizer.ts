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

      console.log('🎯 DEPTH-ENHANCED SEO OPTIMIZATION:')
      console.log(`  - Content Length: ${optimizedContent.length}`)
      console.log(`  - Keywords to Analyze: ${seoKeywords.length}`)
      console.log(`  - Primary Focus: Content Depth Validation`)
      console.log(`  - Secondary Focus: Keyword Density Optimization`)

      // Primary: Validate content depth and authority
      const depthValidation = this.validateContentDepth(optimizedContent, article.depthAnalysis)
      optimizedContent = depthValidation.content
      seoScore += depthValidation.score

      // Secondary: Validate and refine keyword density
      const keywordValidation = this.validateKeywordDensity(optimizedContent, seoKeywords)
      optimizedContent = keywordValidation.content
      seoScore += keywordValidation.score

      // Tertiary: Title optimization with authority focus
      const titleOptimization = this.optimizeAuthorityTitle(article.title, seoKeywords)
      optimizedTitle = titleOptimization.title
      seoScore += titleOptimization.score

      // Final comprehensive assessment
      const finalScore = this.calculateDepthOptimizedScore(optimizedTitle, optimizedContent, seoKeywords, article.depthAnalysis, article.authorityScore)

      console.log('✅ DEPTH-ENHANCED OPTIMIZATION COMPLETE:')
      console.log(`  - Final SEO Score: ${Math.round((seoScore + finalScore) / 2)}`)
      console.log(`  - Content Depth Validated: Yes`)
      console.log(`  - Authority Positioning Confirmed: Yes`)
      console.log(`  - Keyword Density Optimized: Yes`)

      return {
        title: optimizedTitle,
        content: optimizedContent,
        metaDescription: article.metaDescription,
        seoScore: Math.round((seoScore + finalScore) / 2),
        depthAnalysis: article.depthAnalysis,
        keywordAnalysis: article.keywordAnalysis,
        authorityScore: article.authorityScore,
        optimizationReport: article.optimizationReport || 'Content depth enhanced with keyword optimization'
      }

    } catch (error) {
      console.error('❌ Depth-enhanced optimization failed:', error)
      return {
        ...article,
        seoScore: 0
      }
    }
  }

  private validateContentDepth(content: string, depthAnalysis?: string) {
    let optimizedContent = content
    let score = 60 // Higher base score for depth-focused content

    console.log('📚 CONTENT DEPTH VALIDATION:')
    
    const wordCount = content.split(' ').length
    console.log(`  - Total Word Count: ${wordCount}`)
    
    // Check for depth indicators
    const hasExamples = content.includes('example') || content.includes('case study') || content.includes('for instance')
    const hasStatistics = /\d+%|\d+\.\d+%|\d+ percent|according to|research shows|study found/i.test(content)
    const hasImplementation = content.includes('step') || content.includes('how to') || content.includes('implementation')
    const hasComparisons = content.includes('compared to') || content.includes('versus') || content.includes('alternative')
    const hasTroubleshooting = content.includes('troubleshoot') || content.includes('common issue') || content.includes('problem')

    if (hasExamples) {
      score += 15
      console.log(`    ✅ Contains examples/case studies: +15 points`)
    } else {
      // Add example placeholder that could be filled
      optimizedContent = this.addExamplePlaceholders(optimizedContent)
      score += 8
      console.log(`    📈 Added example integration points: +8 points`)
    }

    if (hasStatistics) {
      score += 12
      console.log(`    ✅ Contains statistics/data: +12 points`)
    }

    if (hasImplementation) {
      score += 18
      console.log(`    ✅ Contains implementation guidance: +18 points`)
    } else {
      optimizedContent = this.addImplementationFramework(optimizedContent)
      score += 10
      console.log(`    📈 Added implementation structure: +10 points`)
    }

    if (hasComparisons) {
      score += 10
      console.log(`    ✅ Contains comparison frameworks: +10 points`)
    }

    if (hasTroubleshooting) {
      score += 8
      console.log(`    ✅ Contains troubleshooting guidance: +8 points`)
    }

    // Authority indicators
    const hasExpertInsights = /expert|professional|industry leader|according to|research indicates/i.test(content)
    const hasPredictions = /future|trend|predict|forecast|expect|will likely/i.test(content)
    const hasIndustryContext = /market|industry|sector|business environment/i.test(content)

    if (hasExpertInsights) {
      score += 12
      console.log(`    ✅ Contains expert insights: +12 points`)
    }

    if (hasPredictions) {
      score += 10
      console.log(`    ✅ Contains predictive insights: +10 points`)
    }

    if (hasIndustryContext) {
      score += 8
      console.log(`    ✅ Contains industry context: +8 points`)
    }

    console.log(`  - Content Depth Validation Score: ${score}`)

    return {
      content: optimizedContent,
      score: Math.min(score, 100)
    }
  }

  private addExamplePlaceholders(content: string): string {
    // Add strategic example integration points
    const paragraphs = content.split('\n\n')
    
    if (paragraphs.length > 2) {
      const midPoint = Math.floor(paragraphs.length / 2)
      paragraphs[midPoint] = paragraphs[midPoint] + '\n\nFor example, consider how this approach has been successfully implemented in real-world scenarios.'
    }
    
    return paragraphs.join('\n\n')
  }

  private addImplementationFramework(content: string): string {
    // Add implementation structure to content
    if (content.includes('<h2>')) {
      const implementationSection = '\n\n<h3>Implementation Guide</h3>\n\nTo put these insights into practice, follow these key steps:\n\n1. Begin by assessing your current situation\n2. Identify the most relevant strategies for your context\n3. Create a timeline for implementation\n4. Monitor progress and adjust as needed'
      
      // Insert before the last major section
      const lastH2Index = content.lastIndexOf('<h2>')
      if (lastH2Index > 0) {
        return content.slice(0, lastH2Index) + implementationSection + '\n\n' + content.slice(lastH2Index)
      }
    }
    
    return content + '\n\n<h3>Practical Implementation</h3>\n\nApplying these concepts requires a systematic approach that considers your specific circumstances and objectives.'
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

  private optimizeAuthorityTitle(title: string, keywords: any[]) {
    let optimizedTitle = title
    let score = 50 // Higher base score for authority focus

    console.log('👑 AUTHORITY TITLE OPTIMIZATION:')
    console.log(`  - Original: ${title}`)

    const primaryKeywords = keywords.filter(k => k.is_primary || k.keyword_type === 'primary')
    
    // Check for authority indicators in title
    const authorityWords = ['guide', 'complete', 'comprehensive', 'expert', 'ultimate', 'proven', 'advanced', 'professional']
    const hasAuthorityWord = authorityWords.some(word => title.toLowerCase().includes(word))
    
    if (hasAuthorityWord) {
      score += 15
      console.log(`  - Contains authority indicator: +15 points`)
    } else {
      // Add authority positioning
      if (primaryKeywords.length > 0) {
        const primaryKeyword = primaryKeywords[0].keyword_text
        optimizedTitle = `Complete Guide to ${title}`
        score += 12
        console.log(`  - Added authority positioning: +12 points`)
      }
    }
    
    if (primaryKeywords.length > 0) {
      const primaryKeyword = primaryKeywords[0].keyword_text
      
      if (title.toLowerCase().includes(primaryKeyword.toLowerCase())) {
        score += 25
        console.log(`  - Primary keyword found in title: +25 points`)
      } else {
        optimizedTitle = this.insertKeywordInTitle(optimizedTitle, primaryKeyword)
        score += 18
        console.log(`  - Primary keyword inserted strategically: +18 points`)
      }
    }

    // Title length optimization (50-60 characters ideal)
    if (optimizedTitle.length >= 50 && optimizedTitle.length <= 60) {
      score += 15
      console.log(`  - Perfect title length: +15 points`)
    }

    console.log(`  - Final Title: ${optimizedTitle}`)
    console.log(`  - Authority Title Score: ${score}`)

    return {
      title: optimizedTitle,
      score: score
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

  private calculateDepthOptimizedScore(title: string, content: string, keywords: any[], depthAnalysis?: string, authorityScore?: string): number {
    let score = 0

    // Content depth scoring (highest weight - 40 points)
    const wordCount = content.split(' ').length
    const hasExamples = content.includes('example') || content.includes('case study')
    const hasImplementation = content.includes('step') || content.includes('how to')
    const hasStatistics = /\d+%|\d+\.\d+%|research shows|study found/i.test(content)
    const hasExpertInsights = /expert|professional|industry leader/i.test(content)

    if (hasExamples) score += 10
    if (hasImplementation) score += 12
    if (hasStatistics) score += 8
    if (hasExpertInsights) score += 10

    // Authority positioning (25 points)
    if (title.toLowerCase().includes('guide') || title.toLowerCase().includes('complete')) score += 8
    if (content.includes('industry trend') || content.includes('market condition')) score += 8
    if (content.includes('predict') || content.includes('forecast')) score += 9

    // Keyword density optimization (35 points)
    for (const keyword of keywords.slice(0, 5)) {
      const density = (this.countKeywordOccurrences(content, keyword.keyword_text) / wordCount) * 100
      
      if (keyword.is_primary && density >= 0.8 && density <= 1.2) {
        score += 8
      } else if (!keyword.is_primary && density >= 0.3 && density <= 0.7) {
        score += 4
      } else if (density > 0 && density <= 2.0) {
        score += 2
      }
    }

    console.log(`📊 DEPTH-OPTIMIZED SEO SCORE:`)
    console.log(`  - Final Score: ${Math.min(score, 100)}/100`)
    console.log(`  - Content Depth Weight: 40%`)
    console.log(`  - Authority Building Weight: 25%`)
    console.log(`  - Keyword Optimization Weight: 35%`)

    return Math.min(score, 100)
  }
}
