import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Sparkles, Image, Download, Eye, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useBannerSettings } from '@/hooks/useBannerSettings';
import { useArticleBanners } from '@/hooks/useArticleBanners';
import { EnhancedDalleBannerService } from '@/services/EnhancedDalleBannerService';
import { generateArticleBannerPrompt } from '@/components/prompt-center/utils/visualPromptGenerator';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ArticleBannerPreviewProps {
  articleId: string;
  articleTitle: string;
  articleSummary: string;
  channelName?: string;
  onBannerGenerated?: (bannerUrl: string) => void;
}

const ArticleBannerPreview: React.FC<ArticleBannerPreviewProps> = ({
  articleId,
  articleTitle,
  articleSummary,
  channelName,
  onBannerGenerated
}) => {
  const { user } = useAuth();
  const { bannerSettings } = useBannerSettings();
  const { getArticleBanner, hasArticleBanner } = useArticleBanners();
  
  const [wantsBanner, setWantsBanner] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedBanner, setGeneratedBanner] = useState<any>(null);
  const [previewPrompt, setPreviewPrompt] = useState('');

  useEffect(() => {
    if (bannerSettings && user) {
      // Generate preview prompt based on user settings
      const prompt = generateArticleBannerPrompt(user, articleTitle);
      setPreviewPrompt(prompt);
    }
  }, [bannerSettings, user, articleTitle]);

  useEffect(() => {
    // Check if banner already exists
    checkExistingBanner();
  }, [articleId]);

  const checkExistingBanner = async () => {
    try {
      const exists = await hasArticleBanner(articleId);
      if (exists) {
        const banner = await getArticleBanner(articleId);
        setGeneratedBanner(banner);
      }
    } catch (error) {
      console.error('Error checking existing banner:', error);
    }
  };

  const generateBanner = async () => {
    if (!bannerSettings || !user) {
      toast({
        title: "Settings Required",
        description: "Please configure your banner settings first.",
        variant: "destructive"
      });
      return;
    }

    // Check if user has OpenAI API key
    const { data: apiKeys } = await supabase
      .from('user_api_keys')
      .select('api_key')
      .eq('user_id', user.id)
      .eq('api_provider', 'openai')
      .eq('is_active', true)
      .single();

    if (!apiKeys?.api_key) {
      toast({
        title: "API Key Required",
        description: "Please configure your OpenAI API key in settings.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      const service = new EnhancedDalleBannerService(apiKeys.api_key);
      
      const articleData = {
        id: articleId,
        title: articleTitle,
        category: 'general',
        content: articleSummary,
        excerpt: articleSummary
      };

      const result = await service.generateBannerWithUserSettings(
        articleData,
        bannerSettings
      );

      if (result) {
        setGeneratedBanner(result.bannerRecord);
        onBannerGenerated?.(result.bannerRecord.banner_url);
        toast({
          title: "Banner Generated",
          description: `Created banner for "${articleTitle}"`,
        });
      }
    } catch (error) {
      console.error('Banner generation failed:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate banner. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadBanner = async () => {
    if (!generatedBanner?.banner_url) return;

    try {
      const response = await fetch(generatedBanner.banner_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `banner-${articleTitle.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download banner",
        variant: "destructive"
      });
    }
  };

  if (!wantsBanner) {
    return (
      <div className="bg-white/5 rounded-lg p-4 border border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image className="w-5 h-5 text-gray-400" />
            <span className="text-gray-400 text-sm">No banner requested</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setWantsBanner(true)}
            className="text-blue-400 hover:text-blue-300"
          >
            Add Banner
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-white text-sm flex items-center">
            <Sparkles className="w-4 h-4 mr-2 text-blue-400" />
            Article Banner
          </CardTitle>
          <div className="flex items-center gap-2">
            <Label htmlFor="wants-banner" className="text-xs text-gray-400">
              Generate Banner
            </Label>
            <Switch
              id="wants-banner"
              checked={wantsBanner}
              onCheckedChange={setWantsBanner}
              className="data-[state=checked]:bg-blue-600"
            />
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {generatedBanner ? (
          <div className="space-y-3">
            <img
              src={generatedBanner.banner_url}
              alt={`Banner for ${articleTitle}`}
              className="w-full h-24 object-cover rounded-lg border border-white/20"
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={downloadBanner}
                className="flex-1 border-white/20 text-white hover:bg-white/10"
              >
                <Download className="w-3 h-3 mr-1" />
                Download
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={generateBanner}
                disabled={isGenerating}
                className="flex-1 border-white/20 text-white hover:bg-white/10"
              >
                <Sparkles className="w-3 h-3 mr-1" />
                Regenerate
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {!bannerSettings ? (
              /* Missing Banner Settings */
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Settings className="w-5 h-5 text-red-400" />
                  <span className="text-red-400 font-semibold">Banner Settings Missing</span>
                </div>
                <p className="text-gray-300 text-sm mb-3">
                  Configure your banner preferences to generate AI banners for articles.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-red-400/50 text-red-400 hover:bg-red-500/10"
                  onClick={() => window.location.href = '/banner-settings'}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Go to Banner Settings
                </Button>
              </div>
            ) : (
              /* Banner Preview */
              <>
                <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-lg p-4 border border-white/10">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-blue-600/30 rounded-full flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">AI Banner Preview</p>
                      <p className="text-gray-400 text-xs">Based on your settings</p>
                    </div>
                  </div>
                  
                  <div className="bg-black/20 rounded p-2 mb-3">
                    <p className="text-gray-300 text-xs font-mono leading-relaxed">
                      {previewPrompt.length > 120 
                        ? `${previewPrompt.substring(0, 120)}...`
                        : previewPrompt
                      }
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Badge variant="outline" className="border-blue-400/50 text-blue-400">
                      {bannerSettings?.design_style || 'Professional'}
                    </Badge>
                    {bannerSettings?.primary_brand_color && (
                      <div className="flex items-center gap-1">
                        <div 
                          className="w-3 h-3 rounded border border-white/20" 
                          style={{ backgroundColor: bannerSettings.primary_brand_color }}
                        />
                        <span>Brand Color</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <Button
                  onClick={generateBanner}
                  disabled={isGenerating}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  size="sm"
                >
                  {isGenerating ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                      Generating Banner...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Banner
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ArticleBannerPreview;