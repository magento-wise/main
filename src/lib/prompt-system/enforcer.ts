/**
 * Prompt System Enforcer
 * Prevents hardcoded prompts and ensures only hierarchical prompt system is used
 */

import { generateAuthorityRankPrompt } from './index';
import type { UserStrategySettings } from './types';

export class PromptSystemEnforcer {
  private static readonly HARDCODED_PROMPT_PATTERNS = [
    /Generate a comprehensive.*article/i,
    /Create a detailed.*professional article/i,
    /Please create.*SEO-optimized/i,
    /Write an article.*based on/i,
    /TITLE:.*EXCERPT:.*CONTENT:/i,
    /Make the content valuable.*engaging/i
  ];

  private static readonly REQUIRED_HIERARCHICAL_MARKERS = [
    'HIERARCHICAL_PROMPT_SYSTEM',
    'USER_STRATEGY_APPLIED',
    'QUALITY_SCORE'
  ];

  /**
   * Enforce hierarchical prompt usage - throws error if hardcoded prompt detected
   */
  static enforceHierarchicalPrompt(
    userSettings: any,
    transcript: string,
    previewData?: any
  ): Promise<{
    prompt: string;
    qualityScore: number;
    isEnforced: true;
    metadata: any;
  }> {
    return new Promise(async (resolve, reject) => {
      try {
        console.log('🛡️ PROMPT ENFORCER: Generating hierarchical prompt...');
        
        // Transform user settings to hierarchical format
        const hierarchicalSettings: UserStrategySettings = this.transformToHierarchical(userSettings);
        
        // Generate using hierarchical system
        const result = await generateAuthorityRankPrompt(
          hierarchicalSettings,
          transcript,
          previewData
        );

        if (!result.success) {
          throw new Error(`PROMPT ENFORCER: Hierarchical prompt generation failed: ${result.error}`);
        }

        // Validate the generated prompt
        const validation = this.validateHierarchicalPrompt(result.prompt);
        if (!validation.isValid) {
          throw new Error(`PROMPT ENFORCER: Generated prompt failed validation: ${validation.reason}`);
        }

        // Add enforcement markers
        const enforcedPrompt = this.addEnforcementMarkers(result.prompt, result.qualityScore);

        console.log('✅ PROMPT ENFORCER: Hierarchical prompt validated and enforced');
        
        resolve({
          prompt: enforcedPrompt,
          qualityScore: result.qualityScore,
          isEnforced: true,
          metadata: {
            ...result.metadata,
            enforcedAt: new Date().toISOString(),
            enforcementVersion: '1.0.0',
            userOverrides: result.userOverrides,
            conflictsResolved: result.conflictsResolved
          }
        });

      } catch (error) {
        console.error('❌ PROMPT ENFORCER: Failed to enforce hierarchical prompt:', error);
        reject(new Error(`PROMPT ENFORCER FAILURE: ${error.message}`));
      }
    });
  }

  /**
   * Detect if a prompt is hardcoded
   */
  static detectHardcodedPrompt(prompt: string): {
    isHardcoded: boolean;
    detectedPatterns: string[];
    confidence: number;
  } {
    const detectedPatterns: string[] = [];
    let matchCount = 0;

    // Check for hardcoded patterns
    this.HARDCODED_PROMPT_PATTERNS.forEach((pattern, index) => {
      if (pattern.test(prompt)) {
        detectedPatterns.push(`Pattern ${index + 1}: ${pattern.source}`);
        matchCount++;
      }
    });

    // Check for missing hierarchical markers
    const missingMarkers = this.REQUIRED_HIERARCHICAL_MARKERS.filter(
      marker => !prompt.includes(marker)
    );

    if (missingMarkers.length > 0) {
      detectedPatterns.push(`Missing hierarchical markers: ${missingMarkers.join(', ')}`);
      matchCount += missingMarkers.length;
    }

    const confidence = Math.min((matchCount / (this.HARDCODED_PROMPT_PATTERNS.length + this.REQUIRED_HIERARCHICAL_MARKERS.length)) * 100, 100);

    return {
      isHardcoded: matchCount > 0,
      detectedPatterns,
      confidence
    };
  }

  /**
   * Validate hierarchical prompt
   */
  private static validateHierarchicalPrompt(prompt: string): {
    isValid: boolean;
    reason?: string;
  } {
    // Check for hardcoded patterns
    const hardcodedCheck = this.detectHardcodedPrompt(prompt);
    if (hardcodedCheck.isHardcoded && hardcodedCheck.confidence > 50) {
      return {
        isValid: false,
        reason: `Hardcoded prompt detected with ${hardcodedCheck.confidence}% confidence: ${hardcodedCheck.detectedPatterns.join(', ')}`
      };
    }

    // Check for required hierarchical markers
    const hasHierarchicalMarkers = this.REQUIRED_HIERARCHICAL_MARKERS.some(
      marker => prompt.includes(marker)
    );

    if (!hasHierarchicalMarkers) {
      return {
        isValid: false,
        reason: 'Missing hierarchical prompt system markers'
      };
    }

    return { isValid: true };
  }

  /**
   * Add enforcement markers to prompt
   */
  private static addEnforcementMarkers(prompt: string, qualityScore: number): string {
    const timestamp = new Date().toISOString();
    
    return `<!-- HIERARCHICAL_PROMPT_SYSTEM: ENFORCED -->
<!-- USER_STRATEGY_APPLIED: TRUE -->
<!-- QUALITY_SCORE: ${qualityScore} -->
<!-- ENFORCED_AT: ${timestamp} -->
<!-- ENFORCEMENT_VERSION: 1.0.0 -->

${prompt}

<!-- END_HIERARCHICAL_PROMPT_SYSTEM -->`;
  }

  /**
   * Transform existing settings to hierarchical format
   */
  private static transformToHierarchical(existingSettings: any): UserStrategySettings {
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
      minimumWordCount: this.getWordCountFromLength(existingSettings.contentLength),
      includeMetrics: existingSettings.includeMetrics !== false,
      audienceProfile: existingSettings.audienceProfile || {},
      visualDesign: existingSettings.visualDesign || {},
      enableLLMO: existingSettings.enableLLMO || false,
      customPrompt: existingSettings.customPrompt || ''
    };
  }

  /**
   * Convert content length to word count
   */
  private static getWordCountFromLength(contentLength: string): number {
    switch (contentLength) {
      case 'short': return 800;
      case 'long': return 2500;
      case 'medium':
      default: return 1500;
    }
  }

  /**
   * Log enforcement activity for monitoring
   */
  static logEnforcementActivity(
    action: 'ENFORCED' | 'BLOCKED' | 'WARNING',
    details: any
  ): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      action,
      details,
      enforcementVersion: '1.0.0'
    };

    console.log(`🛡️ PROMPT ENFORCER [${action}]:`, logEntry);
    
    // In production, you might want to send this to a monitoring service
    // or store in a database for audit purposes
  }
}

/**
 * Convenience function to enforce hierarchical prompts
 */
export async function enforceHierarchicalPrompt(
  userSettings: any,
  transcript: string,
  previewData?: any
) {
  return PromptSystemEnforcer.enforceHierarchicalPrompt(userSettings, transcript, previewData);
}

/**
 * Convenience function to detect hardcoded prompts
 */
export function detectHardcodedPrompt(prompt: string) {
  return PromptSystemEnforcer.detectHardcodedPrompt(prompt);
}