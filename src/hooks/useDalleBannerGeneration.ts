
import { useState, useCallback } from 'react';
import { toast } from '@/hooks/use-toast';
import { DALLEBannerService, BannerGenerationError, bannerStates } from '@/services/DalleBannerService';

interface UseDalleBannerGenerationOptions {
  apiKey?: string;
  onGenerationComplete?: (imageUrl: string) => void;
  onGenerationError?: (error: string) => void;
}

interface DALLEBrandExtension {
  imageStyle: 'abstract' | 'geometric' | 'organic' | 'tech' | 'artistic';
  colorIntensity: 'subtle' | 'moderate' | 'vibrant';
  complexityLevel: 'simple' | 'moderate' | 'complex';
  preferredElements: string[];
  avoidElements: string[];
  inspirationKeywords: string[];
}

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

interface ArticleData {
  title: string;
  category: string;
  content: string;
  topic?: string;
}

export const useDalleBannerGeneration = (options: UseDalleBannerGenerationOptions = {}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState<string>('');
  const [usageCount, setUsageCount] = useState(0);

  const generateBanner = useCallback(async (
    articleData: ArticleData,
    brandSettings: BrandSettings,
    dalleExtension?: DALLEBrandExtension,
    customApiKey?: string
  ) => {
    if (!options.apiKey && !customApiKey) {
      toast({
        title: "API Key Required",
        description: "Please configure your OpenAI API key to generate banners.",
        variant: "destructive"
      });
      return null;
    }

    setIsGenerating(true);
    setGenerationStatus(bannerStates.queued);

    try {
      const service = new DALLEBannerService(customApiKey || options.apiKey!);
      
      setGenerationStatus(bannerStates.generating);
      
      const imageUrl = await service.generateBanner(articleData, brandSettings, dalleExtension);
      
      setGenerationStatus(bannerStates.processing);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setGeneratedImageUrl(imageUrl);
      setGenerationStatus(bannerStates.complete);
      setUsageCount(prev => prev + 1);
      
      toast({
        title: "Banner Generated Successfully",
        description: "Your custom featured image has been created and is ready to use."
      });

      options.onGenerationComplete?.(imageUrl);
      return imageUrl;

    } catch (error: any) {
      console.error('Banner generation failed:', error);
      setGenerationStatus(bannerStates.error);
      
      const errorMessage = error.message || 'Unknown error occurred';
      
      toast({
        title: "Banner Generation Failed",
        description: errorMessage,
        variant: "destructive"
      });

      options.onGenerationError?.(errorMessage);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, [options]);

  const resetGeneration = useCallback(() => {
    setGeneratedImageUrl(null);
    setGenerationStatus('');
    setIsGenerating(false);
  }, []);

  return {
    generateBanner,
    resetGeneration,
    isGenerating,
    generatedImageUrl,
    generationStatus,
    usageCount
  };
};

export default useDalleBannerGeneration;
