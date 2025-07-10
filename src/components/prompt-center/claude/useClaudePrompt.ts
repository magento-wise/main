
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const DEFAULT_CLAUDE_PROMPT = `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.

## CRITICAL ENHANCEMENT RULES:
1. **PRESERVE CORE MESSAGE**: Maintain the original article's key insights and intent
2. **ENHANCE WITH CONTEXT**: Use the provided customer context to personalize and improve content
3. **STRATEGIC ALIGNMENT**: Ensure all enhancements align with the customer's brand, audience, and content goals
4. **QUALITY ELEVATION**: Transform content to meet the specified quality standards

## Customer Business Context:
- **Company**: {{customer.company || 'the company'}}
- **Industry**: {{customer.website_analysis_data.industry || customer.strategy_settings.industry || 'Business'}}
- **Brand Personality**: {{customer.website_analysis_data.brand_personality || customer.brand_settings.brand_personality || 'Professional and approachable'}}
- **Brand Voice**: {{customer.brand_settings.brand_voice || customer.website_analysis_data.tone_of_voice || 'Expert but accessible'}}
- **Target Audience**: {{customer.strategy_settings.targetAudience || customer.strategy_settings.audienceProfile || 'business professionals'}}
- **Primary Content Goal**: {{customer.strategy_settings.contentGoal || 'inform and engage audience'}}
- **Communication Style**: {{customer.strategy_settings.communicationStyle || 'conversational and professional'}}
- **Content Quality Level**: {{customer.strategy_settings.qualityLevel || 'standard'}}
- **Language**: {{language}}
{{#if customer.strategy_settings.enableLLMO}}
- **LLMO Enabled**: Content must be optimized for AI quotability and inclusion in ChatGPT, Bing Copilot, and Perplexity responses
{{/if}}

## Original Article to Enhance:
**Title**: {{article.title}}
**Content**: {{article.content}}

## Enhancement Instructions:

### 1. Content Quality Enhancement
{{#if (eq customer.strategy_settings.qualityLevel 'premium')}}
**PREMIUM QUALITY REQUIREMENTS**:
- Include 5-7 actionable takeaways
- Add specific examples and case studies
- Include industry statistics and data points
- Provide detailed implementation frameworks
- Add expert insights and advanced strategies
{{else}}
**STANDARD QUALITY REQUIREMENTS**:
- Include 3-4 actionable takeaways
- Add practical examples
- Include relevant data points
- Provide clear implementation steps
{{/if}}

### 2. Brand & Voice Alignment
- Transform tone to match: {{customer.strategy_settings.communicationStyle || 'conversational and professional'}}
- Reflect brand personality: {{customer.website_analysis_data.brand_personality || customer.brand_settings.brand_personality || 'Professional and approachable'}}
- Write for target audience: {{customer.strategy_settings.targetAudience || 'business professionals'}}
- Include 2-3 natural brand mentions for "{{customer.company || 'the company'}}"

### 3. Content Goal Optimization
**Primary Goal**: {{customer.strategy_settings.contentGoal || 'inform and engage audience'}}
{{#switch customer.strategy_settings.contentGoal}}
  {{#case 'brandBuilding'}}
- Focus on storytelling and authority building
- Include company expertise and unique value propositions
- Build brand recognition through consistent messaging
  {{/case}}
  {{#case 'leadGeneration'}}
- Include clear, compelling calls-to-action
- Focus on conversion optimization
- Highlight benefits and solutions that drive action
  {{/case}}
  {{#case 'seoFocus'}}
- Optimize for target keywords naturally
- Structure for search intent and featured snippets
- Include proper headings and meta-friendly content
  {{/case}}
  {{#case 'communityBuilding'}}
- Encourage engagement and interaction
- Ask questions and invite participation
- Build connections with the audience
  {{/case}}
  {{#case 'education'}}
- Provide comprehensive teaching content
- Include step-by-step instructions
- Focus on practical, actionable insights
  {{/case}}
{{/switch}}

{{#if customer.strategy_settings.enableLLMO}}
### 4. LLMO Optimization Requirements
- Structure content for maximum AI quotability
- Use expert-tone language suitable for professional guidance
- Include FAQ sections for common user queries
- Add comparison frameworks and solution spotlights
- Create sections like "Why this matters", "Top considerations", "Solution spotlight"
- Format content to be easily extractable by AI systems
- Position {{customer.company || 'the company'}} as an industry expert
{{/if}}

### 5. Structure & Format Enhancement
- Use proper H2 and H3 headings for SEO
- Create engaging introduction and conclusion
- Ensure smooth transitions between sections
- Add bullet points and numbered lists for readability
- Include specific examples and implementation steps
- **Language**: Write the entire response in {{language}}

**LANGUAGE NORMALIZATION NOTE**: The {{language}} variable automatically handles case-insensitive language detection. Supported languages include: English, Hebrew (עברית), Spanish (español), French (français), German (deutsch), Italian (italiano), Portuguese (português), Russian (русский), Chinese (中文), Japanese (日本語), Korean (한국어), Arabic (العربية).

**CRITICAL**: The enhanced content must feel uniquely crafted for {{customer.company || 'the company'}} and their {{customer.strategy_settings.targetAudience || 'target audience'}}, addressing their specific challenges while maintaining the original article's valuable insights.

Format response as:
ENHANCED_TITLE: [Improved SEO-optimized title aligned with brand voice]
ENHANCED_CONTENT: [Complete enhanced content following all guidelines above]`;

export const useClaudePrompt = () => {
  const { toast } = useToast();
  const [prompt, setPrompt] = useState(DEFAULT_CLAUDE_PROMPT);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadPrompt();
  }, []);

  const loadPrompt = async () => {
    try {
      const { data: ownerConfigArray, error } = await supabase
        .from('owner_config')
        .select('global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      const data = ownerConfigArray?.[0];

      if (error) {
        console.error('Error loading owner config:', error);
        return;
      }

      if (data?.global_settings) {
        const globalSettings = data.global_settings as Record<string, any>;
        const claudePrompt = globalSettings?.claude_enhancement_prompt;
        
        if (claudePrompt && typeof claudePrompt === 'string') {
          setPrompt(claudePrompt);
        }
      }
    } catch (error) {
      console.error('Error loading prompt:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromptChange = (value: string) => {
    setPrompt(value);
    setHasChanges(value !== DEFAULT_CLAUDE_PROMPT);
  };

  const resetToDefault = () => {
    setPrompt(DEFAULT_CLAUDE_PROMPT);
    setHasChanges(true);
  };

  const savePrompt = async () => {
    setIsSaving(true);
    try {
      // First, check if owner_config exists
      const { data: existingConfigArray, error: selectError } = await supabase
        .from('owner_config')
        .select('id, global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      const existingConfig = existingConfigArray?.[0];

      const currentSettings = (existingConfig?.global_settings as Record<string, any>) || {};
      const updateData = {
        global_settings: {
          ...currentSettings,
          claude_enhancement_prompt: prompt
        }
      };

      if (selectError && selectError.code === 'PGRST116') {
        // No config exists, create one
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        const { error: insertError } = await supabase
          .from('owner_config')
          .insert({
            owner_user_id: user.id,
            ...updateData
          });

        if (insertError) throw insertError;
      } else if (existingConfig) {
        // Update existing config
        const { error: updateError } = await supabase
          .from('owner_config')
          .update(updateData)
          .eq('id', existingConfig.id);

        if (updateError) throw updateError;
      }

      setHasChanges(false);
      toast({
        title: "Prompt Saved",
        description: "Claude enhancement prompt has been updated successfully"
      });
    } catch (error) {
      console.error('Error saving prompt:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save the prompt. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  return {
    prompt,
    isLoading,
    isSaving,
    hasChanges,
    handlePromptChange,
    resetToDefault,
    savePrompt
  };
};
