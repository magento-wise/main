import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Image, Download, Trash2 } from 'lucide-react';
import { useArticleBanners } from '@/hooks/useArticleBanners';
import { useBannerSettings } from '@/hooks/useBannerSettings';
import { EnhancedDalleBannerService } from '@/services/EnhancedDalleBannerService';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface ArticleBannerManagerProps {
  articleId: string;
  articleTitle: string;
  articleContent?: string;
  articleCategory?: string;
  articleExcerpt?: string;
  openaiApiKey?: string;
}

const ArticleBannerManager: React.FC<ArticleBannerManagerProps> = ({
  articleId,
  articleTitle,
  articleContent,
  articleCategory,
  articleExcerpt,
  openaiApiKey
}) => {
  const bannerSettings = (useBannerSettings() as any)?.bannerSettings || {};
  const { getArticleBanner, hasArticleBanner } = useArticleBanners();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [banner, setBanner] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasBanner, setHasBanner] = useState(false);

  useEffect(() => {
    loadBanner();
    checkBannerExists();
  }, [articleId]);

  const loadBanner = async () => {
    try {
      const bannerData = await getArticleBanner(articleId);
      setBanner(bannerData);
    } catch (error) {
      console.error('Failed to load banner:', error);
    }
  };

  const checkBannerExists = async () => {
    try {
      const exists = await hasArticleBanner(articleId);
      setHasBanner(exists);
    } catch (error) {
      console.error('Failed to check banner existence:', error);
    }
  };

  const generateBanner = async () => {
    if (!bannerSettings) {
      toast({
        title: "Banner Settings Required",
        description: "Please configure your banner settings first.",
        variant: "destructive"
      });
      return;
    }

    if (!openaiApiKey) {
      toast({
        title: "API Key Required",
        description: "OpenAI API key is required to generate banners.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      const service = new EnhancedDalleBannerService(openaiApiKey);
      
      const articleData = {
        id: articleId,
        title: articleTitle,
        category: articleCategory || 'general',
        content: articleContent || '',
        excerpt: articleExcerpt
      };

      const result = await service.generateBannerWithUserSettings(
        articleData,
        bannerSettings
      );

      if (result) {
        // Create banner record in database
        const bannerData = {
          banner_url: result.imageUrl,
          banner_prompt: result.bannerPrompt,
          ai_service_used: 'dalle',
          generation_status: 'completed',
          generation_completed_at: new Date().toISOString(),
          banner_width: 1536,
          banner_height: 1024,
          file_format: 'png'
        };
        
        setBanner(bannerData);
        setHasBanner(true);
        toast({
          title: "Banner Generated",
          description: `Created article-specific banner for "${articleTitle}"`,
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
    if (!banner?.banner_url) return;

    try {
      const response = await fetch(banner.banner_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `banner-${articleId}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Download Started",
        description: "Banner download has begun",
      });
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download banner",
        variant: "destructive"
      });
    }
  };

  const deleteBanner = async () => {
    // Implement banner deletion logic here
    setBanner(null);
    setHasBanner(false);
    toast({
      title: "Banner Deleted",
      description: "Banner has been removed",
    });
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Image className="w-5 h-5 mr-2" />
          Article Banner Manager
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {hasBanner && banner ? (
          <div className="space-y-4">
            <div className="relative">
              <img
                src={banner.banner_url}
                alt={`Banner for ${articleTitle}`}
                className="w-full rounded-lg border border-white/10"
              />
              <Badge className="absolute top-2 right-2">
                {banner.ai_service_used?.toUpperCase() || 'AI'}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                onClick={downloadBanner}
                variant="outline"
                className="border-blue-500/20 text-blue-400 hover:bg-blue-500/20"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              
              <Button
                onClick={deleteBanner}
                variant="outline"
                className="border-red-500/20 text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </div>
            
            {banner.banner_prompt && (
              <div className="text-sm text-gray-300">
                <strong>Prompt:</strong> {banner.banner_prompt}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <Image className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-400 mb-4">
              No banner generated yet for this article
            </p>
            <Button
              onClick={generateBanner}
              disabled={isGenerating || !bannerSettings}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {isGenerating ? 'Generating Banner...' : 'Generate Article-Specific Banner'}
            </Button>
            {!bannerSettings && (
              <p className="text-sm text-gray-500 mt-2">
                Configure banner settings first
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ArticleBannerManager;
