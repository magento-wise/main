import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { generateArticleBannerPrompt } from '@/components/prompt-center/utils/visualPromptGenerator';

interface UseArticleBannerGenerationOptions {
  onSuccess?: (articleId: string, bannerUrl: string) => void;
}

export const useArticleBannerGeneration = (options: UseArticleBannerGenerationOptions = {}) => {
  const { user } = useAuth();
  const [generatingArticles, setGeneratingArticles] = useState<Set<string>>(new Set());

  const generateBannerForArticle = async (articleId: string, articleTitle: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to generate banners.",
        variant: "destructive"
      });
      return;
    }

    // Add to generating set
    setGeneratingArticles(prev => new Set([...prev, articleId]));

    try {
      // Get customer data to check plan type
      const { data: customer } = await supabase
        .from('customers')
        .select('id, strategy_settings, full_name, company, plan')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        toast({
          title: "Customer Data Required",
          description: "Customer profile not found.",
          variant: "destructive"
        });
        return;
      }

      // Generate prompt using the visual prompt generator
      const prompt = generateArticleBannerPrompt({
        full_name: customer.full_name,
        company: customer.company,
        strategy_settings: customer.strategy_settings as any
      }, articleTitle);

      console.log('Generated prompt for article:', articleTitle, prompt);

      // Call the banner generation edge function
      const { data, error } = await supabase.functions.invoke('generate-banner', {
        body: {
          prompt: prompt,
          articleId: articleId,
          customerId: customer.id,
          userId: user.id
        }
      });

      if (error) {
        throw new Error(`Banner generation failed: ${error.message}`);
      }

      if (!data.success) {
        throw new Error(data.error || 'Banner generation failed');
      }

      const imageUrl = data.bannerUrl;

      toast({
        title: "Banner Generated",
        description: `Banner created for "${articleTitle}"`,
      });

      options.onSuccess?.(articleId, imageUrl);

    } catch (error) {
      console.error('Banner generation failed:', error);
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate banner. Please try again.",
        variant: "destructive"
      });
    } finally {
      // Remove from generating set
      setGeneratingArticles(prev => {
        const newSet = new Set(prev);
        newSet.delete(articleId);
        return newSet;
      });
    }
  };

  return {
    generateBannerForArticle,
    generatingArticles
  };
};