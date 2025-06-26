// Utility functions for cleaning and formatting article content

export const stripHtmlCodeBlocks = (content: string): string => {
  if (!content) return '';
  
  // Remove HTML code blocks like ```html ... ```
  let cleaned = content.replace(/```html\s*[\s\S]*?```/gi, '');
  
  // Remove any other code blocks that might be present
  cleaned = cleaned.replace(/```[\s\S]*?```/gi, '');
  
  // Remove excessive whitespace and line breaks
  cleaned = cleaned.replace(/\n\s*\n\s*\n/g, '\n\n');
  
  // Trim whitespace
  cleaned = cleaned.trim();
  
  return cleaned;
};

export const extractExcerpt = (content: string, maxLength: number = 150): string => {
  if (!content) return '';
  
  // First clean the content
  const cleaned = stripHtmlCodeBlocks(content);
  
  // Remove any remaining HTML tags
  const textOnly = cleaned.replace(/<[^>]*>/g, '');
  
  // Extract first paragraph or sentences
  const sentences = textOnly.split(/[.!?]+/);
  let excerpt = '';
  
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (trimmed && excerpt.length + trimmed.length + 1 <= maxLength) {
      excerpt += (excerpt ? '. ' : '') + trimmed;
    } else {
      break;
    }
  }
  
  // If we still don't have enough, just truncate
  if (excerpt.length < 50 && textOnly.length > 0) {
    excerpt = textOnly.substring(0, maxLength).trim();
    if (excerpt.length === maxLength) {
      excerpt += '...';
    }
  } else if (excerpt && !excerpt.endsWith('.')) {
    excerpt += '...';
  }
  
  return excerpt;
};

export const cleanArticleTitle = (title: string): string => {
  if (!title) return '';
  
  // Remove any HTML code block markers from title
  let cleaned = title.replace(/```html\s*/gi, '');
  cleaned = cleaned.replace(/```/g, '');
  
  // Remove excessive whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  
  return cleaned;
};

export const formatArticleContent = (content: string): string => {
  if (!content) return '';
  
  // Clean HTML code blocks
  let formatted = stripHtmlCodeBlocks(content);
  
  // Ensure proper paragraph spacing
  formatted = formatted.replace(/\n{3,}/g, '\n\n');
  
  return formatted;
};

// New function to ensure WordPress-ready formatting
export const ensureWordPressReadyFormatting = (content: string): string => {
  if (!content) return '';
  
  // Remove any HTML tags that might have been added
  let cleaned = content.replace(/<[^>]*>/g, '');
  
  // Remove markdown syntax
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, ''); // Remove # headers
  cleaned = cleaned.replace(/\*\*(.*?)\*\*/g, '**$1**'); // Keep bold formatting with **
  cleaned = cleaned.replace(/\*(.*?)\*/g, '$1'); // Remove italic asterisks
  cleaned = cleaned.replace(/__(.*?)__/g, '**$1**'); // Convert __ to **
  cleaned = cleaned.replace(/_(.*?)_/g, '$1'); // Remove single underscores
  
  // Ensure proper spacing around bold headers
  cleaned = cleaned.replace(/\*\*(.*?)\*\*/g, (match, p1) => {
    return `\n\n**${p1.trim()}**\n\n`;
  });
  
  // Clean up excessive line breaks
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  
  // Trim and ensure proper structure
  cleaned = cleaned.trim();
  
  return cleaned;
};

// New function to validate customer preferences integration
export const validateCustomerPreferencesIntegration = (article: any, customerSettings: any): {
  score: number;
  issues: string[];
  recommendations: string[];
} => {
  const issues: string[] = [];
  const recommendations: string[] = [];
  let score = 0;
  
  if (!article || !customerSettings) {
    issues.push('Missing article or customer settings data');
    return { score: 0, issues, recommendations };
  }
  
  // Check content goal alignment
  if (customerSettings.contentGoal) {
    const goalKeywords = {
      'brandBuilding': ['brand', 'story', 'values', 'mission', 'identity'],
      'leadGeneration': ['contact', 'get started', 'learn more', 'download', 'sign up'],
      'seoFocus': ['search', 'optimize', 'ranking', 'keyword'],
      'communityBuilding': ['community', 'join', 'connect', 'engage'],
      'education': ['learn', 'understand', 'guide', 'tutorial', 'how to']
    };
    
    const relevantKeywords = goalKeywords[customerSettings.contentGoal as keyof typeof goalKeywords] || [];
    const hasGoalAlignment = relevantKeywords.some(keyword => 
      article.content?.toLowerCase().includes(keyword.toLowerCase())
    );
    
    if (hasGoalAlignment) {
      score += 20;
    } else {
      issues.push(`Content doesn't align with goal: ${customerSettings.contentGoal}`);
      recommendations.push(`Include more ${customerSettings.contentGoal}-focused content`);
    }
  }
  
  // Check communication style consistency
  if (customerSettings.communicationStyle) {
    const styleIndicators = {
      'professional': ['therefore', 'however', 'furthermore', 'consequently'],
      'casual': ['you\'ll', 'let\'s', 'here\'s', 'that\'s'],
      'authoritative': ['research shows', 'studies indicate', 'experts recommend'],
      'friendly': ['feel free', 'don\'t worry', 'great news', 'exciting']
    };
    
    const indicators = styleIndicators[customerSettings.communicationStyle as keyof typeof styleIndicators] || [];
    const hasStyleConsistency = indicators.some(indicator => 
      article.content?.toLowerCase().includes(indicator.toLowerCase())
    );
    
    if (hasStyleConsistency) {
      score += 15;
    } else {
      issues.push(`Communication style not consistent with: ${customerSettings.communicationStyle}`);
      recommendations.push(`Adjust tone to match ${customerSettings.communicationStyle} style`);
    }
  }
  
  // Check WordPress-ready formatting
  const hasProperFormatting = article.content?.includes('**') && 
                             !article.content?.includes('<') && 
                             !article.content?.includes('#');
  
  if (hasProperFormatting) {
    score += 20;
  } else {
    issues.push('Content not properly formatted for WordPress');
    recommendations.push('Ensure bold headers use ** formatting and no HTML/markdown');
  }
  
  // Check audience profile alignment
  if (customerSettings.audienceProfile) {
    const profile = customerSettings.audienceProfile;
    let audienceScore = 0;
    
    // Age group specific language
    if (profile.ageGroup === 'gen-z' && (article.content?.includes('trending') || article.content?.includes('viral'))) {
      audienceScore += 5;
    } else if (profile.ageGroup === 'millennials' && article.content?.includes('experience')) {
      audienceScore += 5;
    } else if (profile.ageGroup === 'gen-x' && article.content?.includes('efficient')) {
      audienceScore += 5;
    } else if (profile.ageGroup === 'baby-boomers' && article.content?.includes('traditional')) {
      audienceScore += 5;
    }
    
    // Professional level appropriate content
    if (profile.professionalLevel === 'executive' && article.content?.includes('strategic')) {
      audienceScore += 5;
    } else if (profile.professionalLevel === 'entry' && article.content?.includes('beginner')) {
      audienceScore += 5;
    }
    
    score += audienceScore;
    
    if (audienceScore === 0) {
      issues.push('Content doesn\'t reflect target audience characteristics');
      recommendations.push(`Tailor content for ${profile.ageGroup} ${profile.professionalLevel} audience`);
    }
  }
  
  // Check custom prompt integration
  if (customerSettings.customPrompt && customerSettings.customPrompt.trim()) {
    // Extract key phrases from custom prompt
    const customKeywords = customerSettings.customPrompt
      .toLowerCase()
      .split(/[,.\s]+/)
      .filter((word: string) => word.length > 3);
    
    const hasCustomIntegration = customKeywords.some((keyword: string) => 
      article.content?.toLowerCase().includes(keyword)
    );
    
    if (hasCustomIntegration) {
      score += 20;
    } else {
      issues.push('Custom instructions not reflected in content');
      recommendations.push('Better integrate custom prompt requirements');
    }
  }
  
  // Check content length alignment
  if (customerSettings.contentLength) {
    const wordCount = article.content?.split(' ').length || 0;
    const lengthTargets = {
      'short': { min: 800, max: 1200 },
      'medium': { min: 1200, max: 1800 },
      'long': { min: 2000, max: 2500 }
    };
    
    const target = lengthTargets[customerSettings.contentLength as keyof typeof lengthTargets];
    if (target && wordCount >= target.min && wordCount <= target.max) {
      score += 15;
    } else {
      issues.push(`Content length (${wordCount} words) doesn't match preference: ${customerSettings.contentLength}`);
      recommendations.push(`Adjust content to target ${customerSettings.contentLength} length`);
    }
  }
  
  // Check LLMO optimization if enabled
  if (customerSettings.enableLLMO) {
    const llmoElements = [
      'Why This Matters',
      'Top Considerations',
      'Solution Spotlight',
      'Expert Tips',
      'Frequently Asked Questions'
    ];
    
    const hasLLMOStructure = llmoElements.some(element => 
      article.content?.includes(element)
    );
    
    if (hasLLMOStructure) {
      score += 10;
    } else {
      issues.push('LLMO optimization structure not implemented');
      recommendations.push('Add LLMO-optimized sections for AI quotability');
    }
  }
  
  // Normalize score to 0-100
  const maxPossibleScore = 100;
  const normalizedScore = Math.min(100, (score / maxPossibleScore) * 100);
  
  return {
    score: Math.round(normalizedScore),
    issues,
    recommendations
  };
};

// New function to extract video URL from article content
export const extractVideoUrl = (content: string): string | null => {
  if (!content) return null;
  
  // Look for YouTube URL pattern in the source section
  const urlPattern = /\[Watch the original video[^\]]*\]\((https:\/\/[^\)]+)\)/;
  const match = content.match(urlPattern);
  
  return match ? match[1] : null;
};

// New function to check if article has source video URL
export const hasSourceVideoUrl = (content: string): boolean => {
  return content?.includes('**Source Video**') || false;
};

// New function to add source video URL if missing
export const ensureSourceVideoUrl = (content: string, videoUrl: string, channelName: string): string => {
  if (!content || hasSourceVideoUrl(content)) {
    return content;
  }
  
  const sourceSection = `

---

**Source Video**

This article was generated from the YouTube video: [Watch the original video on ${channelName}](${videoUrl})

*Original content created by ${channelName}*`;

  return content + sourceSection;
};
