import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Youtube, Save, RotateCcw, History, Eye, Edit } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const DEFAULT_PROMPT = `You are an intelligent content assistant. Given a business website URL, analyze the site's topic, industry, and brand focus. Then, suggest at least 8-10 active and relevant YouTube channels (in English) that:
- Regularly publish videos about similar topics
- Have significant engagement (views, likes, comments)
- Could serve as high-quality sources for generating related blog articles
- Are established channels with consistent content creation

Return the suggestions as a JSON array with the following detailed information for each channel:
- 'channel_name': The exact channel name
- 'channel_url': The full YouTube channel URL
- 'subscriber_count': Approximate number of subscribers (e.g., "2.5M", "450K", "75K")
- 'total_videos': Approximate number of total videos published
- 'upload_frequency': How often they upload (e.g., "Daily", "3x per week", "Weekly", "Bi-weekly")
- 'channel_age': How long the channel has been active (e.g., "8 years", "3 years", "18 months")
- 'average_views': Typical view count per video (e.g., "100K-500K", "50K-200K")
- 'content_focus': Brief description of their main content themes
- 'reason_for_suggestion': 2-3 sentences explaining why this channel matches the business niche, including their content quality and engagement metrics
- 'engagement_quality': Assessment of audience interaction (e.g., "High - active comments", "Moderate", "Excellent community engagement")

Ensure you suggest exactly 8-10 channels minimum. Only suggest channels that are directly relevant to the business niche and have proven track records of consistent, quality content creation.`;

const YouTubeChannelSuggestionPrompt = () => {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [originalPrompt, setOriginalPrompt] = useState(DEFAULT_PROMPT);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lastModified, setLastModified] = useState<string | null>(null);
  const [version, setVersion] = useState(1);

  useEffect(() => {
    loadPrompt();
  }, []);

  const loadPrompt = async () => {
    try {
      setIsLoading(true);
      
      // Check if prompt exists in owner_config
      const { data: ownerConfig, error } = await supabase
        .from('owner_config')
        .select('global_settings')
        .eq('owner_user_id', user?.id)
        .single();

      if (error) {
        console.error('Error loading owner config:', error);
        return;
      }

      const globalSettings = ownerConfig?.global_settings || {};
      const youtubeChannelPrompt = (globalSettings as any)?.youtube_channel_suggestion_prompt;

      if (youtubeChannelPrompt) {
        setPrompt(youtubeChannelPrompt.content || DEFAULT_PROMPT);
        setOriginalPrompt(youtubeChannelPrompt.content || DEFAULT_PROMPT);
        setLastModified(youtubeChannelPrompt.last_modified);
        setVersion(youtubeChannelPrompt.version || 1);
      }
    } catch (error) {
      console.error('Error loading YouTube channel suggestion prompt:', error);
      toast({
        title: "Error",
        description: "Failed to load prompt configuration",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const savePrompt = async () => {
    if (!user) return;

    try {
      setIsSaving(true);

      // Get current owner config
      const { data: ownerConfig, error: fetchError } = await supabase
        .from('owner_config')
        .select('global_settings')
        .eq('owner_user_id', user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      const currentSettings = (ownerConfig?.global_settings as any) || {};
      const currentPromptData = currentSettings.youtube_channel_suggestion_prompt || {};
      
      const updatedSettings = {
        ...currentSettings,
        youtube_channel_suggestion_prompt: {
          content: prompt,
          last_modified: new Date().toISOString(),
          version: (currentPromptData.version || 0) + 1,
          modified_by: user.id,
          history: [
            ...(currentPromptData.history || []),
            {
              version: currentPromptData.version || 1,
              content: originalPrompt,
              modified_at: currentPromptData.last_modified || new Date().toISOString(),
              modified_by: user.id
            }
          ]
        }
      };

      const { error: updateError } = await supabase
        .from('owner_config')
        .upsert({
          owner_user_id: user.id,
          global_settings: updatedSettings,
          updated_at: new Date().toISOString()
        });

      if (updateError) throw updateError;

      setOriginalPrompt(prompt);
      setLastModified(new Date().toISOString());
      setVersion(prev => prev + 1);
      setIsEditing(false);

      toast({
        title: "Success",
        description: "YouTube channel suggestion prompt saved successfully"
      });
    } catch (error) {
      console.error('Error saving prompt:', error);
      toast({
        title: "Error",
        description: "Failed to save prompt configuration",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const resetPrompt = () => {
    setPrompt(originalPrompt);
    setIsEditing(false);
  };

  const hasChanges = prompt !== originalPrompt;

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-white">Loading prompt configuration...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Youtube className="w-6 h-6 text-red-400" />
            <div>
              <CardTitle className="text-white">YouTube Channel Suggestion Prompt</CardTitle>
              <CardDescription className="text-gray-300">
                Configure the AI prompt for suggesting relevant YouTube channels based on business URL analysis
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
              v{version}
            </Badge>
            {lastModified && (
              <Badge variant="outline" className="text-gray-300 border-gray-500">
                <History className="w-3 h-3 mr-1" />
                {new Date(lastModified).toLocaleDateString()}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Prompt Configuration</h3>
            <div className="flex items-center space-x-2">
              {!isEditing ? (
                <Button
                  onClick={() => setIsEditing(true)}
                  variant="outline"
                  size="sm"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              ) : (
                <>
                  <Button
                    onClick={resetPrompt}
                    variant="outline"
                    size="sm"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    disabled={!hasChanges}
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reset
                  </Button>
                  <Button
                    onClick={savePrompt}
                    size="sm"
                    className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600"
                    disabled={isSaving || !hasChanges}
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Prompt Content
            </label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter the YouTube channel suggestion prompt..."
              className="min-h-[300px] bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
              disabled={!isEditing}
            />
            <div className="flex justify-between text-xs text-gray-400">
              <span>{prompt.length} characters</span>
              <span>Supports AI model: GPT-4, Claude</span>
            </div>
          </div>
        </div>

        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <h4 className="text-blue-300 font-medium mb-2 flex items-center">
            <Eye className="w-4 h-4 mr-2" />
            Expected Output Format
          </h4>
          <pre className="text-xs text-gray-300 bg-black/20 p-3 rounded overflow-x-auto">
{`[
  {
    "channel_name": "TechReview Channel",
    "channel_url": "https://youtube.com/@techreview",
    "subscriber_count": "2.1M",
    "total_videos": "890",
    "upload_frequency": "3x per week",
    "channel_age": "6 years",
    "average_views": "150K-400K",
    "content_focus": "Enterprise software reviews, SaaS comparisons, tech tutorials",
    "reason_for_suggestion": "Covers enterprise software reviews and tech trends that perfectly match your SaaS business focus. Their detailed product comparisons and industry insights provide excellent source material for blog content. High engagement with technical audiences and consistent quality content.",
    "engagement_quality": "High - active comments and community discussions"
  },
  {
    "channel_name": "Business Growth Hub",
    "channel_url": "https://youtube.com/@businessgrowth",
    "subscriber_count": "850K",
    "total_videos": "520",
    "upload_frequency": "Weekly",
    "channel_age": "4 years",
    "average_views": "80K-200K",
    "content_focus": "Business strategy, marketing automation, growth tactics",
    "reason_for_suggestion": "Focuses on business growth strategies and marketing automation relevant to your target market. Provides valuable insights on scaling businesses and digital transformation.",
    "engagement_quality": "Excellent community engagement with detailed discussions"
  }
]`}
          </pre>
        </div>

        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
          <h4 className="text-yellow-300 font-medium mb-2">Usage Guidelines</h4>
          <ul className="text-sm text-gray-300 space-y-1">
            <li>• This prompt is used when users enter their business URL for channel suggestions</li>
            <li>• The AI will analyze the website and recommend at least 8-10 relevant YouTube channels</li>
            <li>• Each suggestion includes detailed metrics: subscribers, upload frequency, channel age, etc.</li>
            <li>• Suggestions focus on channels with proven engagement and consistent content creation</li>
            <li>• Only English-language channels with established track records should be recommended</li>
            <li>• Results must be in valid JSON format with all required fields for proper parsing</li>
            <li>• Channel metrics help users evaluate content quality and potential ROI</li>
          </ul>
        </div>

        {hasChanges && (
          <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3">
            <p className="text-orange-300 text-sm font-medium">
              ⚠️ You have unsaved changes. Remember to save your modifications.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default YouTubeChannelSuggestionPrompt;