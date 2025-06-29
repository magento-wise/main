
/**
 * Hierarchical Prompt Builder
 * Builds the final prompt with clear hierarchy: User > Platform > General
 */

import type { PromptBuildingContext, QualityScoreFactors } from './types';

export class HierarchicalPromptBuilder {
  /**
   * Build hierarchical prompt with clear priority structure
   */
  buildHierarchicalPrompt(context: PromptBuildingContext): {
    prompt: string;
    qualityScore: number;
  } {
    const prompt = this.assembleHierarchicalPrompt(context);
    const qualityScore = this.calculateQualityScore(context);
    
    return { prompt, qualityScore };
  }
  
  /**
   * Assemble the complete hierarchical prompt
   */
  private assembleHierarchicalPrompt(context: PromptBuildingContext): string {
    const sections = [
      this.buildCriticalInstructionHeader(),
      this.buildUserPreferencesSection(context),
      this.buildPlatformDefaultsSection(context),
      this.buildGeneralGuidelinesSection(),
      this.buildContentDataSection(context),
      this.buildQualityControlSection(context)
    ];
    
    return sections.join('\n\n');
  }
  
  /**
   * Build critical instruction header
   */
  private buildCriticalInstructionHeader(): string {
    return `## ⚠️ CRITICAL INSTRUCTION HIERARCHY ⚠️

**PRIORITY SYSTEM:**
🔴 **USER PREFERENCES** (HIGHEST PRIORITY) - Must be followed even if conflicting with platform rules
🟡 **PLATFORM DEFAULTS** (MEDIUM PRIORITY) - Apply only where user hasn't specified preferences  
🟢 **GENERAL GUIDELINES** (LOWEST PRIORITY) - Fallback for anything not specified above

**CONFLICT RESOLUTION RULE:** User preferences ALWAYS override platform defaults and general guidelines.`;
  }
  
  /**
   * Build user preferences section
   */
  private buildUserPreferencesSection(context: PromptBuildingContext): string {
    const { userOverrides, conflictAnalysis } = context;
    let section = `## 🔴 USER PREFERENCES (HIGHEST PRIORITY)`;
    
    if (conflictAnalysis.userOverrides.length === 0) {
      section += `\nNo user overrides specified. Proceed with platform defaults.`;
      return section;
    }
    
    // Speaker Attribution Override
    if (userOverrides.speakerAttribution !== undefined) {
      section += `\n\n**SPEAKER ATTRIBUTION OVERRIDE:**\n`;
      if (userOverrides.speakerAttribution) {
        section += `- INCLUDE speaker attribution and credit the original expert\n`;
        section += `- Reference the speaker's expertise and knowledge appropriately\n`;
        section += `- User has explicitly requested speaker recognition`;
      } else {
        section += `- DO NOT mention the speaker or reference watching a video\n`;
        section += `- Write as if user discovered insights through personal research\n`;
        section += `- User has explicitly requested no speaker attribution`;
      }
    }
    
    // Word Count Override
    if (userOverrides.minimumWordCount !== undefined) {
      section += `\n\n**WORD COUNT OVERRIDE:**\n`;
      section += `- Target word count: ${userOverrides.minimumWordCount} words\n`;
      section += `- User has specified custom length requirement\n`;
      section += `- Adjust content depth to meet this specific target`;
    }
    
    // Language Override
    if (userOverrides.language !== undefined) {
      section += `\n\n**LANGUAGE OVERRIDE:**\n`;
      section += `- Write ENTIRELY in: ${userOverrides.language}\n`;
      section += `- User has specified language preference\n`;
      section += `- All content must be in ${userOverrides.language} - no exceptions`;
    }
    
    // Content Depth Override
    if (userOverrides.contentDepth !== undefined) {
      section += `\n\n**CONTENT DEPTH OVERRIDE:**\n`;
      section += `- Content approach: ${userOverrides.contentDepth}\n`;
      section += `- User has specified preferred content depth\n`;
      section += `- Structure content according to this specific approach`;
    }
    
    // Custom Instructions Override
    if (userOverrides.customInstructions) {
      section += `\n\n**CUSTOM INSTRUCTIONS OVERRIDE (ABSOLUTE PRIORITY):**\n`;
      section += `${userOverrides.customInstructions}\n`;
      section += `- These custom instructions take precedence over all other rules\n`;
      section += `- Follow these instructions exactly as specified by the user`;
    }
    
    // Custom Prompt Override
    if (userOverrides.customPrompt) {
      section += `\n\n**CUSTOM PROMPT OVERRIDE (ABSOLUTE PRIORITY):**\n`;
      section += `${userOverrides.customPrompt}\n`;
      section += `- This custom prompt takes precedence over all other instructions\n`;
      section += `- Integrate these requirements into the content generation process`;
    }
    
    // Content Strategy Overrides
    if (userOverrides.contentGoal) {
      section += `\n\n**CONTENT GOAL OVERRIDE:**\n`;
      section += `- Primary objective: ${userOverrides.contentGoal}\n`;
      section += `- Align all content decisions with this specific goal\n`;
      section += `- User has specified their strategic content objective`;
    }
    
    if (userOverrides.communicationStyle) {
      section += `\n\n**COMMUNICATION STYLE OVERRIDE:**\n`;
      section += `- Required tone: ${userOverrides.communicationStyle}\n`;
      section += `- Apply this communication style throughout the content\n`;
      section += `- User has specified their preferred voice and tone`;
    }
    
    return section;
  }
  
  /**
   * Build platform defaults section
   */
  private buildPlatformDefaultsSection(context: PromptBuildingContext): string {
    const { platformDefaults, conflictAnalysis } = context;
    let section = `## 🟡 PLATFORM DEFAULTS (MEDIUM PRIORITY)`;
    section += `\nApply these rules ONLY where user hasn't specified overrides:`;
    
    // Core Business Rules
    section += `\n\n**CORE BUSINESS RULES:**`;
    platformDefaults.coreForbiddenActions.forEach(action => {
      if (!this.isOverriddenByUser(action, conflictAnalysis)) {
        section += `\n- ${action}`;
      }
    });
    
    // Quality Standards
    section += `\n\n**QUALITY STANDARDS:**`;
    platformDefaults.qualityStandards.forEach(standard => {
      section += `\n- ${standard}`;
    });
    
    // Content Structure Requirements
    section += `\n\n**CONTENT STRUCTURE REQUIREMENTS:**`;
    if (platformDefaults.requireIntroduction) {
      section += `\n- Include compelling introduction that hooks the reader`;
    }
    if (platformDefaults.includeActionableSteps) {
      section += `\n- Provide specific, actionable implementation steps`;
    }
    if (platformDefaults.extractAllMetrics) {
      section += `\n- Extract and include all relevant metrics and data points`;
    }
    if (platformDefaults.requireConclusion) {
      section += `\n- Include strong conclusion with clear takeaways`;
    }
    
    // SEO Requirements
    section += `\n\n**SEO OPTIMIZATION REQUIREMENTS:**`;
    section += `\n- Target keyword density: ${platformDefaults.seoRequirements.keywordDensity}%`;
    if (platformDefaults.seoRequirements.metaDescriptionRequired) {
      section += `\n- Include compelling meta description (150-160 characters)`;
    }
    if (platformDefaults.seoRequirements.headingStructureRequired) {
      section += `\n- Use proper heading hierarchy (H1, H2, H3)`;
    }
    
    // Branding Guidelines
    section += `\n\n**BRANDING GUIDELINES:**`;
    platformDefaults.brandingGuidelines.forEach(guideline => {
      section += `\n- ${guideline}`;
    });
    
    return section;
  }
  
  /**
   * Build general guidelines section
   */
  private buildGeneralGuidelinesSection(): string {
    return `## 🟢 GENERAL GUIDELINES (LOWEST PRIORITY)
Apply these only as fallback where neither user preferences nor platform defaults specify:

**CONTENT QUALITY:**
- Ensure content is original, valuable, and well-researched
- Maintain professional writing standards and proper grammar
- Create scannable content with clear structure and flow
- Include relevant examples and case studies where appropriate

**AUDIENCE ENGAGEMENT:**
- Write in a way that connects with the target audience
- Use appropriate tone and language level for the audience
- Include calls-to-action that align with content goals
- Create content that encourages sharing and engagement

**TECHNICAL STANDARDS:**
- Ensure content is optimized for web reading
- Use appropriate formatting for online consumption
- Include internal and external linking opportunities
- Optimize for mobile reading experience`;
  }
  
  /**
   * Build content data section
   */
  private buildContentDataSection(context: PromptBuildingContext): string {
    const { transcript, previewData } = context;
    
    let section = `## 📄 CONTENT TO PROCESS

**SOURCE TRANSCRIPT:**
${transcript.substring(0, 4000)}${transcript.length > 4000 ? '...[truncated]' : ''}

**TRANSCRIPT LENGTH:** ${transcript.length} characters`;
    
    if (previewData) {
      section += `\n\n**ARTICLE PREVIEW DATA:**`;
      if (previewData.title) {
        section += `\n- Suggested Title: ${previewData.title}`;
      }
      if (previewData.summary) {
        section += `\n- Summary: ${previewData.summary}`;
      }
      if (previewData.keyPoints && previewData.keyPoints.length > 0) {
        section += `\n- Key Points: ${previewData.keyPoints.join(', ')}`;
      }
      if (previewData.strategicFit) {
        section += `\n- Strategic Fit: ${previewData.strategicFit}`;
      }
    }
    
    return section;
  }
  
  /**
   * Build quality control section
   */
  private buildQualityControlSection(context: PromptBuildingContext): string {
    const { conflictAnalysis } = context;
    
    let section = `## ✅ QUALITY CONTROL CHECKLIST

**HIERARCHY COMPLIANCE:**
- ✓ User preferences implemented (${conflictAnalysis.userOverrides.length} overrides)
- ✓ Platform defaults applied where no user override
- ✓ General guidelines as fallback only
- ✓ Conflicts resolved in favor of user preferences

**CONTENT REQUIREMENTS:**
- ✓ All transcript insights extracted and utilized
- ✓ Content aligns with specified strategic goals
- ✓ Target word count and structure requirements met
- ✓ SEO optimization applied according to hierarchy
- ✓ Brand voice and messaging consistency maintained

**FINAL OUTPUT FORMAT:**
Provide the complete article content that follows the instruction hierarchy exactly as specified above.`;
    
    if (conflictAnalysis.conflicts.length > 0) {
      section += `\n\n**CONFLICTS RESOLVED:**`;
      conflictAnalysis.conflicts.forEach(conflict => {
        section += `\n- ${conflict.setting}: User preference (${conflict.userValue}) overrides platform default (${conflict.platformValue})`;
      });
    }
    
    return section;
  }
  
  /**
   * Calculate quality score based on multiple factors
   */
  private calculateQualityScore(context: PromptBuildingContext): number {
    const factors: QualityScoreFactors = {
      settingsCompleteness: this.calculateSettingsCompleteness(context),
      conflictResolution: this.calculateConflictResolution(context),
      strategicAlignment: this.calculateStrategicAlignment(context),
      contentStructure: this.calculateContentStructure(context),
      seoOptimization: this.calculateSeoOptimization(context)
    };
    
    // Weighted average
    const weights = {
      settingsCompleteness: 0.2,
      conflictResolution: 0.2,
      strategicAlignment: 0.25,
      contentStructure: 0.2,
      seoOptimization: 0.15
    };
    
    return Math.round(
      factors.settingsCompleteness * weights.settingsCompleteness +
      factors.conflictResolution * weights.conflictResolution +
      factors.strategicAlignment * weights.strategicAlignment +
      factors.contentStructure * weights.contentStructure +
      factors.seoOptimization * weights.seoOptimization
    );
  }
  
  /**
   * Helper methods for quality score calculation
   */
  private calculateSettingsCompleteness(context: PromptBuildingContext): number {
    const { userOverrides } = context;
    const totalPossibleSettings = 10;
    const providedSettings = Object.keys(userOverrides).filter(key => 
      userOverrides[key] !== undefined && userOverrides[key] !== null
    ).length;
    
    return Math.min((providedSettings / totalPossibleSettings) * 100, 100);
  }
  
  private calculateConflictResolution(context: PromptBuildingContext): number {
    const { conflictAnalysis } = context;
    if (conflictAnalysis.conflicts.length === 0) return 100;
    
    const resolvedConflicts = conflictAnalysis.conflicts.filter(
      c => c.resolution === 'user_wins'
    ).length;
    
    return (resolvedConflicts / conflictAnalysis.conflicts.length) * 100;
  }
  
  private calculateStrategicAlignment(context: PromptBuildingContext): number {
    const { userOverrides } = context;
    let score = 0;
    
    if (userOverrides.contentGoal) score += 25;
    if (userOverrides.communicationStyle) score += 20;
    if (userOverrides.messageStyle && userOverrides.messageStyle.length > 0) score += 20;
    if (userOverrides.audienceProfile) score += 20;
    if (userOverrides.campaignStrategy) score += 15;
    
    return Math.min(score, 100);
  }
  
  private calculateContentStructure(context: PromptBuildingContext): number {
    const { platformDefaults } = context;
    let score = 0;
    
    if (platformDefaults.requireIntroduction) score += 20;
    if (platformDefaults.includeActionableSteps) score += 25;
    if (platformDefaults.requireConclusion) score += 20;
    if (platformDefaults.defaultStructure.callToAction) score += 20;
    if (platformDefaults.extractAllMetrics) score += 15;
    
    return Math.min(score, 100);
  }
  
  private calculateSeoOptimization(context: PromptBuildingContext): number {
    const { platformDefaults } = context;
    let score = 0;
    
    if (platformDefaults.seoOptimization) score += 30;
    if (platformDefaults.seoRequirements.metaDescriptionRequired) score += 25;
    if (platformDefaults.seoRequirements.headingStructureRequired) score += 25;
    if (platformDefaults.seoRequirements.internalLinkingSuggestions) score += 20;
    
    return Math.min(score, 100);
  }
  
  /**
   * Check if a platform default is overridden by user
   */
  private isOverriddenByUser(rule: string, conflictAnalysis: any): boolean {
    return conflictAnalysis.userOverrides.some((override: string) => 
      rule.toLowerCase().includes(override.toLowerCase())
    );
  }
}
