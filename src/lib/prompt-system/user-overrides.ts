
/**
 * User Overrides Handler
 * Manages user preferences that can override platform defaults
 */

import type { UserStrategySettings, PlatformDefaults, ConflictAnalysis } from './types';

export class UserOverridesHandler {
  /**
   * Merge user settings with platform defaults
   * User preferences always take priority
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
    
    // Handle custom instructions (highest priority)
    if (userSettings.customInstructions) {
      merged.qualityStandards = [
        userSettings.customInstructions,
        ...merged.qualityStandards
      ];
    }
    
    // Handle custom prompt (absolute override)
    if (userSettings.customPrompt) {
      merged.brandingGuidelines = [
        `CUSTOM USER INSTRUCTIONS (HIGHEST PRIORITY): ${userSettings.customPrompt}`,
        ...merged.brandingGuidelines
      ];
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
    
    // Check for custom instructions override
    if (userSettings.customInstructions) {
      userOverrides.push('customInstructions');
    }
    
    // Check for custom prompt override
    if (userSettings.customPrompt) {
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
}
