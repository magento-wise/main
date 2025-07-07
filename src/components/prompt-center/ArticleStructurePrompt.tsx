import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  FileText, 
  Save, 
  RotateCcw, 
  Check, 
  AlertCircle,
  Info
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const defaultPrompt = `Please format this article according to the following structure and formatting guidelines:

**ARTICLE STRUCTURE:**
1. Start with an engaging introduction that hooks the reader
2. Use clear, descriptive section headings (H2 tags)
3. Break content into digestible paragraphs (3-5 sentences max)
4. Include bullet points or numbered lists where appropriate
5. End with a strong conclusion and call-to-action

**FORMATTING GUIDELINES:**
- Use proper heading hierarchy (H1 for title, H2 for sections, H3 for subsections)
- Bold important keywords and key concepts
- Use italic text for emphasis or foreign terms
- Include relevant internal and external links
- Add source attribution at the end
- Maintain consistent tone and style throughout

**CONTENT REQUIREMENTS:**
- Minimum 800 words for comprehensive coverage
- Include actionable insights and takeaways
- Use examples and case studies when relevant
- Optimize for SEO with natural keyword integration
- Ensure content is scannable with proper formatting

Apply these guidelines to create a well-structured, professional article that provides value to readers and performs well in search engines.`;

const ArticleStructurePrompt = () => {
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const availableVariables = [
    '{{article_title}}', '{{article_content}}', '{{target_audience}}', 
    '{{content_goals}}', '{{brand_voice}}', '{{industry}}',
    '{{word_count}}', '{{seo_keywords}}', '{{publication_date}}'
  ];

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
        console.error('Error loading article structure prompt:', error);
        return;
      }

      if (data?.global_settings && typeof data.global_settings === 'object') {
        const settings = data.global_settings as Record<string, any>;
        if (settings.article_structure_prompt) {
          setPrompt(settings.article_structure_prompt);
        }
      }
    } catch (error) {
      console.error('Error loading article structure prompt:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSave = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Error",
        description: "Please enter a prompt before saving.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // First get existing global_settings and owner_user_id
      const { data: existingDataArray, error: fetchError } = await supabase
        .from('owner_config')
        .select('global_settings, owner_user_id')
        .order('created_at', { ascending: false })
        .limit(1);

      const existingData = existingDataArray?.[0];

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      const existingSettings = (existingData?.global_settings && typeof existingData.global_settings === 'object') 
        ? existingData.global_settings as Record<string, any>
        : {};
      
      const updatedSettings = {
        ...existingSettings,
        article_structure_prompt: prompt
      };

      const { error } = await supabase
        .from('owner_config')
        .upsert({
          owner_user_id: existingData?.owner_user_id,
          global_settings: updatedSettings
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Article structure prompt saved successfully.",
      });
    } catch (error) {
      console.error('Error saving article structure prompt:', error);
      toast({
        title: "Error",
        description: "Failed to save prompt. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setPrompt(defaultPrompt);
    toast({
      title: "Reset Complete",
      description: "Prompt has been reset to default.",
    });
  };

  if (loadingData) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="text-white">Loading article structure prompt...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileText className="w-6 h-6 text-green-400" />
          <div>
            <CardTitle className="text-white">Article Structure & Formatting Guidelines</CardTitle>
            <CardDescription className="text-gray-300">
              Configure the prompt that defines article structure and formatting guidelines for all generated content.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-gray-300">
              This prompt will be applied to all articles to ensure consistent structure and formatting
            </span>
          </div>
          
          <div className="space-y-2">
            <Label className="text-white">Available Variables</Label>
            <div className="flex flex-wrap gap-2">
              {availableVariables.map((variable) => (
                <Badge 
                  key={variable} 
                  variant="secondary" 
                  className="bg-white/10 text-gray-300 cursor-pointer hover:bg-white/20"
                  onClick={() => {
                    const textarea = document.getElementById('article-structure-prompt') as HTMLTextAreaElement;
                    if (textarea) {
                      const start = textarea.selectionStart;
                      const end = textarea.selectionEnd;
                      const newValue = prompt.substring(0, start) + variable + prompt.substring(end);
                      setPrompt(newValue);
                      setTimeout(() => {
                        textarea.focus();
                        textarea.setSelectionRange(start + variable.length, start + variable.length);
                      }, 0);
                    }
                  }}
                >
                  {variable}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <Separator className="bg-white/20" />

        <div className="space-y-2">
          <Label className="text-white" htmlFor="article-structure-prompt">
            Article Structure & Formatting Prompt
          </Label>
          <Textarea
            id="article-structure-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="min-h-[400px] bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-green-400 focus:ring-green-400/20"
            placeholder="Enter your article structure and formatting guidelines prompt..."
          />
          <p className="text-xs text-gray-400">
            Define how articles should be structured and formatted. This will be applied consistently across all generated content.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleSave}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Prompt
              </>
            )}
          </Button>
          
          <Button
            onClick={handleReset}
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to Default
          </Button>
        </div>

        <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-200">
              <strong>Usage:</strong> This prompt will be automatically applied during article generation to ensure consistent structure and formatting guidelines across all content.
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ArticleStructurePrompt;