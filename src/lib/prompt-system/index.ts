
/**
 * AuthorityRank Hierarchical Prompt System
 * Main export interface for the prompt generation system
 */

import { HierarchicalPromptBuilder } from './hierarchical-builder';
import { PLATFORM_DEFAULTS } from './platform-defaults';
import { UserOverridesHandler } from './user-overrides';
import { ContentStrategyHandler } from './content-strategies';
import { PromptValidator } from './validators';
import type { 
  UserStrategySettings, 
  GeneratedPromptResult, 
  PlatformDefaults,
  TranscriptData,
  PreviewData 
} from './types';

/**
 * Main function to generate AuthorityRank prompts with hierarchical priority
 * @param userStrategySettings - User's strategy settings and overrides
 * @param transcript - Video transcript content
 * @param previewData - Article preview data
 * @returns Complete prompt with hierarchy applied
 */
export async function generateAuthorityRankPrompt(
  userStrategySettings: UserStrategySettings,
  transcript: string,
  previewData?: PreviewData
): Promise<GeneratedPromptResult> {
  try {
    // Initialize system components
    const validator = new PromptValidator();
    const overridesHandler = new UserOverridesHandler();
    const strategyHandler = new ContentStrategyHandler();
    const promptBuilder = new HierarchicalPromptBuilder();

    // Step 1: Validate user inputs
    const validationResult = validator.validateSettings(userStrategySettings);
    if (!validationResult.isValid) {
      throw new Error(`Invalid user settings: ${validationResult.errors.join(', ')}`);
    }

    // Step 2: Process user overrides against platform defaults
    const mergedSettings = overridesHandler.mergeUserSettings(
      PLATFORM_DEFAULTS,
      userStrategySettings
    );

    // Step 3: Detect and resolve conflicts
    const conflictAnalysis = overridesHandler.detectConflicts(
      PLATFORM_DEFAULTS,
      userStrategySettings
    );

    // Step 4: Apply content strategy enhancements
    const strategyEnhancedSettings = strategyHandler.enhanceWithStrategy(
      mergedSettings,
      userStrategySettings
    );

    // Step 5: Build hierarchical prompt
    const promptResult = promptBuilder.buildHierarchicalPrompt({
      userOverrides: userStrategySettings,
      platformDefaults: PLATFORM_DEFAULTS,
      mergedSettings: strategyEnhancedSettings,
      transcript,
      previewData,
      conflictAnalysis
    });

    return {
      success: true,
      prompt: promptResult.prompt,
      qualityScore: promptResult.qualityScore,
      promptVersion: '1.0.0',
      userOverrides: conflictAnalysis.userOverrides,
      conflictsResolved: conflictAnalysis.conflicts,
      settingsApplied: strategyEnhancedSettings,
      metadata: {
        generatedAt: new Date().toISOString(),
        transcriptLength: transcript.length,
        overrideCount: conflictAnalysis.userOverrides.length,
        conflictCount: conflictAnalysis.conflicts.length
      }
    };

  } catch (error) {
    console.error('Error generating AuthorityRank prompt:', error);
    return {
      success: false,
      error: error.message,
      prompt: '',
      qualityScore: 0,
      promptVersion: '1.0.0',
      userOverrides: [],
      conflictsResolved: [],
      settingsApplied: PLATFORM_DEFAULTS
    };
  }
}

/**
 * Utility function to merge user settings with platform defaults
 */
export function mergeUserSettings(
  platformDefaults: PlatformDefaults,
  userSettings: UserStrategySettings
): PlatformDefaults {
  const overridesHandler = new UserOverridesHandler();
  return overridesHandler.mergeUserSettings(platformDefaults, userSettings);
}

/**
 * Utility function to detect conflicts between user and platform settings
 */
export function detectConflicts(
  platformDefaults: PlatformDefaults,
  userSettings: UserStrategySettings
) {
  const overridesHandler = new UserOverridesHandler();
  return overridesHandler.detectConflicts(platformDefaults, userSettings);
}

/**
 * Utility function to validate user settings
 */
export function validateSettings(userSettings: UserStrategySettings) {
  const validator = new PromptValidator();
  return validator.validateSettings(userSettings);
}

// Export types for external use
export type {
  UserStrategySettings,
  GeneratedPromptResult,
  PlatformDefaults,
  TranscriptData,
  PreviewData
};

// Export individual components for advanced usage
export {
  HierarchicalPromptBuilder,
  UserOverridesHandler,
  ContentStrategyHandler,
  PromptValidator,
  PLATFORM_DEFAULTS
};
