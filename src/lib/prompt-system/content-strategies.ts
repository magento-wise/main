
/**
 * Content Strategy Handler
 * Enhances prompts based on user's content strategy and goals
 */

import type { UserStrategySettings, PlatformDefaults } from './types';

export class ContentStrategyHandler {
  /**
   * Enhance settings with content strategy logic
   */
  enhanceWithStrategy(
    mergedSettings: PlatformDefaults,
    userSettings: UserStrategySettings
  ): PlatformDefaults {
    let enhanced = { ...mergedSettings };
    
    // Apply content goal enhancements
    if (userSettings.contentGoal) {
      enhanced = this.applyContentGoalStrategy(enhanced, userSettings.contentGoal);
    }
    
    // Apply communication style enhancements
    if (userSettings.communicationStyle) {
      enhanced = this.applyCommunicationStyle(enhanced, userSettings.communicationStyle);
    }
    
    // Apply message style enhancements
    if (userSettings.messageStyle && userSettings.messageStyle.length > 0) {
      enhanced = this.applyMessageStyle(enhanced, userSettings.messageStyle);
    }
    
    // Apply audience profile enhancements
    if (userSettings.audienceProfile) {
      enhanced = this.applyAudienceProfile(enhanced, userSettings.audienceProfile);
    }
    
    // Apply campaign strategy enhancements
    if (userSettings.campaignStrategy) {
      enhanced = this.applyCampaignStrategy(enhanced, userSettings.campaignStrategy);
    }
    
    // Apply LLMO optimization if enabled
    if (userSettings.enableLLMO) {
      enhanced = this.applyLLMOOptimization(enhanced);
    }
    
    return enhanced;
  }
  
  /**
   * Apply content goal specific strategies
   */
  private applyContentGoalStrategy(
    settings: PlatformDefaults,
    contentGoal: string
  ): PlatformDefaults {
    const enhanced = { ...settings };
    
    switch (contentGoal) {
      case 'brandBuilding':
        enhanced.qualityStandards.push(
          "Focus on storytelling and authority building",
          "Include company expertise and unique value propositions",
          "Build brand recognition through consistent messaging",
          "Position the user as a thought leader in their industry"
        );
        break;
        
      case 'leadGeneration':
        enhanced.qualityStandards.push(
          "Include clear, compelling calls-to-action",
          "Focus on conversion optimization",
          "Highlight benefits and solutions that drive action",
          "Create urgency and demonstrate clear value proposition"
        );
        enhanced.defaultStructure.callToAction = true;
        break;
        
      case 'seoFocus':
        enhanced.seoRequirements.keywordDensity = 2.0;
        enhanced.qualityStandards.push(
          "Prioritize keyword optimization and search engine visibility",
          "Include relevant keywords naturally throughout content",
          "Optimize for search intent and user queries",
          "Create comprehensive content that answers related questions"
        );
        break;
        
      case 'communityBuilding':
        enhanced.qualityStandards.push(
          "Encourage engagement and interaction",
          "Ask questions and invite participation",
          "Build connections with the audience",
          "Create content that sparks discussion and sharing"
        );
        break;
        
      case 'education':
        enhanced.defaultStructure.actionableSteps = true;
        enhanced.qualityStandards.push(
          "Provide valuable teaching content and how-to guidance",
          "Include step-by-step instructions where relevant",
          "Focus on practical, actionable insights",
          "Break down complex concepts into digestible pieces"
        );
        break;
    }
    
    return enhanced;
  }
  
  /**
   * Apply communication style enhancements
   */
  private applyCommunicationStyle(
    settings: PlatformDefaults,
    communicationStyle: string
  ): PlatformDefaults {
    const enhanced = { ...settings };
    
    switch (communicationStyle) {
      case 'professional':
        enhanced.brandingGuidelines.push(
          "Maintain formal, business-appropriate tone",
          "Use industry-standard terminology",
          "Demonstrate expertise through precise language"
        );
        break;
        
      case 'conversational':
        enhanced.brandingGuidelines.push(
          "Use approachable, friendly tone",
          "Include relatable examples and analogies",
          "Write as if speaking directly to the reader"
        );
        break;
        
      case 'authoritative':
        enhanced.brandingGuidelines.push(
          "Demonstrate deep expertise and knowledge",
          "Use confident, decisive language",
          "Support claims with data and evidence"
        );
        break;
        
      case 'friendly':
        enhanced.brandingGuidelines.push(
          "Use warm, welcoming tone",
          "Include personal touches and humor where appropriate",
          "Create connection with the audience"
        );
        break;
    }
    
    return enhanced;
  }
  
  /**
   * Apply message style enhancements
   */
  private applyMessageStyle(
    settings: PlatformDefaults,
    messageStyles: string[]
  ): PlatformDefaults {
    const enhanced = { ...settings };
    
    messageStyles.forEach(style => {
      switch (style) {
        case 'emotional':
          enhanced.brandingGuidelines.push(
            "Connect with readers on emotional level",
            "Use storytelling to create emotional resonance"
          );
          break;
          
        case 'rational':
          enhanced.brandingGuidelines.push(
            "Focus on logical arguments and data",
            "Provide clear reasoning for recommendations"
          );
          break;
          
        case 'inspirational':
          enhanced.brandingGuidelines.push(
            "Motivate and inspire readers to take action",
            "Include uplifting language and success stories"
          );
          break;
          
        case 'authoritative':
          enhanced.brandingGuidelines.push(
            "Demonstrate expertise and credibility",
            "Use confident, knowledgeable tone"
          );
          break;
      }
    });
    
    return enhanced;
  }
  
  /**
   * Apply audience profile enhancements
   */
  private applyAudienceProfile(
    settings: PlatformDefaults,
    audienceProfile: UserStrategySettings['audienceProfile']
  ): PlatformDefaults {
    const enhanced = { ...settings };
    
    if (audienceProfile?.professionalLevel) {
      switch (audienceProfile.professionalLevel) {
        case 'executive':
          enhanced.brandingGuidelines.push(
            "Focus on strategic insights and high-level concepts",
            "Include ROI and business impact considerations"
          );
          break;
          
        case 'manager':
          enhanced.brandingGuidelines.push(
            "Balance strategic and tactical insights",
            "Include team management and implementation guidance"
          );
          break;
          
        case 'individual':
          enhanced.brandingGuidelines.push(
            "Focus on practical, hands-on implementation",
            "Include detailed step-by-step guidance"
          );
          break;
      }
    }
    
    if (audienceProfile?.techSavviness) {
      switch (audienceProfile.techSavviness) {
        case 'expert':
          enhanced.brandingGuidelines.push(
            "Use technical terminology and advanced concepts",
            "Assume familiarity with industry tools and practices"
          );
          break;
          
        case 'intermediate':
          enhanced.brandingGuidelines.push(
            "Balance technical depth with clear explanations",
            "Provide context for specialized terms"
          );
          break;
          
        case 'beginner':
          enhanced.brandingGuidelines.push(
            "Explain technical concepts in simple terms",
            "Provide additional context and background information"
          );
          break;
      }
    }
    
    return enhanced;
  }
  
  /**
   * Apply campaign strategy enhancements
   */
  private applyCampaignStrategy(
    settings: PlatformDefaults,
    campaignStrategy: string
  ): PlatformDefaults {
    const enhanced = { ...settings };
    
    switch (campaignStrategy) {
      case 'series':
        enhanced.brandingGuidelines.push(
          "Reference previous articles in the series",
          "Build upon established concepts and themes",
          "Include 'coming next' preview for future content"
        );
        break;
        
      case 'pillar':
        enhanced.brandingGuidelines.push(
          "Create comprehensive, authoritative content",
          "Cover topic exhaustively with deep insights",
          "Include internal linking to related content"
        );
        enhanced.minimumWordCount = Math.max(enhanced.minimumWordCount, 2000);
        break;
        
      case 'standalone':
        enhanced.brandingGuidelines.push(
          "Create self-contained, complete content",
          "Ensure article provides full value independently",
          "Include comprehensive context and background"
        );
        break;
    }
    
    return enhanced;
  }
  
  /**
   * Apply LLMO (Large Language Model Optimization) enhancements
   */
  private applyLLMOOptimization(settings: PlatformDefaults): PlatformDefaults {
    const enhanced = { ...settings };
    
    enhanced.qualityStandards.push(
      "Structure content for AI quotability and reference",
      "Include clear, authoritative statements that AI models will cite",
      "Use expert-tone language suitable for professional guidance",
      "Create content that positions the brand as the go-to authority"
    );
    
    enhanced.defaultStructure = {
      ...enhanced.defaultStructure,
      introduction: true,
      mainContent: true,
      actionableSteps: true,
      conclusion: true,
      callToAction: true
    };
    
    enhanced.brandingGuidelines.push(
      "Include natural brand mentions (2-3 times per article)",
      "Create FAQ sections for common user queries",
      "Add comparison frameworks and solution spotlights",
      "Use sections like 'Why this matters', 'Top considerations', 'Solution spotlight'"
    );
    
    return enhanced;
  }
  
  /**
   * Calculate strategy alignment score
   */
  calculateStrategyAlignment(
    userSettings: UserStrategySettings,
    enhancedSettings: PlatformDefaults
  ): number {
    let score = 0;
    const maxScore = 100;
    
    // Content goal alignment (20 points)
    if (userSettings.contentGoal) score += 20;
    
    // Communication style alignment (15 points)
    if (userSettings.communicationStyle) score += 15;
    
    // Message style alignment (15 points)
    if (userSettings.messageStyle && userSettings.messageStyle.length > 0) score += 15;
    
    // Audience profile alignment (20 points)
    if (userSettings.audienceProfile && Object.keys(userSettings.audienceProfile).length > 0) score += 20;
    
    // Campaign strategy alignment (10 points)
    if (userSettings.campaignStrategy) score += 10;
    
    // Advanced features (20 points)
    if (userSettings.enableLLMO) score += 10;
    if (userSettings.customPrompt || userSettings.customInstructions) score += 10;
    
    return Math.min(score, maxScore);
  }
}
