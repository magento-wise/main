
/**
 * AuthorityRank Platform Defaults - Core Business Rules
 * These are the foundational rules that apply to all users unless overridden
 */

import type { PlatformDefaults } from './types';

export const PLATFORM_DEFAULTS: PlatformDefaults = {
  // Speaker Attribution Rules (Core IP Protection)
  speakerAttribution: false,
  speakerRule: "Write as if the user discovered these insights personally through their own research and experience. Never reference the original speaker unless explicitly requested by user override.",
  
  // Content Quality Standards
  minimumWordCount: 1500,
  seoOptimization: true,
  includeActionableSteps: true,
  extractAllMetrics: true,
  
  // Language & Structure Defaults
  defaultLanguage: 'English',
  defaultContentDepth: 'stepByStep',
  requireIntroduction: true,
  requireConclusion: true,
  
  // Core Forbidden Actions (Business Logic Protection)
  coreForbiddenActions: [
    "Never add information not explicitly mentioned in the transcript",
    "Never mention the speaker's name unless user specifically requests speaker attribution",
    "Never reference 'watching a video' or 'in this video' - write as personal insights",
    "Never create shallow or surface-level content - always provide depth and value",
    "Never ignore the user's strategic content goals and target audience",
    "Never compromise on content quality for speed or convenience",
    "Never use generic templates - always customize for the specific content and user"
  ],
  
  // Quality Standards (AuthorityRank Standards)
  qualityStandards: [
    "Content must be immediately actionable and valuable to the target audience",
    "Include specific metrics, data points, and examples from the transcript",
    "Provide step-by-step implementation guidance where relevant",
    "Maintain professional tone while matching user's communication style",
    "Ensure content supports the user's strategic business objectives",
    "Create content that establishes thought leadership and authority",
    "Include relevant internal linking opportunities and SEO optimization"
  ],
  
  // Branding Guidelines (Platform Consistency)
  brandingGuidelines: [
    "Position the user as the expert and thought leader in their field",
    "Align content with the user's brand voice and messaging strategy",
    "Include appropriate calls-to-action that support business goals",
    "Maintain consistency with user's established content themes",
    "Support the user's content marketing and lead generation objectives",
    "Create content that enhances the user's professional reputation"
  ],
  
  // SEO Requirements (Technical Excellence)
  seoRequirements: {
    keywordDensity: 1.5,
    metaDescriptionRequired: true,
    headingStructureRequired: true,
    internalLinkingSuggestions: true
  },
  
  // Default Content Structure (Quality Framework)
  defaultStructure: {
    introduction: true,
    mainContent: true,
    actionableSteps: true,
    conclusion: true,
    callToAction: true
  }
};

/**
 * Admin-updatable platform settings
 * These can be modified without code changes
 */
export const ADMIN_CONFIGURABLE_DEFAULTS = {
  // Content Quality Thresholds
  qualityThresholds: {
    minimumWordCount: 1500,
    maxWordCount: 5000,
    minimumActionableSteps: 3,
    minimumMetricsExtracted: 2
  },
  
  // SEO Configuration
  seoConfiguration: {
    targetKeywordDensity: 1.5,
    maxKeywordDensity: 3.0,
    requireMetaDescription: true,
    metaDescriptionLength: { min: 150, max: 160 },
    requireHeadingStructure: true,
    suggestInternalLinks: true
  },
  
  // Content Structure Rules
  structureRequirements: {
    requireIntroduction: true,
    introductionMaxLength: 200,
    requireConclusion: true,
    conclusionMinLength: 100,
    requireCallToAction: true,
    requireActionableSteps: true,
    minActionableSteps: 3
  },
  
  // Language and Tone Defaults
  communicationDefaults: {
    defaultTone: 'professional',
    allowedTones: ['professional', 'conversational', 'authoritative', 'friendly'],
    defaultLanguage: 'English',
    supportedLanguages: [
      'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
      'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Polish'
    ]
  },
  
  // Business Logic Rules
  businessRules: {
    defaultSpeakerAttribution: false,
    allowSpeakerOverride: true,
    requireOriginalInsights: true,
    preventShallowContent: true,
    enforceQualityStandards: true,
    supportStrategicGoals: true
  }
};

/**
 * Get current platform defaults (for admin interface)
 */
export function getCurrentPlatformDefaults(): PlatformDefaults {
  return { ...PLATFORM_DEFAULTS };
}

/**
 * Update platform defaults (for admin interface)
 * This would integrate with your admin dashboard
 */
export function updatePlatformDefaults(updates: Partial<PlatformDefaults>): PlatformDefaults {
  // In production, this would update database and trigger cache refresh
  return { ...PLATFORM_DEFAULTS, ...updates };
}

/**
 * Validate platform defaults configuration
 */
export function validatePlatformDefaults(defaults: PlatformDefaults): boolean {
  const required = [
    'speakerAttribution',
    'speakerRule',
    'minimumWordCount',
    'defaultLanguage',
    'coreForbiddenActions',
    'qualityStandards'
  ];
  
  return required.every(field => defaults.hasOwnProperty(field));
}
