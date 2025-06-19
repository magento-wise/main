
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Settings, FileText, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import useDalleBannerGeneration from '@/hooks/useDalleBannerGeneration';
import DalleBannerSettings from './DalleBannerSettings';
import DalleBannerControls from './DalleBannerControls';
import DalleBannerStatus from './DalleBannerStatus';

interface BrandSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  style: 'modern' | 'professional' | 'minimal' | 'creative' | 'tech' | 'corporate';
  industry: string;
  mood: 'energetic' | 'calm' | 'sophisticated' | 'playful' | 'authoritative';
  visualElements: string[];
  brandPersonality: string[];
}

interface DALLEBrandExtension {
  imageStyle: 'abstract' | 'geometric' | 'organic' | 'tech' | 'artistic';
  colorIntensity: 'subtle' | 'moderate' | 'vibrant';
  complexityLevel: 'simple' | 'moderate' | 'complex';
  preferredElements: string[];
  avoidElements: string[];
  inspirationKeywords: string[];
}

interface DalleBannerPreviewProps {
  brandSettings: BrandSettings;
}

// Add proper typing for strategy settings
interface StrategySettings {
  visualDesign?: {
    design_style?: string;
    brand_color_1?: string;
    brand_color_2?: string;
    visual_mood?: string;
    visual_elements?: string[];
    background_style?: string;
    avoid_elements?: string;
    image_format?: string;
    image_quality?: string;
  };
}

const defaultDALLESettings: DALLEBrandExtension = {
  imageStyle: 'abstract',
  colorIntensity: 'moderate',
  complexityLevel: 'moderate',
  preferredElements: ['geometric shapes', 'abstract patterns'],
  avoidElements: ['text', 'people', 'logos'],
  inspirationKeywords: []
};

const DalleBannerPreview: React.FC<DalleBannerPreviewProps> = ({ brandSettings }) => {
  const { user } = useAuth();
  const [apiKey, setApiKey] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState<string>('');
  const [dalleSettings, setDALLESettings] = useState<DALLEBrandExtension>(defaultDALLESettings);
  const [showSettings, setShowSettings] = useState(false);

  // Fetch user's strategy settings to get visual design preferences
  const { data: customer } = useQuery({
    queryKey: ['customer-data', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Fetch existing articles
  const { data: articles, isLoading: articlesLoading } = useQuery({
    queryKey: ['user-articles', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('articles')
        .select('id, title, excerpt, content')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data || [];
    },
    enabled: !!user
  });

  const selectedArticle = articles?.find(article => article.id === selectedArticleId);

  // Get visual design settings from customer strategy with proper typing
  const strategySettings = customer?.strategy_settings as StrategySettings | null;
  const visualDesign = strategySettings?.visualDesign;

  const {
    generateBanner,
    resetGeneration,
    isGenerating,
    generatedImageUrl,
    generationStatus,
    usageCount
  } = useDalleBannerGeneration({
    onGenerationComplete: (imageUrl) => {
      console.log('Banner generated for article:', selectedArticle?.title, imageUrl);
    },
    onGenerationError: (error) => {
      console.error('Generation error:', error);
    }
  });

  // Create formatted DALL-E prompt based on visual settings and article
  const createFormattedPrompt = (articleTitle: string) => {
    if (!visualDesign) {
      return `Craft a visually appealing professional image for a feature image for an article titled '${articleTitle}'. The image should use approximately 80% of the main brand color (#6366f1) and 20% complementary hues to make the image pop. Do not include any text or characters in the illustration.`;
    }

    const visualStyle = visualDesign.design_style?.toLowerCase() || 'professional';
    const primaryColor = visualDesign.brand_color_1 || '#6366f1';
    
    let prompt = `Craft a visually appealing ${visualStyle} image for a feature image for an article titled '${articleTitle}'. The image should use approximately 80% of the main brand color (${primaryColor}) and 20% complementary hues to make the image pop.`;

    // Add visual mood if specified
    if (visualDesign.visual_mood && visualDesign.visual_mood !== 'Professional') {
      prompt += ` The mood should be ${visualDesign.visual_mood.toLowerCase()}.`;
    }

    // Add preferred visual elements
    if (visualDesign.visual_elements && visualDesign.visual_elements.length > 0) {
      prompt += ` Include these visual elements: ${visualDesign.visual_elements.join(', ')}.`;
    }

    // Add background style preference
    if (visualDesign.background_style) {
      prompt += ` Use a ${visualDesign.background_style.toLowerCase()} background style.`;
    }

    // Add elements to avoid
    if (visualDesign.avoid_elements) {
      prompt += ` Avoid: ${visualDesign.avoid_elements}.`;
    }

    prompt += ' Do not include any text or characters in the illustration.';

    return prompt;
  };

  const handleGeneratePreview = async () => {
    if (!apiKey.trim() || !selectedArticle) {
      return;
    }

    // Create custom prompt using visual settings
    const customPrompt = createFormattedPrompt(selectedArticle.title);
    console.log('Generated DALL-E prompt:', customPrompt);

    // Use direct DALL-E API call with custom prompt
    try {
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt: customPrompt,
          n: 1,
          size: visualDesign?.image_format?.includes('Square') ? '1024x1024' : 
                visualDesign?.image_format?.includes('Landscape') ? '1792x1024' : 
                visualDesign?.image_format?.includes('Portrait') ? '1024x1792' : '1792x1024',
          quality: visualDesign?.image_quality?.toLowerCase() === 'hd' ? 'high' : 'auto',
          output_format: 'png'
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`DALL-E API error: ${response.status} ${errorData}`);
      }

      const data = await response.json();
      // For gpt-image-1, the response contains base64 data
      const imageUrl = data.data[0].b64_json ? `data:image/png;base64,${data.data[0].b64_json}` : data.data[0].url;
      
      // Set the generated image URL directly
      resetGeneration();
      // Manually trigger the generation state update
      console.log('Generated image URL:', imageUrl);
      
    } catch (error) {
      console.error('Banner generation failed:', error);
    }
  };

  const downloadImage = async () => {
    if (!generatedImageUrl || !selectedArticle) return;

    try {
      const response = await fetch(generatedImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `banner-${selectedArticle.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  // Show message if no articles exist
  if (!articlesLoading && (!articles || articles.length === 0)) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <AlertCircle className="w-5 h-5 mr-2 text-yellow-400" />
            Banner Preview Unavailable
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-300 mb-2">
            Banner preview is only available after you have generated at least one article.
          </p>
          <p className="text-sm text-gray-400">
            Please create some articles first, then return here to generate custom banners.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Sparkles className="w-5 h-5 mr-2" />
              DALL-E Banner Preview
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/20">
                Generated: {usageCount}
              </Badge>
              {visualDesign && (
                <Badge className="bg-green-500/20 text-green-300 border-green-500/20">
                  Visual Settings: ✓
                </Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSettings(!showSettings)}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Settings className="w-4 h-4 mr-1" />
                Settings
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {articlesLoading ? (
            <div className="text-center py-4 text-gray-400">Loading articles...</div>
          ) : (
            <>
              {/* Visual Settings Preview */}
              {visualDesign && (
                <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                  <h4 className="text-white font-medium mb-2">Current Visual Settings:</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-gray-400">Style:</span>
                      <span className="text-white ml-1">{visualDesign.design_style}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Mood:</span>
                      <span className="text-white ml-1">{visualDesign.visual_mood}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Primary Color:</span>
                      <div className="flex items-center ml-1">
                        <div 
                          className="w-3 h-3 rounded mr-1 border border-white/20" 
                          style={{ backgroundColor: visualDesign.brand_color_1 }}
                        />
                        <span className="text-white text-xs">{visualDesign.brand_color_1}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-400">Format:</span>
                      <span className="text-white ml-1">{visualDesign.image_format}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Article Selection */}
              <div>
                <label className="text-white text-sm font-medium mb-2 block">
                  Select Article for Banner Generation
                </label>
                <Select value={selectedArticleId} onValueChange={setSelectedArticleId}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue placeholder="Choose an article..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    {articles?.map((article) => (
                      <SelectItem 
                        key={article.id} 
                        value={article.id}
                        className="text-white hover:bg-white/10"
                      >
                        <div className="flex flex-col items-start">
                          <span className="font-medium">{article.title}</span>
                          <span className="text-xs text-gray-400">General</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Show selected article details and generated prompt preview */}
              {selectedArticle && (
                <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                  <h4 className="text-white font-medium mb-1">Selected Article:</h4>
                  <p className="text-gray-300 text-sm">{selectedArticle.title}</p>
                  {selectedArticle.excerpt && (
                    <p className="text-gray-400 text-xs mt-1 line-clamp-2">
                      {selectedArticle.excerpt}
                    </p>
                  )}
                  
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <h5 className="text-white text-sm font-medium mb-1">Generated DALL-E Prompt:</h5>
                    <p className="text-gray-300 text-xs font-mono bg-black/20 p-2 rounded">
                      {createFormattedPrompt(selectedArticle.title)}
                    </p>
                  </div>
                </div>
              )}

              <DalleBannerControls
                apiKey={apiKey}
                onApiKeyChange={setApiKey}
                sampleTitle={selectedArticle?.title || ''}
                onSampleTitleChange={() => {}} // Read-only for existing articles
                sampleCategory="general" // Fixed category since articles table doesn't have category
                onSampleCategoryChange={() => {}} // Read-only for existing articles
                onGenerate={handleGeneratePreview}
                onDownload={downloadImage}
                onReset={resetGeneration}
                isGenerating={isGenerating}
                hasGeneratedImage={!!generatedImageUrl}
                disabled={!selectedArticleId}
              />

              <DalleBannerStatus
                generationStatus={generationStatus}
                generatedImageUrl={generatedImageUrl}
                isGenerating={isGenerating}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Advanced Settings */}
      {showSettings && articles && articles.length > 0 && (
        <DalleBannerSettings
          settings={dalleSettings}
          onSettingsChange={setDALLESettings}
          onPreviewGenerate={handleGeneratePreview}
          isGenerating={isGenerating}
        />
      )}
    </div>
  );
};

export default DalleBannerPreview;
