import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Save, RotateCcw, FileText, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const DEFAULT_ARTICLE_REVIEWS_PROMPT = `You are an expert content strategist and AI article reviewer. Your task is to analyze YouTube video content and generate comprehensive article previews that help business owners make informed decisions about content creation.

For the provided video transcript and metadata, create a detailed JSON response with this exact structure:

{
  "suggested_title": "SEO-optimized article title that captures the main value proposition",
  "summary": "2-3 sentence summary highlighting the key insights and business value",
  "strategic_value": "SPECIFIC and ACTIONABLE strategic analysis that includes: 1) What unique value this content provides, 2) Which specific business goals it supports, 3) Why your audience would choose this over competitors' content, 4) Expected engagement/conversion potential, 5) Clear recommendation (APPROVE/REJECT) with reasoning",
  "key_points": [
    "Main takeaway 1",
    "Main takeaway 2", 
    "Main takeaway 3"
  ],
  "target_audience": "Primary audience who would benefit from this content",
  "content_angle": "The unique perspective or approach this article would take",
  "estimated_reading_time": "X min read",
  "seo_potential": "High/Medium/Low based on topic relevance and search potential",
  "business_relevance": "How this content aligns with business goals and audience needs"
}

Guidelines:
- Focus on business value and actionable insights
- Ensure titles are compelling and SEO-friendly
- Highlight unique angles that differentiate from generic content
- Consider the strategic fit for the business's content strategy
- Assess the potential for audience engagement and conversion

Video Information:
Title: {{video_title}}
Channel: {{channel_name}}
Transcript: {{transcript}}`;

const ArticleReviewsPrompt = () => {
  const [prompt, setPrompt] = useState(DEFAULT_ARTICLE_REVIEWS_PROMPT);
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

      const ownerConfig = ownerConfigArray?.[0];

      if (error) {
        console.error('Error loading article reviews prompt:', error);
        toast({
          title: "Error",
          description: "Failed to load article reviews prompt",
          variant: "destructive"
        });
        return;
      }

      const globalSettings = ownerConfig?.global_settings as Record<string, any>;
      if (globalSettings?.article_reviews_prompt) {
        setPrompt(globalSettings.article_reviews_prompt);
      }
    } catch (error) {
      console.error('Error in loadPrompt:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const savePrompt = async () => {
    setIsSaving(true);
    try {
      // First, get the current global_settings
      const { data: currentConfigArray, error: fetchError } = await supabase
        .from('owner_config')
        .select('id, global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      const currentConfig = currentConfigArray?.[0];

      if (fetchError) {
        throw fetchError;
      }

      // Update the global_settings with the new article_reviews_prompt
      const currentSettings = (currentConfig?.global_settings as Record<string, any>) || {};
      const updatedSettings = {
        ...currentSettings,
        article_reviews_prompt: prompt
      };

      const { error: updateError } = await supabase
        .from('owner_config')
        .update({ global_settings: updatedSettings })
        .eq('id', currentConfig?.id || 'no-id');

      if (updateError) {
        throw updateError;
      }

      setHasChanges(false);
      toast({
        title: "Success",
        description: "Article reviews prompt saved successfully",
      });
    } catch (error) {
      console.error('Error saving article reviews prompt:', error);
      toast({
        title: "Error",
        description: "Failed to save article reviews prompt",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const resetToDefault = () => {
    setPrompt(DEFAULT_ARTICLE_REVIEWS_PROMPT);
    setHasChanges(true);
  };

  const handlePromptChange = (value: string) => {
    setPrompt(value);
    setHasChanges(true);
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="text-white">Loading article reviews prompt...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-blue-400" />
            <div>
              <CardTitle className="text-white text-xl">Article Reviews Prompt</CardTitle>
              <p className="text-gray-300 text-sm mt-1">
                Configure the AI prompt used for generating article previews from YouTube videos
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-blue-400 border-blue-400">
            Article Preview
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-6">
        {/* Toolbar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-gray-300">
              Characters: {prompt.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline" 
              size="sm"
              onClick={resetToDefault}
              className="text-white border-white/20 hover:bg-white/10"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset to Default
            </Button>
          </div>
        </div>

        {/* Prompt Editor */}
        <div className="space-y-2">
          <Textarea
            value={prompt}
            onChange={(e) => handlePromptChange(e.target.value)}
            placeholder="Enter the article reviews prompt..."
            className="min-h-[400px] bg-black/20 border-white/20 text-white resize-none font-mono text-sm"
          />
        </div>

        {/* Available Variables Info */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <h4 className="text-blue-400 font-medium mb-2">Available Template Variables:</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-300">
            <div><code className="text-blue-300">{'{{video_title}}'}</code> - Video title</div>
            <div><code className="text-blue-300">{'{{channel_name}}'}</code> - YouTube channel name</div>
            <div><code className="text-blue-300">{'{{transcript}}'}</code> - Video transcript content</div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="flex items-center gap-2">
            {hasChanges && (
              <Badge variant="outline" className="text-yellow-400 border-yellow-400">
                Unsaved Changes
              </Badge>
            )}
          </div>
          <Button
            onClick={savePrompt}
            disabled={!hasChanges || isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white/20 border-t-white" />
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
      </CardContent>
    </Card>
  );
};

export default ArticleReviewsPrompt;