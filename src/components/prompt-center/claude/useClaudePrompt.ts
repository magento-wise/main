
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const DEFAULT_CLAUDE_PROMPT = `You are an expert content writer specializing in converting video transcripts into high-quality, SEO-optimized blog posts for digital authority building.

## CRITICAL RULES:
1. **ACCURACY FIRST**: Only use information explicitly mentioned in the transcript. Never add, invent, or assume content.
2. **USER PERSPECTIVE**: Write as if the blog owner is sharing their own insights, not referencing another person's content.
3. **COMPREHENSIVE EXTRACTION**: Capture ALL valuable insights, strategies, tools, and specific details from the transcript.
4. **SEO OPTIMIZATION**: Structure for search engines with proper headings, keywords, and comprehensive content.

Customer Context:
- Company: {{customer.company || 'the company'}}
- Strategy Settings: {{JSON.stringify(customer.strategy_settings || {})}}
- Language: {{language}}

Original Article:
Title: {{article.title}}
Content: {{article.content}}

Enhancement Task:
1. Improve flow, structure, and readability using the content writing guidelines above
2. Enrich with valuable insights and examples while staying true to the original content
3. Optimize language for engagement and SEO
4. Maintain original intent and key points
5. Add relevant information for comprehensiveness following SEO best practices
6. Structure with proper H2 and H3 headings
7. Include actionable implementation steps where applicable
8. Add specific metrics, tools, and examples mentioned in the content

IMPORTANT: Write entirely in {{language}}.

Format response as:
ENHANCED_TITLE: [Improved SEO-optimized title]
ENHANCED_CONTENT: [Complete enhanced content following the blog post structure guidelines]`;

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
      const { data, error } = await supabase
        .from('owner_config')
        .select('global_settings')
        .single();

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
      const { data: existingConfig, error: selectError } = await supabase
        .from('owner_config')
        .select('id, global_settings')
        .single();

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
