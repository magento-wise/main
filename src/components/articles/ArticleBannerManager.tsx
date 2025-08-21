import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Image, Download, Trash2 } from 'lucide-react';
import { useArticleBanners } from '@/hooks/useArticleBanners';
import { useBannerSettings } from '@/hooks/useBannerSettings';
import { EnhancedDalleBannerService } from '@/services/EnhancedDalleBannerService';
import { toast } from '@/hooks/use-toast';

interface ArticleBannerManagerProps {
  articleId: string;
  articleTitle: string;
  articleCategory?: string;
  articleContent?: string;
  articleExcerpt?: string;
  openaiApiKey?: string;
  customerId: string;
}

const ArticleBannerManager: React.FC<ArticleBannerManagerProps> = ({
  articleId,
  articleTitle,
  articleCategory,
  articleContent,
  articleExcerpt,
  openaiApiKey,
  customerId
}) => {
  const bannerSettings = (useBannerSettings(customerId) as any)?.settings || {};
  const { getArticleBanner, hasArticleBanner } = useArticleBanners();
  const [banner, setBanner] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasBanner, setHasBanner] = useState(false);

  useEffect(() => {
    loadBanner();
    checkBannerExists();
  }, [articleId]);

  const loadBanner = async () => {
    const bannerData = await getArticleBanner(articleId);
    setBanner(bannerData);
  };

  const checkBannerExists = async () => {
    const exists = await hasArticleBanner(articleId);
    setHasBanner(exists);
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
        description: "Please configure your OpenAI API key.",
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
        description: "Failed to generate article-specific banner",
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

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Image className="w-5 h-5 mr-2" />
            Article Banner
          </div>
          <Badge variant={hasBanner ? "default" : "secondary"}>
            {hasBanner ? "Generated" : "Not Generated"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {banner?.banner_url ? (
          <div className="space-y-3">
            <img
              src={banner.banner_url}
              alt={`Banner for ${articleTitle}`}
              className="w-full h-48 object-cover rounded-lg border"
            />
            <div className="flex gap-2">
              <Button
                onClick={downloadBanner}
                variant="outline"
                size="sm"
                className="flex-1"
              >
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
              <Button
                onClick={generateBanner}
                disabled={isGenerating}
                size="sm"
                className="flex-1"
              >
                <Sparkles className="w-4 h-4 mr-1" />
                {isGenerating ? 'Regenerating...' : 'Regenerate'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <Image className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 mb-4">
              No banner generated for this article yet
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