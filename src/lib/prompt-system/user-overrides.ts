
/**
 * User Overrides Handler
 * Manages user preferences that can override platform defaults
 */

import type { UserStrategySettings, PlatformDefaults, ConflictAnalysis } from './types';

export class UserOverridesHandler {
  /**
   * Merge user settings with platform defaults
   * INTELLIGENT MERGING: Combine when no conflicts, override when conflicts exist
   */
  mergeUserSettings(
    platformDefaults: PlatformDefaults,
    userSettings: UserStrategySettings
  ): PlatformDefaults {
    const merged = { ...platformDefaults };
    
    // Handle speaker attribution override
    if (userSettings.speakerAttribution !== undefined) {
      merged.speakerAttribution = userSettings.speakerAttribution;
      if (userSettings.speakerAttribution) {
        merged.speakerRule = "Include appropriate attribution to the original speaker and their expertise.";
      }
    }
    
    // Handle content length override
    if (userSettings.minimumWordCount !== undefined) {
      merged.minimumWordCount = userSettings.minimumWordCount;
    }
    
    // Handle language override
    if (userSettings.language !== undefined) {
      merged.defaultLanguage = userSettings.language;
    }
    
    // Handle content depth override
    if (userSettings.contentDepth !== undefined) {
      merged.defaultContentDepth = userSettings.contentDepth;
    }
    
    // INTELLIGENT MERGING: Custom instructions + system quality standards
    if (userSettings.customInstructions) {
      // Check for conflicts in quality standards
      const hasConflictingStandards = this.hasConflictingInstructions(
        merged.qualityStandards, 
        userSettings.customInstructions
      );
      
      if (hasConflictingStandards) {
        // Override with user instructions when conflicts exist
        merged.qualityStandards = [
          `USER OVERRIDE: ${userSettings.customInstructions}`,
          ...merged.qualityStandards.filter(std => !this.isConflicting(std, userSettings.customInstructions))
        ];
      } else {
        // Merge when no conflicts - combine both system and user guidance
        merged.qualityStandards = [
          `USER ENHANCEMENT: ${userSettings.customInstructions}`,
          ...merged.qualityStandards
        ];
      }
    }
    
    // INTELLIGENT MERGING: Custom prompt + system branding guidelines
    if (userSettings.customPrompt) {
      const hasConflictingBranding = this.hasConflictingInstructions(
        merged.brandingGuidelines, 
        userSettings.customPrompt
      );
      
      if (hasConflictingBranding) {
        // Override when conflicts exist
        merged.brandingGuidelines = [
          `CUSTOM USER INSTRUCTIONS (OVERRIDE): ${userSettings.customPrompt}`,
          ...merged.brandingGuidelines.filter(guide => !this.isConflicting(guide, userSettings.customPrompt))
        ];
      } else {
        // Merge when no conflicts - enhance system guidelines with user requirements
        merged.brandingGuidelines = [
          `CUSTOM USER INSTRUCTIONS (MERGED): ${userSettings.customPrompt}`,
          ...merged.brandingGuidelines
        ];
      }
    }
    
    // Handle metrics extraction preference
    if (userSettings.includeMetrics !== undefined) {
      merged.extractAllMetrics = userSettings.includeMetrics;
    }
    
    return merged;
  }
  
  /**
   * Detect conflicts between user settings and platform defaults
   */
  detectConflicts(
    platformDefaults: PlatformDefaults,
    userSettings: UserStrategySettings
  ): ConflictAnalysis {
    const conflicts: ConflictAnalysis['conflicts'] = [];
    const userOverrides: string[] = [];
    const platformFallbacks: string[] = [];
    
    // Check speaker attribution conflict
    if (userSettings.speakerAttribution !== undefined && 
        userSettings.speakerAttribution !== platformDefaults.speakerAttribution) {
      conflicts.push({
        setting: 'speakerAttribution',
        platformValue: platformDefaults.speakerAttribution,
        userValue: userSettings.speakerAttribution,
        resolution: 'user_wins',
        reason: 'User explicitly requested speaker attribution preference'
      });
      userOverrides.push('speakerAttribution');
    }
    
    // Check word count conflict
    if (userSettings.minimumWordCount !== undefined && 
        userSettings.minimumWordCount !== platformDefaults.minimumWordCount) {
      conflicts.push({
        setting: 'minimumWordCount',
        platformValue: platformDefaults.minimumWordCount,
        userValue: userSettings.minimumWordCount,
        resolution: 'user_wins',
        reason: 'User specified custom word count requirement'
      });
      userOverrides.push('minimumWordCount');
    }
    
    // Check language conflict
    if (userSettings.language !== undefined && 
        userSettings.language !== platformDefaults.defaultLanguage) {
      conflicts.push({
        setting: 'language',
        platformValue: platformDefaults.defaultLanguage,
        userValue: userSettings.language,
        resolution: 'user_wins',
        reason: 'User specified preferred content language'
      });
      userOverrides.push('language');
    }
    
    // Check content depth conflict
    if (userSettings.contentDepth !== undefined && 
        userSettings.contentDepth !== platformDefaults.defaultContentDepth) {
      conflicts.push({
        setting: 'contentDepth',
        platformValue: platformDefaults.defaultContentDepth,
        userValue: userSettings.contentDepth,
        resolution: 'user_wins',
        reason: 'User specified preferred content depth approach'
      });
      userOverrides.push('contentDepth');
    }
    
    // Check for custom instructions - detect conflicts vs merge opportunities
    if (userSettings.customInstructions) {
      const hasInstructionConflicts = this.hasConflictingInstructions(
        platformDefaults.qualityStandards || [],
        userSettings.customInstructions
      );
      
      if (hasInstructionConflicts) {
        conflicts.push({
          setting: 'customInstructions',
          platformValue: 'System quality standards',
          userValue: userSettings.customInstructions,
          resolution: 'user_wins',
          reason: 'User instructions conflict with system standards - applying override'
        });
      } else {
        // No conflict - this is a merge opportunity
        conflicts.push({
          setting: 'customInstructions',
          platformValue: 'System quality standards',
          userValue: userSettings.customInstructions,
          resolution: 'merge',
          reason: 'No conflicts detected - merging user instructions with system standards'
        });
      }
      userOverrides.push('customInstructions');
    }
    
    // Check for custom prompt - detect conflicts vs merge opportunities
    if (userSettings.customPrompt) {
      const hasPromptConflicts = this.hasConflictingInstructions(
        platformDefaults.brandingGuidelines || [],
        userSettings.customPrompt
      );
      
      if (hasPromptConflicts) {
        conflicts.push({
          setting: 'customPrompt',
          platformValue: 'System branding guidelines',
          userValue: userSettings.customPrompt,
          resolution: 'user_wins',
          reason: 'User prompt conflicts with system guidelines - applying override'
        });
      } else {
        // No conflict - this is a merge opportunity
        conflicts.push({
          setting: 'customPrompt',
          platformValue: 'System branding guidelines',
          userValue: userSettings.customPrompt,
          resolution: 'merge',
          reason: 'No conflicts detected - merging user prompt with system guidelines'
        });
      }
      userOverrides.push('customPrompt');
    }
    
    // Check metrics preference
    if (userSettings.includeMetrics !== undefined && 
        userSettings.includeMetrics !== platformDefaults.extractAllMetrics) {
      conflicts.push({
        setting: 'includeMetrics',
        platformValue: platformDefaults.extractAllMetrics,
        userValue: userSettings.includeMetrics,
        resolution: 'user_wins',
        reason: 'User specified metrics extraction preference'
      });
      userOverrides.push('includeMetrics');
    }
    
    // Identify platform fallbacks (settings where user hasn't specified preference)
    const userSpecifiedSettings = new Set(userOverrides);
    const allSettings = [
      'speakerAttribution', 'minimumWordCount', 'language', 
      'contentDepth', 'includeMetrics', 'customInstructions', 'customPrompt'
    ];
    
    platformFallbacks.push(
      ...allSettings.filter(setting => !userSpecifiedSettings.has(setting))
    );
    
    return {
      conflicts,
      userOverrides,
      platformFallbacks
    };
  }
  
  /**
   * Apply user overrides with validation
   */
  applyUserOverrides(
    baseSettings: PlatformDefaults,
    userSettings: UserStrategySettings
  ): { mergedSettings: PlatformDefaults; warnings: string[] } {
    const warnings: string[] = [];
    let mergedSettings = this.mergeUserSettings(baseSettings, userSettings);
    
    // Validate word count override
    if (userSettings.minimumWordCount !== undefined) {
      if (userSettings.minimumWordCount < 500) {
        warnings.push('Minimum word count below 500 may impact content quality');
      }
      if (userSettings.minimumWordCount > 5000) {
        warnings.push('Word count above 5000 may impact readability');
      }
    }
    
    // Validate custom instructions
    if (userSettings.customInstructions && userSettings.customInstructions.length > 1000) {
      warnings.push('Custom instructions are very long and may impact prompt efficiency');
    }
    
    // Validate language setting
    const supportedLanguages = [
      'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
      'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Polish'
    ];
    
    if (userSettings.language && !supportedLanguages.includes(userSettings.language)) {
      warnings.push(`Language "${userSettings.language}" may have limited support`);
    }
    
    return { mergedSettings, warnings };
  }
  
  /**
   * Get user override summary for debugging/logging
   */
  getUserOverrideSummary(userSettings: UserStrategySettings): {
    activeOverrides: string[];
    overrideCount: number;
    hasCustomInstructions: boolean;
    hasCustomPrompt: boolean;
  } {
    const activeOverrides: string[] = [];
    
    if (userSettings.speakerAttribution !== undefined) activeOverrides.push('speakerAttribution');
    if (userSettings.minimumWordCount !== undefined) activeOverrides.push('minimumWordCount');
    if (userSettings.language !== undefined) activeOverrides.push('language');
    if (userSettings.contentDepth !== undefined) activeOverrides.push('contentDepth');
    if (userSettings.includeMetrics !== undefined) activeOverrides.push('includeMetrics');
    if (userSettings.customInstructions) activeOverrides.push('customInstructions');
    if (userSettings.customPrompt) activeOverrides.push('customPrompt');
    
    return {
      activeOverrides,
      overrideCount: activeOverrides.length,
      hasCustomInstructions: !!userSettings.customInstructions,
      hasCustomPrompt: !!userSettings.customPrompt
    };
  }
  
  /**
   * Check if user instructions conflict with existing system instructions
   */
  private hasConflictingInstructions(
    systemInstructions: string[], 
    userInstructions: string
  ): boolean {
    const userLower = userInstructions.toLowerCase();
    const conflictKeywords = [
      'don\'t', 'do not', 'never', 'avoid', 'exclude', 'remove', 'ignore',
      'instead of', 'rather than', 'not', 'without', 'except'
    ];
    
    // Check if user instructions contain negation keywords
    const hasNegation = conflictKeywords.some(keyword => userLower.includes(keyword));
    
    if (!hasNegation) return false;
    
    // Check if negation targets existing system instructions
    return systemInstructions.some(sysInstruction => {
      const sysLower = sysInstruction.toLowerCase();
      // Look for overlapping concepts that user might be negating
      const concepts = this.extractConcepts(sysLower);
      return concepts.some(concept => userLower.includes(concept));
    });
  }
  
  /**
   * Check if a specific instruction conflicts with user requirements
   */
  private isConflicting(systemInstruction: string, userInstructions: string): boolean {
    const userLower = userInstructions.toLowerCase();
    const sysLower = systemInstruction.toLowerCase();
    
    // Extract key concepts from system instruction
    const sysConcepts = this.extractConcepts(sysLower);
    
    // Check if user explicitly negates these concepts
    return sysConcepts.some(concept => {
      return userLower.includes(`don't ${concept}`) ||
             userLower.includes(`do not ${concept}`) ||
             userLower.includes(`never ${concept}`) ||
             userLower.includes(`avoid ${concept}`) ||
             userLower.includes(`without ${concept}`);
    });
  }
  
  /**
   * Extract key concepts from instruction text for conflict detection
   */
  private extractConcepts(instruction: string): string[] {
    const concepts: string[] = [];
    
    // Common instruction concepts
    const conceptPatterns = [
      /include\s+(\w+)/g,
      /use\s+(\w+)/g,
      /write\s+in\s+(\w+)/g,
      /focus\s+on\s+(\w+)/g,
      /emphasize\s+(\w+)/g,
      /mention\s+(\w+)/g,
      /add\s+(\w+)/g
    ];
    
    conceptPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(instruction)) !== null) {
        concepts.push(match[1].toLowerCase());
      }
    });
    
    return concepts;
  }
}
