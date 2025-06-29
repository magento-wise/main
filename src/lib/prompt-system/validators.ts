
/**
 * Prompt System Validators
 * Input validation and error handling for the hierarchical prompt system
 */

import type { UserStrategySettings, ValidationResult, PlatformDefaults } from './types';

export class PromptValidator {
  /**
   * Validate user strategy settings
   */
  validateSettings(userSettings: UserStrategySettings): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Validate content goal
    if (userSettings.contentGoal) {
      const validGoals = ['brandBuilding', 'leadGeneration', 'seoFocus', 'communityBuilding', 'education'];
      if (!validGoals.includes(userSettings.contentGoal)) {
        errors.push(`Invalid contentGoal: ${userSettings.contentGoal}. Must be one of: ${validGoals.join(', ')}`);
      }
    }
    
    // Validate communication style
    if (userSettings.communicationStyle) {
      const validStyles = ['professional', 'conversational', 'authoritative', 'friendly'];
      if (!validStyles.includes(userSettings.communicationStyle)) {
        errors.push(`Invalid communicationStyle: ${userSettings.communicationStyle}. Must be one of: ${validStyles.join(', ')}`);
      }
    }
    
    // Validate content depth
    if (userSettings.contentDepth) {
      const validDepths = ['overview', 'stepByStep', 'deepAnalysis', 'comprehensive'];
      if (!validDepths.includes(userSettings.contentDepth)) {
        errors.push(`Invalid contentDepth: ${userSettings.contentDepth}. Must be one of: ${validDepths.join(', ')}`);
      }
    }
    
    // Validate content length
    if (userSettings.contentLength) {
      const validLengths = ['short', 'medium', 'long'];
      if (!validLengths.includes(userSettings.contentLength)) {
        errors.push(`Invalid contentLength: ${userSettings.contentLength}. Must be one of: ${validLengths.join(', ')}`);
      }
    }
    
    // Validate campaign strategy
    if (userSettings.campaignStrategy) {
      const validStrategies = ['standalone', 'series', 'pillar'];
      if (!validStrategies.includes(userSettings.campaignStrategy)) {
        errors.push(`Invalid campaignStrategy: ${userSettings.campaignStrategy}. Must be one of: ${validStrategies.join(', ')}`);
      }
    }
    
    // Validate word count
    if (userSettings.minimumWordCount !== undefined) {
      if (typeof userSettings.minimumWordCount !== 'number' || userSettings.minimumWordCount < 0) {
        errors.push('minimumWordCount must be a positive number');
      } else if (userSettings.minimumWordCount < 300) {
        warnings.push('minimumWordCount below 300 may result in very short articles');
      } else if (userSettings.minimumWordCount > 10000) {
        warnings.push('minimumWordCount above 10,000 may result in very long articles');
      }
    }
    
    // Validate speaker attribution
    if (userSettings.speakerAttribution !== undefined) {
      if (typeof userSettings.speakerAttribution !== 'boolean') {
        errors.push('speakerAttribution must be a boolean value');
      }
    }
    
    // Validate include metrics
    if (userSettings.includeMetrics !== undefined) {
      if (typeof userSettings.includeMetrics !== 'boolean') {
        errors.push('includeMetrics must be a boolean value');
      }
    }
    
    // Validate LLMO setting
    if (userSettings.enableLLMO !== undefined) {
      if (typeof userSettings.enableLLMO !== 'boolean') {
        errors.push('enableLLMO must be a boolean value');
      }
    }
    
    // Validate custom instructions length
    if (userSettings.customInstructions) {
      if (typeof userSettings.customInstructions !== 'string') {
        errors.push('customInstructions must be a string');
      } else if (userSettings.customInstructions.length > 2000) {
        warnings.push('customInstructions are very long and may impact performance');
      } else if (userSettings.customInstructions.length < 10) {
        warnings.push('customInstructions are very short and may not be effective');
      }
    }
    
    // Validate custom prompt length
    if (userSettings.customPrompt) {
      if (typeof userSettings.customPrompt !== 'string') {
        errors.push('customPrompt must be a string');
      } else if (userSettings.customPrompt.length > 3000) {
        warnings.push('customPrompt is very long and may impact performance');
      }
    }
    
    // Validate message style array
    if (userSettings.messageStyle) {
      if (!Array.isArray(userSettings.messageStyle)) {
        errors.push('messageStyle must be an array');
      } else {
        const validStyles = ['emotional', 'rational', 'inspirational', 'authoritative', 'persuasive', 'analytical'];
        const invalidStyles = userSettings.messageStyle.filter(style => !validStyles.includes(style));
        if (invalidStyles.length > 0) {
          errors.push(`Invalid messageStyle values: ${invalidStyles.join(', ')}. Valid options: ${validStyles.join(', ')}`);
        }
      }
    }
    
    // Validate language
    if (userSettings.language) {
      const supportedLanguages = [
        'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
        'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Polish'
      ];
      if (!supportedLanguages.includes(userSettings.language)) {
        warnings.push(`Language "${userSettings.language}" may have limited support. Supported languages: ${supportedLanguages.join(', ')}`);
      }
    }
    
    // Validate audience profile
    if (userSettings.audienceProfile) {
      const profile = userSettings.audienceProfile;
      
      if (profile.ageGroup) {
        const validAgeGroups = ['18-24', '25-34', '35-44', '45-54', '55-64', '65+'];
        if (!validAgeGroups.includes(profile.ageGroup)) {
          warnings.push(`Unusual ageGroup: ${profile.ageGroup}`);
        }
      }
      
      if (profile.professionalLevel) {
        const validLevels = ['entry', 'mid', 'senior', 'executive', 'entrepreneur'];
        if (!validLevels.includes(profile.professionalLevel)) {
          warnings.push(`Unusual professionalLevel: ${profile.professionalLevel}`);
        }
      }
      
      if (profile.companySize) {
        const validSizes = ['startup', 'small', 'medium', 'large', 'enterprise'];
        if (!validSizes.includes(profile.companySize)) {
          warnings.push(`Unusual companySize: ${profile.companySize}`);
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
  
  /**
   * Validate platform defaults configuration
   */
  validatePlatformDefaults(defaults: PlatformDefaults): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Required fields validation
    const requiredFields = [
      'speakerAttribution', 'speakerRule', 'minimumWordCount', 
      'defaultLanguage', 'coreForbiddenActions', 'qualityStandards'
    ];
    
    requiredFields.forEach(field => {
      if (!(field in defaults) || defaults[field] === undefined || defaults[field] === null) {
        errors.push(`Required field missing: ${field}`);
      }
    });
    
    // Type validation
    if (typeof defaults.speakerAttribution !== 'boolean') {
      errors.push('speakerAttribution must be boolean');
    }
    
    if (typeof defaults.speakerRule !== 'string' || defaults.speakerRule.length === 0) {
      errors.push('speakerRule must be a non-empty string');
    }
    
    if (typeof defaults.minimumWordCount !== 'number' || defaults.minimumWordCount < 0) {
      errors.push('minimumWordCount must be a positive number');
    }
    
    if (typeof defaults.defaultLanguage !== 'string' || defaults.defaultLanguage.length === 0) {
      errors.push('defaultLanguage must be a non-empty string');
    }
    
    if (!Array.isArray(defaults.coreForbiddenActions) || defaults.coreForbiddenActions.length === 0) {
      errors.push('coreForbiddenActions must be a non-empty array');
    }
    
    if (!Array.isArray(defaults.qualityStandards) || defaults.qualityStandards.length === 0) {
      errors.push('qualityStandards must be a non-empty array');
    }
    
    // Business logic validation
    if (defaults.minimumWordCount < 300) {
      warnings.push('minimumWordCount below 300 may result in low-quality content');
    }
    
    if (defaults.minimumWordCount > 5000) {
      warnings.push('minimumWordCount above 5000 may impact readability');
    }
    
    if (defaults.seoRequirements) {
      if (defaults.seoRequirements.keywordDensity < 0.5 || defaults.seoRequirements.keywordDensity > 5.0) {
        warnings.push('keywordDensity outside recommended range (0.5-5.0)');
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
  
  /**
   * Validate transcript input
   */
  validateTranscript(transcript: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (!transcript || typeof transcript !== 'string') {
      errors.push('Transcript must be a non-empty string');
      return { isValid: false, errors, warnings };
    }
    
    if (transcript.length < 100) {
      warnings.push('Transcript is very short, may result in limited content');
    }
    
    if (transcript.length > 50000) {
      warnings.push('Transcript is very long, may impact processing time');
    }
    
    // Check for basic content quality indicators
    const wordCount = transcript.split(/\s+/).length;
    if (wordCount < 50) {
      warnings.push('Transcript has very few words, content quality may be limited');
    }
    
    // Check for common transcript issues
    if (transcript.includes('[inaudible]') || transcript.includes('[unclear]')) {
      warnings.push('Transcript contains unclear sections, may impact content quality');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
  
  /**
   * Validate complete prompt input
   */
  validatePromptInput(
    userSettings: UserStrategySettings,
    transcript: string,
    platformDefaults: PlatformDefaults
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Validate each component
    const userValidation = this.validateSettings(userSettings);
    const transcriptValidation = this.validateTranscript(transcript);
    const platformValidation = this.validatePlatformDefaults(platformDefaults);
    
    // Combine results
    errors.push(...userValidation.errors);
    errors.push(...transcriptValidation.errors);
    errors.push(...platformValidation.errors);
    
    warnings.push(...userValidation.warnings);
    warnings.push(...transcriptValidation.warnings);
    warnings.push(...platformValidation.warnings);
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
  
  /**
   * Sanitize user input for security
   */
  sanitizeUserInput(input: string): string {
    if (!input || typeof input !== 'string') return '';
    
    // Remove potentially harmful patterns
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
      .replace(/javascript:/gi, '') // Remove javascript: URLs
      .replace(/on\w+\s*=/gi, '') // Remove event handlers
      .replace(/eval\s*\(/gi, '') // Remove eval calls
      .trim();
  }
  
  /**
   * Validate and sanitize complete user settings
   */
  validateAndSanitizeUserSettings(userSettings: UserStrategySettings): {
    sanitized: UserStrategySettings;
    validation: ValidationResult;
  } {
    const sanitized = { ...userSettings };
    
    // Sanitize string fields
    if (sanitized.customInstructions) {
      sanitized.customInstructions = this.sanitizeUserInput(sanitized.customInstructions);
    }
    
    if (sanitized.customPrompt) {
      sanitized.customPrompt = this.sanitizeUserInput(sanitized.customPrompt);
    }
    
    if (sanitized.language) {
      sanitized.language = this.sanitizeUserInput(sanitized.language);
    }
    
    // Validate the sanitized settings
    const validation = this.validateSettings(sanitized);
    
    return { sanitized, validation };
  }
}
