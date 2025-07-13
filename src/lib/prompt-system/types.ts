
/**
 * Type definitions for the AuthorityRank Hierarchical Prompt System
 */

// Core user strategy settings interface
export interface UserStrategySettings {
  // Content Configuration
  contentGoal?: 'brandBuilding' | 'leadGeneration' | 'seoFocus' | 'communityBuilding' | 'education';
  messageStyle?: string[];
  communicationStyle?: 'professional' | 'conversational' | 'authoritative' | 'friendly';
  contentDepth?: 'overview' | 'stepByStep' | 'deepAnalysis' | 'comprehensive';
  contentLength?: 'short' | 'medium' | 'long';
  language?: string;
  campaignStrategy?: 'standalone' | 'series' | 'pillar';
  
  // User Override Capabilities
  speakerAttribution?: boolean;
  customInstructions?: string;
  minimumWordCount?: number;
  includeMetrics?: boolean;
  customContentStructure?: string;
  
  // Audience Profile
  audienceProfile?: {
    ageGroup?: string;
    genderFocus?: string;
    incomeLevel?: string;
    education?: string;
    professionalLevel?: string;
    companySize?: string;
    techSavviness?: string;
    lifestyle?: string;
  };
  
  // Visual Design Settings
  visualDesign?: {
    brand_color_1?: string;
    brand_color_2?: string;
    design_style?: string;
    visual_mood?: string;
    business_industry?: string;
    visual_elements?: string[];
  };
  
  // Advanced Features
  enableLLMO?: boolean;
  customPrompt?: string;
}

// Platform defaults configuration
export interface PlatformDefaults {
  // Speaker Attribution Rules
  speakerAttribution: boolean;
  speakerRule: string;
  
  // Content Quality Standards
  minimumWordCount: number;
  seoOptimization: boolean;
  includeActionableSteps: boolean;
  extractAllMetrics: boolean;
  
  // Language & Structure
  defaultLanguage: string;
  defaultContentDepth: string;
  requireIntroduction: boolean;
  requireConclusion: boolean;
  
  // Core Business Rules
  coreForbiddenActions: string[];
  qualityStandards: string[];
  brandingGuidelines: string[];
  
  // SEO Requirements
  seoRequirements: {
    keywordDensity: number;
    metaDescriptionRequired: boolean;
    headingStructureRequired: boolean;
    internalLinkingSuggestions: boolean;
  };
  
  // Content Structure
  defaultStructure: {
    introduction: boolean;
    mainContent: boolean;
    actionableSteps: boolean;
    conclusion: boolean;
    callToAction: boolean;
  };
}

// Transcript and preview data
export interface TranscriptData {
  content: string;
  duration?: number;
  quality?: number;
  language?: string;
}

export interface PreviewData {
  title?: string;
  summary?: string;
  keyPoints?: string[];
  strategicFit?: string;
  suggestedTitle?: string;
}

// Conflict analysis result
export interface ConflictAnalysis {
  conflicts: Array<{
    setting: string;
    platformValue: any;
    userValue: any;
    resolution: 'user_wins' | 'platform_fallback' | 'merge';
    reason: string;
  }>;
  userOverrides: string[];
  platformFallbacks: string[];
}

// Generated prompt result
export interface GeneratedPromptResult {
  success: boolean;
  prompt: string;
  qualityScore: number;
  promptVersion: string;
  userOverrides: string[];
  conflictsResolved: Array<{
    setting: string;
    platformValue: any;
    userValue: any;
    resolution: string;
    reason: string;
  }>;
  settingsApplied: PlatformDefaults;
  error?: string;
  metadata?: {
    generatedAt: string;
    transcriptLength: number;
    overrideCount: number;
    conflictCount: number;
  };
}

// Validation result
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

// Prompt building context
export interface PromptBuildingContext {
  userOverrides: UserStrategySettings;
  platformDefaults: PlatformDefaults;
  mergedSettings: PlatformDefaults;
  transcript: string;
  previewData?: PreviewData;
  conflictAnalysis: ConflictAnalysis;
}

// Quality scoring criteria
export interface QualityScoreFactors {
  settingsCompleteness: number;
  conflictResolution: number;
  strategicAlignment: number;
  contentStructure: number;
  seoOptimization: number;
}
