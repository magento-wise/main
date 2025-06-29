
/**
 * Integration layer for the hierarchical prompt system with existing AuthorityRank API
 */

import { generateAuthorityRankPrompt } from './index';
import type { UserStrategySettings } from './types';

/**
 * Enhanced article generation integration
 * Updates the existing generate-articles API to use hierarchical prompts
 */
export async function enhanceArticleGenerationWithHierarchy(
  existingUserSettings: any,
  transcript: string,
  previewData?: any
): Promise<{
  prompt: string;
  qualityMetrics: any;
  userOverrides: string[];
  conflictsResolved: any[];
}> {
  try {
    // Transform existing user settings to new format
    const hierarchicalUserSettings: UserStrategySettings = {
      // Core strategy settings
      contentGoal: existingUserSettings.contentGoal || 'brandBuilding',
      messageStyle: Array.isArray(existingUserSettings.messageStyle) 
        ? existingUserSettings.messageStyle 
        : ['professional'],
      communicationStyle: existingUserSettings.communicationStyle || 'professional',
      contentDepth: existingUserSettings.contentDepth || 'stepByStep',
      contentLength: existingUserSettings.contentLength || 'medium',
      language: existingUserSettings.language || 'English',
      campaignStrategy: existingUserSettings.campaignStrategy || 'standalone',
      
      // User override capabilities
      speakerAttribution: existingUserSettings.speakerAttribution,
      customInstructions: existingUserSettings.customInstructions,
      minimumWordCount: getWordCountFromLength(existingUserSettings.contentLength),
      includeMetrics: existingUserSettings.includeMetrics,
      
      // Audience profile
      audienceProfile: existingUserSettings.audienceProfile || {},
      
      // Visual design
      visualDesign: existingUserSettings.visualDesign || {},
      
      // Advanced features
      enableLLMO: existingUserSettings.enableLLMO || false,
      customPrompt: existingUserSettings.customPrompt || ''
    };
    
    // Generate hierarchical prompt
    const result = await generateAuthorityRankPrompt(
      hierarchicalUserSettings,
      transcript,
      previewData
    );
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to generate hierarchical prompt');
    }
    
    return {
      prompt: result.prompt,
      qualityMetrics: {
        qualityScore: result.qualityScore,
        promptVersion: result.promptVersion,
        metadata: result.metadata
      },
      userOverrides: result.userOverrides,
      conflictsResolved: result.conflictsResolved
    };
    
  } catch (error) {
    console.error('Error in hierarchical prompt integration:', error);
    throw error;
  }
}

/**
 * Convert content length to word count
 */
function getWordCountFromLength(contentLength: string): number {
  switch (contentLength) {
    case 'short': return 800;
    case 'long': return 2500;
    case 'medium':
    default: return 1500;
  }
}

/**
 * Backward compatibility function for existing API calls
 */
export function createLegacyPrompt(
  videoTitle: string,
  transcript: string,
  customerSettings: any,
  audienceChallenges: string[],
  audienceAspirations: string,
  brandSettings: any,
  seoKeywords: any[]
): string {
  // This maintains compatibility with the existing system
  // while the new hierarchical system is gradually adopted
  
  console.log('Using legacy prompt generation for backward compatibility');
  
  // Generate a basic prompt structure for backward compatibility
  return `Create a comprehensive article based on the following requirements:

Title: ${videoTitle}
Content Strategy: ${customerSettings.contentGoal || 'informative'}
Communication Style: ${customerSettings.communicationStyle || 'professional'}
Target Language: ${customerSettings.language || 'English'}
Content Depth: ${customerSettings.contentDepth || 'comprehensive'}

Source Content:
${transcript}

Quality Requirements:
- Minimum 1500 words
- Include actionable insights
- Optimize for SEO
- Maintain professional tone
- Align with brand voice

Generate the complete article following these requirements.`;
}

/**
 * Migration utility to help transition existing customers to the new system
 */
export function migrateCustomerSettingsToHierarchical(
  existingSettings: any
): UserStrategySettings {
  return {
    contentGoal: existingSettings.contentGoal || 'brandBuilding',
    messageStyle: Array.isArray(existingSettings.messageStyle) 
      ? existingSettings.messageStyle 
      : ['professional'],
    communicationStyle: existingSettings.communicationStyle || 'professional',
    contentDepth: existingSettings.contentDepth || 'stepByStep',
    contentLength: existingSettings.contentLength || 'medium',
    language: existingSettings.language || 'English',
    campaignStrategy: existingSettings.campaignStrategy || 'standalone',
    speakerAttribution: existingSettings.speakerAttribution || false,
    customInstructions: existingSettings.customInstructions || '',
    includeMetrics: existingSettings.includeMetrics !== false,
    audienceProfile: existingSettings.audienceProfile || {},
    visualDesign: existingSettings.visualDesign || {},
    enableLLMO: existingSettings.enableLLMO || false,
    customPrompt: existingSettings.customPrompt || ''
  };
}
