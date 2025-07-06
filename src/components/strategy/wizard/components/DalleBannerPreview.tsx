import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Settings, FileText, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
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
    brand_color_3?: string;
    brand_color_4?: string;
    brand_color_usage?: string;
    visual_mood?: string;
    visual_elements?: string[];
    background_style?: string;
    avoid_elements?: string;
    avoid_colors?: string;
    image_format?: string;
    image_quality?: string;
    color_intensity?: number;
    use_gradients?: boolean;
    business_industry?: string;
    custom_industry?: string;
    adapt_to_post_mood?: boolean;
    include_trends?: boolean;
    visual_complexity?: number;
    use_photography?: boolean;
    use_layers?: boolean;
    enforce_colors?: boolean;
    enforce_consistency?: boolean;
    creative_freedom?: number;
    use_metaphors?: boolean;
    include_content_icons?: boolean;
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
        .select('id, strategy_settings')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Fetch existing articles
  const { data: articles, isLoading: articlesLoading } = useQuery({
    queryKey: ['user-articles', customer?.id],
    queryFn: async () => {
      if (!customer) return [];
      
      const { data, error } = await supabase
        .from('articles')
        .select('id, title, excerpt, content')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data || [];
    },
    enabled: !!customer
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

  // Enhanced prompt creation function that includes ALL visual preferences
  const createFormattedPrompt = (articleTitle: string) => {
    if (!visualDesign) {
      return `Craft a visually appealing professional image for a feature image for an article titled '${articleTitle}'. The image should use approximately 80% of the main brand color (#6366f1) and 20% complementary hues to make the image pop. Do not include any text or characters in the illustration.`;
    }

    const visualStyle = visualDesign.design_style?.toLowerCase() || 'professional';
    const primaryColor = visualDesign.brand_color_1 || '#6366f1';
    const secondaryColor = visualDesign.brand_color_2 || '';
    const accentColor1 = visualDesign.brand_color_3 || '';
    const accentColor2 = visualDesign.brand_color_4 || '';
    
    let prompt = `Craft a visually appealing ${visualStyle} image for a feature image for an article titled '${articleTitle}'.`;

    // Color composition with comprehensive color palette
    prompt += ` The image should use approximately 80% of the main brand color (${primaryColor})`;
    if (secondaryColor) {
      prompt += ` and incorporate ${secondaryColor} as a secondary color`;
    }
    if (accentColor1 || accentColor2) {
      const accents = [accentColor1, accentColor2].filter(Boolean);
      prompt += ` with accent colors: ${accents.join(', ')}`;
    }
    prompt += ' and 20% complementary hues to make the image pop.';

    // Color usage guidelines
    if (visualDesign.brand_color_usage) {
      prompt += ` Color usage: ${visualDesign.brand_color_usage}.`;
    }

    // Visual mood and style preferences
    if (visualDesign.visual_mood && visualDesign.visual_mood !== 'Professional') {
      prompt += ` The mood should be ${visualDesign.visual_mood.toLowerCase()}.`;
    }

    // Color intensity
    if (visualDesign.color_intensity) {
      const intensityMap = {
        1: 'very subtle',
        2: 'subtle',
        3: 'muted',
        4: 'moderate',
        5: 'balanced',
        6: 'vivid',
        7: 'vibrant',
        8: 'bold',
        9: 'intense',
        10: 'highly saturated'
      };
      const intensityLevel = intensityMap[visualDesign.color_intensity as keyof typeof intensityMap] || 'moderate';
      prompt += ` Use ${intensityLevel} color intensity.`;
    }

    // Gradient preferences
    if (visualDesign.use_gradients) {
      prompt += ' Incorporate smooth gradients and color blending.';
    }

    // Visual elements and style
    if (visualDesign.visual_elements && visualDesign.visual_elements.length > 0) {
      prompt += ` Include these visual elements: ${visualDesign.visual_elements.join(', ')}.`;
    }

    // Background style
    if (visualDesign.background_style) {
      prompt += ` Use a ${visualDesign.background_style.toLowerCase()} background style.`;
    }

    // Industry context
    if (visualDesign.business_industry) {
      const industry = visualDesign.business_industry === 'Other' && visualDesign.custom_industry 
        ? visualDesign.custom_industry 
        : visualDesign.business_industry;
      prompt += ` The design should reflect the ${industry.toLowerCase()} industry context.`;
    }

    // Visual complexity
    if (visualDesign.visual_complexity) {
      const complexityMap = {
        1: 'extremely simple',
        2: 'very simple',
        3: 'simple',
        4: 'moderately simple',
        5: 'balanced',
        6: 'moderately complex',
        7: 'complex',
        8: 'very complex',
        9: 'highly detailed',
        10: 'extremely intricate'
      };
      const complexityLevel = complexityMap[visualDesign.visual_complexity as keyof typeof complexityMap] || 'balanced';
      prompt += ` Create a ${complexityLevel} composition.`;
    }

    // Photography style preference
    if (visualDesign.use_photography) {
      prompt += ' Use a photographic or realistic style approach.';
    }

    // Layer preferences
    if (visualDesign.use_layers) {
      prompt += ' Incorporate multiple visual layers and depth.';
    }

    // Metaphorical elements
    if (visualDesign.use_metaphors) {
      prompt += ' Include metaphorical or symbolic visual elements that relate to the content.';
    }

    // Content-related icons
    if (visualDesign.include_content_icons) {
      prompt += ' Incorporate subtle content-related icons or objects.';
    }

    // Seasonal/trending elements
    if (visualDesign.include_trends) {
      prompt += ' Include current seasonal or trending visual elements.';
    }

    // Creative freedom level
    if (visualDesign.creative_freedom) {
      const freedomMap = {
        1: 'very strict adherence to brand guidelines',
        2: 'strict brand adherence',
        3: 'mostly brand-focused',
        4: 'balanced brand interpretation',
        5: 'moderate creative interpretation',
        6: 'creative brand expression',
        7: 'artistic interpretation',
        8: 'highly creative approach',
        9: 'very artistic freedom',
        10: 'maximum creative expression'
      };
      const freedomLevel = freedomMap[visualDesign.creative_freedom as keyof typeof freedomMap] || 'balanced brand interpretation';
      prompt += ` Apply ${freedomLevel}.`;
    }

    // Elements to avoid
    const avoidElements = [];
    if (visualDesign.avoid_elements) {
      avoidElements.push(visualDesign.avoid_elements);
    }
    if (visualDesign.avoid_colors) {
      avoidElements.push(`colors: ${visualDesign.avoid_colors}`);
    }
    
    if (avoidElements.length > 0) {
      prompt += ` Avoid: ${avoidElements.join(', ')}.`;
    }

    // Post mood adaptation
    if (visualDesign.adapt_to_post_mood) {
      prompt += ' Adapt the visual tone to match the article\'s emotional context.';
    }

    prompt += ' Do not include any text or characters in the illustration.';

    return prompt;
  };

  const handleGeneratePreview = async () => {
    if (!selectedArticle) {
      toast({
        title: "No Article Selected",
        description: "Please select an article to generate a banner for.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Get OpenAI API key from user's stored keys
      const { data: apiKeys } = await supabase
        .from('user_api_keys')
        .select('api_key')
        .eq('user_id', user?.id)
        .eq('api_provider', 'openai')
        .eq('is_active', true)
        .single();

      if (!apiKeys?.api_key) {
        toast({
          title: "OpenAI API Key Required",
          description: "Please add your OpenAI API key in the AI Tools section before generating banners.",
          variant: "destructive"
        });
        return;
      }

      // Create custom prompt using visual settings
      const customPrompt = createFormattedPrompt(selectedArticle.title);
      console.log('Generated DALL-E prompt:', customPrompt);

      // Use direct DALL-E API call with custom prompt
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKeys.api_key}`,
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
      
      toast({
        title: "Banner Generated",
        description: "Your custom banner has been generated successfully!",
      });
      
    } catch (error) {
      console.error('Banner generation failed:', error);
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate banner. Please try again.",
        variant: "destructive"
      });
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

  // Show message if no articles exist - but still show the banner tool
  const hasNoArticles = !articlesLoading && (!articles || articles.length === 0);

  return (
    <div className="space-y-6">
      {hasNoArticles && (
        <Card className="bg-yellow-500/10 backdrop-blur-md border-yellow-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-yellow-300">
              <AlertCircle className="w-5 h-5" />
              <p className="text-sm">
                No articles found. You can still test banner generation, but you'll need articles to generate banners for specific content.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
      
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
              {/* Enhanced Visual Settings Preview */}
              {visualDesign && (
                <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                  <h4 className="text-white font-medium mb-3">Current Visual Settings:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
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
                    {visualDesign.brand_color_2 && (
                      <div>
                        <span className="text-gray-400">Secondary:</span>
                        <div className="flex items-center ml-1">
                          <div 
                            className="w-3 h-3 rounded mr-1 border border-white/20" 
                            style={{ backgroundColor: visualDesign.brand_color_2 }}
                          />
                          <span className="text-white text-xs">{visualDesign.brand_color_2}</span>
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-400">Format:</span>
                      <span className="text-white ml-1">{visualDesign.image_format}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Quality:</span>
                      <span className="text-white ml-1">{visualDesign.image_quality}</span>
                    </div>
                    {visualDesign.color_intensity && (
                      <div>
                        <span className="text-gray-400">Color Intensity:</span>
                        <span className="text-white ml-1">{visualDesign.color_intensity}/10</span>
                      </div>
                    )}
                    {visualDesign.visual_complexity && (
                      <div>
                        <span className="text-gray-400">Complexity:</span>
                        <span className="text-white ml-1">{visualDesign.visual_complexity}/10</span>
                      </div>
                    )}
                    {visualDesign.background_style && (
                      <div>
                        <span className="text-gray-400">Background:</span>
                        <span className="text-white ml-1">{visualDesign.background_style}</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Visual Elements */}
                  {visualDesign.visual_elements && visualDesign.visual_elements.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <span className="text-gray-400 text-xs">Visual Elements: </span>
                      <span className="text-white text-xs">{visualDesign.visual_elements.join(', ')}</span>
                    </div>
                  )}
                  
                  {/* Avoid Elements */}
                  {(visualDesign.avoid_elements || visualDesign.avoid_colors) && (
                    <div className="mt-2">
                      <span className="text-gray-400 text-xs">Avoiding: </span>
                      <span className="text-red-300 text-xs">
                        {[visualDesign.avoid_elements, visualDesign.avoid_colors].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  )}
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
                    <div className="max-h-32 overflow-y-auto">
                      <p className="text-gray-300 text-xs font-mono bg-black/20 p-2 rounded leading-relaxed">
                        {createFormattedPrompt(selectedArticle.title)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <DalleBannerControls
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
