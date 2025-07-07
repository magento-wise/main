import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Youtube, Save, RotateCcw, History, Eye, Edit, Cpu } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const DEFAULT_PROMPT = `You are an expert content strategist and AI data integrator. Given a business website URL and optional user context, follow these exact steps:

1️⃣ CONTEXT ANALYSIS
- Analyze the website URL content to detect the business niche, primary keywords, products, services, and target audience.
- If user context is provided (industry, content preferences, target audience), prioritize this information over website analysis.
- Combine website data with user context to understand the exact business focus.

2️⃣ NICHE-SPECIFIC SEARCH STRATEGY
- Formulate precise search queries based on the detected/specified business niche.
- For specialized niches (e.g., swimming apps, cybersecurity tools), use highly specific search terms.
- Avoid generic terms that would return irrelevant channels.

3️⃣ YOUTUBE API INTEGRATION
- Use the connected YouTube Data API with formulated queries to search for channels matching the exact business niche.
- Search type: channel
- Filter: English-language channels with active uploads in the past 6 months.

4️⃣ CHANNEL SELECTION CRITERIA
- From the API response, select exactly 10 channels that show the strongest relevance based on:
  * Channel titles and descriptions match the business niche
  * Video topics align with user's industry/interests
  * Content quality and engagement levels
  * Subscriber count and authority in the niche

5️⃣ RETURN FORMAT
For each selected channel, return a JSON object with:

channel_name: Exact channel name
channel_url: Full YouTube channel URL  
subscriber_count: Approximate number of subscribers (e.g., "245K")
total_videos: Total video count
upload_frequency: How often they upload (e.g., "Weekly")
channel_age: How long the channel has existed (e.g., "6 years")
average_views: Typical view range per video
content_focus: Main topics the channel covers
reason_for_suggestion: 2-3 sentences justifying why this channel is directly relevant to the business niche and user context.
engagement_quality: Assessment of the audience interaction (e.g., "High - active discussions")
top_keywords: List of 5-7 keywords frequently appearing in this channel's video titles.

CRITICAL GUIDELINES:

✅ MUST: Only suggest channels directly aligned with the specific business niche
✅ MUST: For swimming apps → swimming technique, training, coaching channels ONLY
✅ MUST: For cybersecurity → cybersecurity, ethical hacking, security channels ONLY  
✅ MUST: Use live data from YouTube API response — not static lists
✅ MUST: Respect user context over website data when provided

❌ AVOID: Generic fitness channels for swimming apps
❌ AVOID: Generic tech channels for specific software niches
❌ AVOID: Channels outside the detected/specified industry

Return a valid JSON array with exactly 10 channels.`;

// Available AI models
const AI_MODELS = [
  { id: 'gpt-4.1-2025-04-14', name: 'GPT-4.1 (Latest)', description: 'Most capable model with superior reasoning' },
  { id: 'gpt-4o', name: 'GPT-4o', description: 'Powerful model with vision capabilities' },
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini', description: 'Fast and cost-effective' },
  { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', description: 'High-performance with exceptional reasoning' },
  { id: 'claude-opus-4-20250514', name: 'Claude Opus 4', description: 'Most capable Claude model' },
  { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', description: 'Fastest Claude model' }
];

const YouTubeChannelSuggestionPrompt = () => {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [originalPrompt, setOriginalPrompt] = useState(DEFAULT_PROMPT);
  const [selectedModel, setSelectedModel] = useState('gpt-4.1-2025-04-14');
  const [originalModel, setOriginalModel] = useState('gpt-4.1-2025-04-14');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lastModified, setLastModified] = useState<string | null>(null);
  const [version, setVersion] = useState(1);
  const [autoSaveTimeout, setAutoSaveTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadPrompt();
  }, []);

  // Auto-save functionality
  useEffect(() => {
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }
    
    if (prompt !== originalPrompt || selectedModel !== originalModel) {
      const timeout = setTimeout(() => {
        savePrompt();
      }, 2000); // Auto-save after 2 seconds of no changes
      
      setAutoSaveTimeout(timeout);
    }

    return () => {
      if (autoSaveTimeout) {
        clearTimeout(autoSaveTimeout);
      }
    };
  }, [prompt, selectedModel]);

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  };

  const loadPrompt = async () => {
    try {
      setIsLoading(true);
      
      // Check if prompt exists in owner_config (get latest record)
      const { data: ownerConfig, error } = await supabase
        .from('owner_config')
        .select('global_settings')
        .eq('owner_user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error loading owner config:', error);
        return;
      }

      const globalSettings = ownerConfig?.global_settings || {};
      const youtubeChannelPrompt = (globalSettings as any)?.youtube_channel_suggestion_prompt;

      if (youtubeChannelPrompt) {
        setPrompt(youtubeChannelPrompt.content || DEFAULT_PROMPT);
        setOriginalPrompt(youtubeChannelPrompt.content || DEFAULT_PROMPT);
        setSelectedModel(youtubeChannelPrompt.ai_model || 'gpt-4.1-2025-04-14');
        setOriginalModel(youtubeChannelPrompt.ai_model || 'gpt-4.1-2025-04-14');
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
      const { data: ownerConfigArray, error: fetchError } = await supabase
        .from('owner_config')
        .select('global_settings')
        .eq('owner_user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const ownerConfig = ownerConfigArray?.[0];

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      const currentSettings = (ownerConfig?.global_settings as any) || {};
      const currentPromptData = currentSettings.youtube_channel_suggestion_prompt || {};
      
      const updatedSettings = {
        ...currentSettings,
        youtube_channel_suggestion_prompt: {
          content: prompt,
          ai_model: selectedModel,
          last_modified: new Date().toISOString(),
          version: (currentPromptData.version || 0) + 1,
          modified_by: user.id,
          history: [
            ...(currentPromptData.history || []),
            {
              version: currentPromptData.version || 1,
              content: originalPrompt,
              ai_model: originalModel,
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
      setOriginalModel(selectedModel);
      setLastModified(new Date().toISOString());
      setVersion(prev => prev + 1);

      toast({
        title: "Success",
        description: "YouTube channel suggestion prompt auto-saved"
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
    setSelectedModel(originalModel);
  };

  const hasChanges = prompt !== originalPrompt || selectedModel !== originalModel;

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
            <Badge variant="outline" className="bg-purple-500/20 text-purple-300 border-purple-500/30">
              <Cpu className="w-3 h-3 mr-1" />
              {AI_MODELS.find(m => m.id === selectedModel)?.name || selectedModel}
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
              <Button
                onClick={savePrompt}
                variant="default"
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
                disabled={isSaving}
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save Prompt'}
              </Button>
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
              {isSaving && (
                <div className="flex items-center text-sm text-blue-300">
                  <Save className="w-4 h-4 mr-2 animate-pulse" />
                  Auto-saving...
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">
                AI Model Selection
              </label>
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AI_MODELS.map((model) => (
                    <SelectItem key={model.id} value={model.id}>
                      <div className="flex flex-col">
                        <span className="font-medium">{model.name}</span>
                        <span className="text-xs text-gray-400">{model.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">
                Prompt Content
              </label>
            <Textarea
              value={prompt}
              onChange={handlePromptChange}
              placeholder="Enter the YouTube channel suggestion prompt..."
              className="min-h-[300px] bg-white/5 border-white/20 text-white placeholder:text-gray-400 resize-none"
            />
            <div className="flex justify-between text-xs text-gray-400">
              <span>{prompt.length} characters</span>
              <span>Current model: {AI_MODELS.find(m => m.id === selectedModel)?.name || selectedModel}</span>
            </div>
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
    "channel_name": "MySwimPro",
    "channel_url": "https://youtube.com/@myswimpro",
    "subscriber_count": "1.2M",
    "total_videos": "450",
    "upload_frequency": "3x per week",
    "channel_age": "6 years",
    "average_views": "100K-300K",
    "content_focus": "Swimming technique tutorials, training plans, stroke improvement",
    "reason_for_suggestion": "Professional swimming coaching with detailed technique breakdowns and structured training programs. Perfect match for swimming app users seeking to improve performance with expert guidance and proven methods.",
    "engagement_quality": "High - active comments and community discussions",
    "top_keywords": ["swimming technique", "freestyle stroke", "training plan", "swim coaching", "pool workout", "stroke correction", "swimming tips"],
    "authority_score": "95",
    "relevance_score": "98",
    "content_quality": "Very High",
    "last_upload": "Within 1 week",
    "trending_topics": ["open water swimming", "triathlon training", "technique analysis", "swimming drills"],
    "audience_overlap": "85%"
  },
  {
    "channel_name": "Swim Smooth",
    "channel_url": "https://youtube.com/@swimsmooth",
    "subscriber_count": "850K",
    "total_videos": "320",
    "upload_frequency": "Weekly",
    "channel_age": "8 years",
    "average_views": "80K-200K",
    "content_focus": "Stroke technique analysis, swimming efficiency, performance improvement",
    "reason_for_suggestion": "Evidence-based swimming instruction with detailed stroke analysis and efficiency focus. Highly relevant for competitive swimmers and technique-focused training approaches.",
    "engagement_quality": "Excellent community engagement with detailed discussions",
    "top_keywords": ["stroke technique", "swimming efficiency", "catch technique", "body position", "breathing technique", "swimming analysis"],
    "authority_score": "92",
    "relevance_score": "95",
    "content_quality": "Very High",
    "last_upload": "Within 2 weeks",
    "trending_topics": ["stroke rate optimization", "underwater filming", "technique comparison", "efficiency metrics"],
    "audience_overlap": "90%"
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