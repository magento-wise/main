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

      let apiKey = null;

      // Check if user is LTD (Lifetime Deal) user
      if (customer.plan === 'ltd') {
        // LTD users use their own API keys
        const { data: userApiKey } = await supabase
          .from('user_api_keys')
          .select('api_key')
          .eq('user_id', user.id)
          .eq('api_provider', 'openai')
          .eq('is_active', true)
          .single();

        if (!userApiKey?.api_key) {
          toast({
            title: "OpenAI API Key Required",
            description: "As an LTD user, please add your OpenAI API key in the AI Tools section.",
            variant: "destructive"
          });
          return;
        }
        apiKey = userApiKey.api_key;
      } else {
        // All other users use centralized API key
        const { data: ownerConfig } = await supabase
          .from('owner_config')
          .select('openai_api_key')
          .single();

        if (!ownerConfig?.openai_api_key) {
          toast({
            title: "Service Unavailable",
            description: "Banner generation service is temporarily unavailable. Please contact support.",
            variant: "destructive"
          });
          return;
        }
        apiKey = ownerConfig.openai_api_key;
      }


      // Generate prompt using the visual prompt generator
      const prompt = generateArticleBannerPrompt({
        full_name: customer.full_name,
        company: customer.company,
        strategy_settings: customer.strategy_settings as any
      }, articleTitle);

      console.log('Generated prompt for article:', articleTitle, prompt);

      // Get visual design settings for image format/quality
      const strategySettings = customer.strategy_settings as any;
      const visualDesign = strategySettings?.visualDesign;
      
      // Call OpenAI API
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt: prompt,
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
        throw new Error(`OpenAI API error: ${response.status} ${errorData}`);
      }

      const data = await response.json();
      const imageUrl = data.data[0].b64_json ? `data:image/png;base64,${data.data[0].b64_json}` : data.data[0].url;

      // Save banner to database
      const { error: bannerError } = await supabase
        .from('article_banners')
        .insert({
          article_id: articleId,
          customer_id: customer.id,
          user_id: user.id,
          banner_url: imageUrl,
          banner_prompt: prompt,
          ai_service_used: 'openai',
          generation_status: 'completed',
          generation_completed_at: new Date().toISOString(),
          generation_settings: {
            model: 'gpt-image-1',
            size: visualDesign?.image_format?.includes('Square') ? '1024x1024' : 
                  visualDesign?.image_format?.includes('Landscape') ? '1792x1024' : 
                  visualDesign?.image_format?.includes('Portrait') ? '1024x1792' : '1792x1024',
            quality: visualDesign?.image_quality?.toLowerCase() === 'hd' ? 'high' : 'auto'
          }
        });

      if (bannerError) {
        console.error('Error saving banner:', bannerError);
      }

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