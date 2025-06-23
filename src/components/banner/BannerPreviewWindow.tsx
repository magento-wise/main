
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Download, RefreshCw, Loader2, Image, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface BannerPreviewWindowProps {
  visualDesignSettings?: any;
}

const BannerPreviewWindow: React.FC<BannerPreviewWindowProps> = ({ visualDesignSettings }) => {
  const { user } = useAuth();
  const [apiKey, setApiKey] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState('');

  // Fetch the latest queued article
  const { data: latestArticle, isLoading: articleLoading } = useQuery({
    queryKey: ['latest-queued-article', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('articles')
        .select('id, title, excerpt, content, status')
        .eq('customer_id', user.id)
        .in('status', ['draft', 'scheduled', 'pending'])
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
    enabled: !!user
  });

  const createBannerPrompt = (article: any) => {
    if (!article) return '';

    let prompt = `Create a professional banner image for an article titled "${article.title}"`;
    
    if (article.excerpt) {
      prompt += ` with the following description: "${article.excerpt.substring(0, 200)}..."`;
    }

    // Add visual design settings if available
    if (visualDesignSettings) {
      const { design_style, visual_mood, brand_color_1, brand_color_2, brand_color_3 } = visualDesignSettings;
      
      if (design_style) {
        prompt += `. Use a ${design_style} design style`;
      }
      
      if (visual_mood) {
        prompt += ` with a ${visual_mood} mood`;
      }
      
      // Add color information
      const colors = [brand_color_1, brand_color_2, brand_color_3].filter(Boolean);
      if (colors.length > 0) {
        prompt += `. Use these brand colors: ${colors.join(', ')}`;
      }
      
      if (visualDesignSettings.visual_elements?.length > 0) {
        prompt += `. Include these visual elements: ${visualDesignSettings.visual_elements.join(', ')}`;
      }
      
      if (visualDesignSettings.avoid_elements) {
        prompt += `. Avoid: ${visualDesignSettings.avoid_elements}`;
      }
    }

    prompt += '. Create a horizontal banner that is professional and visually appealing. No text overlays needed.';
    
    return prompt;
  };

  const generateBanner = async () => {
    if (!apiKey.trim() || !latestArticle) {
      toast({
        title: "Missing Requirements",
        description: "Please provide an OpenAI API key and ensure you have articles to generate banners for.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setGenerationStatus('Generating banner...');

    try {
      const prompt = createBannerPrompt(latestArticle);
      console.log('Generated prompt:', prompt);

      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'dall-e-3',
          prompt: prompt,
          size: '1792x1024',
          quality: 'hd',
          n: 1,
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`DALL-E API error: ${response.status} ${errorData}`);
      }

      const data = await response.json();
      const imageUrl = data.data[0].url;
      
      setGeneratedImageUrl(imageUrl);
      setGenerationStatus('Banner generated successfully!');
      
      toast({
        title: "Banner Generated",
        description: "Your custom banner has been created successfully.",
      });

    } catch (error: any) {
      console.error('Banner generation failed:', error);
      setGenerationStatus('');
      
      toast({
        title: "Generation Failed",
        description: error.message || 'Failed to generate banner',
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadBanner = async () => {
    if (!generatedImageUrl || !latestArticle) return;

    try {
      const response = await fetch(generatedImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `banner-${latestArticle.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download the banner image.",
        variant: "destructive"
      });
    }
  };

  const resetGeneration = () => {
    setGeneratedImageUrl(null);
    setGenerationStatus('');
  };

  // Show message if no articles exist
  if (!articleLoading && !latestArticle) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <AlertCircle className="w-5 h-5 mr-2 text-yellow-400" />
            No Articles Available
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <Image className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-300 mb-2">
            No articles found in your queue for banner generation.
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
          <CardTitle className="text-white flex items-center">
            <Sparkles className="w-5 h-5 mr-2" />
            Banner Preview Generator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {articleLoading ? (
            <div className="text-center py-4 text-gray-400">Loading latest article...</div>
          ) : (
            <>
              {/* Latest Article Info */}
              {latestArticle && (
                <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                  <h4 className="text-white font-medium mb-2">Latest Queued Article:</h4>
                  <p className="text-gray-300 font-semibold">{latestArticle.title}</p>
                  {latestArticle.excerpt && (
                    <p className="text-gray-400 text-sm mt-1 line-clamp-2">
                      {latestArticle.excerpt}
                    </p>
                  )}
                  <Badge className="mt-2 bg-blue-500/20 text-blue-300">
                    Status: {latestArticle.status}
                  </Badge>
                </div>
              )}

              {/* API Key Input */}
              <div>
                <Label className="text-white">OpenAI API Key</Label>
                <Input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="bg-white/10 border-white/20 text-white"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Your API key is used only for this generation and not stored.
                </p>
              </div>

              {/* Visual Settings Preview */}
              {visualDesignSettings && (
                <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                  <h4 className="text-white text-sm font-medium mb-2">Applied Visual Settings:</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-gray-400">Style:</span>
                      <span className="text-white ml-1">{visualDesignSettings.design_style}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Mood:</span>
                      <span className="text-white ml-1">{visualDesignSettings.visual_mood}</span>
                    </div>
                    {visualDesignSettings.brand_color_1 && (
                      <div className="col-span-2">
                        <span className="text-gray-400">Colors:</span>
                        <div className="flex items-center ml-1 gap-1">
                          {[visualDesignSettings.brand_color_1, visualDesignSettings.brand_color_2, visualDesignSettings.brand_color_3]
                            .filter(Boolean)
                            .map((color, index) => (
                              <div 
                                key={index}
                                className="w-4 h-4 rounded border border-white/20" 
                                style={{ backgroundColor: color }}
                              />
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Generated Prompt Preview */}
              {latestArticle && (
                <div className="bg-black/20 p-3 rounded-lg border border-white/10">
                  <h4 className="text-white text-sm font-medium mb-2">Generated DALL-E Prompt:</h4>
                  <p className="text-gray-300 text-xs font-mono leading-relaxed">
                    {createBannerPrompt(latestArticle)}
                  </p>
                </div>
              )}

              {/* Generation Controls */}
              <div className="flex gap-2">
                <Button
                  onClick={generateBanner}
                  disabled={isGenerating || !apiKey.trim() || !latestArticle}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Preview Banner
                    </>
                  )}
                </Button>
                
                {generatedImageUrl && (
                  <>
                    <Button
                      onClick={downloadBanner}
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10"
                      disabled={isGenerating}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      onClick={resetGeneration}
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10"
                      disabled={isGenerating}
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>

              {/* Status */}
              {generationStatus && (
                <div className="text-center text-gray-300 text-sm">
                  {generationStatus}
                </div>
              )}

              {/* Generated Image Preview */}
              {generatedImageUrl && (
                <div className="border border-white/20 rounded-lg overflow-hidden">
                  <img
                    src={generatedImageUrl}
                    alt="Generated banner"
                    className="w-full h-auto"
                    style={{ maxHeight: '400px', objectFit: 'contain' }}
                  />
                </div>
              )}

              {!generatedImageUrl && !isGenerating && (
                <div className="border border-dashed border-white/20 rounded-lg p-8 text-center">
                  <Image className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-400">
                    Generated banner will appear here
                  </p>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BannerPreviewWindow;
