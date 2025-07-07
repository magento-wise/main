import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Sparkles, 
  Save, 
  RotateCcw, 
  Download, 
  Check,
  AlertCircle,
  Eye,
  Code
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const DEFAULT_STAGE5_PROMPT = `You are enhancing an AI-generated article to premium quality. 

Customer Context:
- Company: {{customer.company || 'the company'}}
- Strategy Settings: {{JSON.stringify(customer.strategy_settings || {})}}
- Language: {{language}}

Original Article:
Title: {{article.title}}
Content: {{article.content}}

Enhancement Task:
1. Improve flow, structure, and readability using advanced content writing techniques
2. Enrich with valuable insights and examples while staying true to the original content
3. Optimize language for engagement and SEO without keyword stuffing
4. Maintain original intent and key points while enhancing clarity
5. Add relevant information for comprehensiveness following SEO best practices
6. Structure with proper H2 and H3 headings for better readability
7. Include actionable implementation steps where applicable
8. Add specific metrics, tools, and examples mentioned in the content
9. Enhance transitions between sections for better flow
10. Optimize for the target audience specified in strategy settings

IMPORTANT: Write entirely in {{language}}.

Quality Standards:
- Maintain factual accuracy from original content
- Enhance readability and engagement
- Improve SEO optimization naturally
- Add value without changing core message
- Ensure professional tone consistent with brand personality

Format response as:
ENHANCED_TITLE: [Improved SEO-optimized title in {{language}}]
ENHANCED_CONTENT: [Complete enhanced content following the blog post structure guidelines in {{language}}]`;

const ClaudeStage5Prompt = () => {
  const [prompt, setPrompt] = useState(DEFAULT_STAGE5_PROMPT);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [originalPrompt, setOriginalPrompt] = useState('');
  const [showPreview, setShowPreview] = useState(false);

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
        const stage5Prompt = globalSettings?.claude_stage5_prompt;
        
        if (stage5Prompt && typeof stage5Prompt === 'string') {
          setPrompt(stage5Prompt);
          setOriginalPrompt(stage5Prompt);
        } else {
          setOriginalPrompt(DEFAULT_STAGE5_PROMPT);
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
    setHasChanges(value !== originalPrompt);
  };

  const resetToDefault = () => {
    setPrompt(DEFAULT_STAGE5_PROMPT);
    setHasChanges(true);
    toast({
      title: "Prompt Reset",
      description: "Claude Stage 5 prompt has been reset to default.",
    });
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
          claude_stage5_prompt: prompt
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

      setOriginalPrompt(prompt);
      setHasChanges(false);
      toast({
        title: "Prompt Saved",
        description: "Claude Stage 5 enhancement prompt has been updated successfully",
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

  const downloadPrompt = () => {
    const blob = new Blob([prompt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `claude-stage5-prompt-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Prompt Downloaded",
      description: "The Claude Stage 5 prompt has been downloaded as a text file.",
    });
  };

  const generateSamplePreview = () => {
    const sampleData = {
      customer: {
        company: 'Sample Company Ltd',
        strategy_settings: {
          language: 'Hebrew',
          contentGoal: 'brandBuilding',
          communicationStyle: 'professional',
          contentDepth: 'deep'
        }
      },
      article: {
        title: 'כיצד לבנות אסטרטגיית תוכן מנצחת',
        content: 'תוכן המאמר המקורי...'
      },
      language: 'Hebrew'
    };

    const previewPrompt = prompt
      .replace(/\{\{customer\.company \|\| 'the company'\}\}/g, sampleData.customer.company)
      .replace(/\{\{JSON\.stringify\(customer\.strategy_settings \|\| \{\}\)\}\}/g, JSON.stringify(sampleData.customer.strategy_settings, null, 2))
      .replace(/\{\{language\}\}/g, sampleData.language)
      .replace(/\{\{article\.title\}\}/g, sampleData.article.title)
      .replace(/\{\{article\.content\}\}/g, sampleData.article.content);

    return previewPrompt;
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-white">Loading Claude Stage 5 prompt...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-purple-400" />
          <div>
            <CardTitle className="text-white">Claude Stage 5 Enhancement Prompt</CardTitle>
            <CardDescription className="text-gray-300">
              Configure the prompt used in Stage 5 for Claude AI article enhancement and polishing
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <h4 className="text-purple-300 font-medium">Stage 5: Claude Enhancement Process</h4>
              <p className="text-purple-200 text-sm">
                This prompt is used in the mandatory Stage 5 where Claude AI enhances every article after initial generation.
                It's applied to ALL articles regardless of customer plan.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Badge variant="outline" className="text-purple-400 border-purple-400/50 bg-purple-400/10">
                  AI #2 - Claude
                </Badge>
                <Badge variant="outline" className="text-purple-400 border-purple-400/50 bg-purple-400/10">
                  Mandatory Step
                </Badge>
                <Badge variant="outline" className="text-purple-400 border-purple-400/50 bg-purple-400/10">
                  Post-Generation
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-white text-base font-medium">Claude Enhancement Prompt</Label>
            <div className="flex gap-2">
              <Button
                onClick={() => setShowPreview(!showPreview)}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Eye className="w-4 h-4 mr-2" />
                {showPreview ? 'Hide Preview' : 'Show Preview'}
              </Button>
              <Button
                onClick={downloadPrompt}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button
                onClick={resetToDefault}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
                disabled={!hasChanges}
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
            </div>
          </div>
          
          <div className="relative">
            <Textarea
              value={prompt}
              onChange={(e) => handlePromptChange(e.target.value)}
              className="min-h-[500px] bg-slate-900/50 border-white/20 text-white resize-none font-mono text-sm leading-relaxed"
              placeholder="Enter Claude Stage 5 enhancement prompt..."
            />
            <div className="absolute bottom-3 right-3 text-xs text-gray-400">
              {prompt.length} characters
            </div>
          </div>
        </div>

        {showPreview && (
          <div className="space-y-3">
            <Separator className="bg-white/10" />
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-blue-400" />
                <Label className="text-white text-base font-medium">Sample Preview (with variables replaced)</Label>
              </div>
              <div className="bg-slate-900/50 border border-white/20 rounded-lg p-4 max-h-[400px] overflow-y-auto">
                <pre className="text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {generateSamplePreview()}
                </pre>
              </div>
            </div>
          </div>
        )}

        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <h4 className="text-blue-300 font-medium">Available Template Variables</h4>
              <p className="text-blue-200 text-sm">
                These variables are automatically replaced when the prompt is sent to Claude:
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs text-blue-200 font-mono">
                <div>{'{{customer.company}}'} - Company name</div>
                <div>{'{{language}}'} - Content language</div>
                <div>{'{{article.title}}'} - Original article title</div>
                <div>{'{{article.content}}'} - Original article content</div>
                <div>{'{{customer.strategy_settings}}'} - User strategy JSON</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-white/10">
          <div className="flex items-center gap-2 text-sm">
            {hasChanges && (
              <div className="flex items-center gap-2 text-amber-400">
                <AlertCircle className="w-4 h-4" />
                <span>Unsaved changes</span>
              </div>
            )}
            {!hasChanges && originalPrompt && (
              <div className="flex items-center gap-2 text-green-400">
                <Check className="w-4 h-4" />
                <span>All changes saved</span>
              </div>
            )}
          </div>
          
          <Button
            onClick={savePrompt}
            disabled={isSaving || !hasChanges}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isSaving ? (
              <>
                <AlertCircle className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Stage 5 Prompt
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ClaudeStage5Prompt;