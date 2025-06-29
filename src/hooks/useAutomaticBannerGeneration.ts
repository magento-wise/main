
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { automaticBannerService } from '@/services/AutomaticBannerService';
import { toast } from '@/hooks/use-toast';

export const useAutomaticBannerGeneration = () => {
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);

  // Check for missing banners on component mount
  useEffect(() => {
    if (user) {
      checkMissingBanners();
    }
  }, [user]);

  const checkMissingBanners = async () => {
    if (!user) return;
    
    try {
      await automaticBannerService.checkAndGenerateMissingBanners(user.id);
    } catch (error) {
      console.error('Error checking missing banners:', error);
    }
  };

  const generateBannersForExistingArticles = async (limit: number = 10) => {
    if (!user) return;

    setIsGenerating(true);
    try {
      const successCount = await automaticBannerService.generateBannerForExistingArticles(user.id, limit);
      
      if (successCount > 0) {
        toast({
          title: "Banners Generated",
          description: `Successfully generated ${successCount} banner(s) for your articles.`
        });
      } else {
        toast({
          title: "No Banners Generated",
          description: "No articles found that need banners, or generation failed.",
          variant: "destructive"
        });
      }
      
      return successCount;
    } catch (error) {
      console.error('Error generating banners:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate banners for articles.",
        variant: "destructive"
      });
      return 0;
    } finally {
      setIsGenerating(false);
    }
  };

  const generateBannerForArticle = async (article: any) => {
    if (!user) return null;

    try {
      const bannerUrl = await automaticBannerService.generateBannerForArticle(article, user.id);
      
      if (bannerUrl) {
        toast({
          title: "Banner Generated",
          description: `Banner created for "${article.title}"`
        });
      }
      
      return bannerUrl;
    } catch (error) {
      console.error('Error generating banner for article:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate banner for this article.",
        variant: "destructive"
      });
      return null;
    }
  };

  return {
    isGenerating,
    generateBannersForExistingArticles,
    generateBannerForArticle,
    checkMissingBanners
  };
};
