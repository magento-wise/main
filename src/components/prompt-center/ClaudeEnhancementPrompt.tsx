import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Zap, Save, RefreshCw, Copy } from 'lucide-react';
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

const ClaudeEnhancementPrompt = () => {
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

  const savePrompt = async () => {
    setIsSaving(true);
    try {
      // First, check if owner_config exists
      const { data: existingConfig, error: selectError } = await supabase
        .from('owner_config')
        .select('id, global_settings')
        .single();

      const currentSettings = existingConfig?.global_settings as Record<string, any> || {};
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

  const resetToDefault = () => {
    setPrompt(DEFAULT_CLAUDE_PROMPT);
    setHasChanges(true);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(prompt);
    toast({
      title: "Copied to clipboard",
      description: "The prompt has been copied to your clipboard"
    });
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-4 h-4 mr-2 animate-spin text-gray-400" />
            <span className="text-gray-400">Loading prompt...</span>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Zap className="w-5 h-5 text-purple-400" />
          Claude AI Enhancement Prompt
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure the system prompt used for Claude AI article enhancement. This applies to all users.
        </CardDescription>
        <div className="flex items-center gap-2">
          <Badge className="bg-purple-500/20 text-purple-400">
            Global Configuration
          </Badge>
          <Badge className="bg-blue-500/20 text-blue-400">
            Template Variables Supported
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-300">
            Available template variables: <code className="bg-slate-800 px-1 rounded">{"{{customer.company}}"}</code>, 
            <code className="bg-slate-800 px-1 rounded ml-1">{"{{language}}"}</code>, 
            <code className="bg-slate-800 px-1 rounded ml-1">{"{{article.title}}"}</code>, 
            <code className="bg-slate-800 px-1 rounded ml-1">{"{{article.content}}"}</code>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={copyToClipboard}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={resetToDefault}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to Default
            </Button>
          </div>
        </div>

        <Textarea
          value={prompt}
          onChange={(e) => handlePromptChange(e.target.value)}
          className="min-h-[500px] bg-white/5 border-white/20 text-white font-mono text-sm"
          placeholder="Enter the Claude enhancement prompt..."
        />

        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Characters: {prompt.length} | Lines: {prompt.split('\n').length}
          </div>
          <Button
            onClick={savePrompt}
            disabled={!hasChanges || isSaving}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Prompt
              </>
            )}
          </Button>
        </div>

        <div className="text-xs text-gray-400 bg-slate-800/50 p-3 rounded">
          <strong>How it works:</strong> This prompt is used when users click the "Enhance with Claude" button on articles. 
          The template variables are automatically replaced with actual values from the customer's strategy settings and article content.
        </div>
      </CardContent>
    </Card>
  );
};

export default ClaudeEnhancementPrompt;
