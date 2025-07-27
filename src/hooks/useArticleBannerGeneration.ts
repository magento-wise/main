
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { generateArticleBannerPrompt } from '@/components/prompt-center/utils/visualPromptGenerator';
import { showErrorToast, showSuccessToast, showCopyableError } from '@/utils/toastUtils';

interface UseArticleBannerGenerationOptions {
  onSuccess?: (articleId: string, bannerUrl: string) => void;
  onRefresh?: () => void; // Added for data refetching
}

export const useArticleBannerGeneration = (options: UseArticleBannerGenerationOptions = {}) => {
  const { user } = useAuth();
  const [generatingArticles, setGeneratingArticles] = useState<Set<string>>(new Set());

  const generateBannerForArticle = async (articleId: string, articleTitle: string) => {
    if (!user) {
      showErrorToast(
        "Authentication Required",
        "Please log in to generate banners."
      );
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
        showErrorToast(
          "Customer Data Required",
          "Customer profile not found."
        );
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
      console.log('🔍 Calling auto-banner-generation with:', {
        articleId: articleId,
        customerId: customer.id,
        userId: user.id
      });
      
      const { data, error } = await supabase.functions.invoke('auto-banner-generation', {
        body: {
          articleId: articleId,
          customerId: customer.id,
          userId: user.id
        }
      });

      console.log('🔍 Banner generation response:', { data, error });

      if (error) {
        console.error('Banner generation error details:', error);
        throw new Error(`Banner generation failed: ${error.message}`);
      }

      if (!data) {
        console.error('Banner generation response is empty');
        throw new Error('Banner generation failed: No response from server');
      }
      
      if (!data.success) {
        console.error('Banner generation response:', data);
        throw new Error(data.error || 'Banner generation failed');
      }

      // Handle queued response (rate limit)
      if (data.queued) {
        showSuccessToast(
          "Banner Generation Queued",
          "Your banner is queued due to rate limits and will be generated shortly."
        );
        options.onSuccess?.(articleId, ''); // Empty URL since it's queued
        return;
      }

      const imageUrl = data.bannerUrl;

      showSuccessToast(
        "Banner Generated",
        `Article banner has been generated successfully`
      );

      // Update the article's featured_image_url field so WorkflowStageCard displays the banner
      try {
        console.log('Updating article featured_image_url:', { articleId, imageUrl });
        
        const { error: updateError } = await supabase
          .from('articles')
          .update({ featured_image_url: imageUrl })
          .eq('id', articleId);

        if (updateError) {
          console.error('Failed to update article featured_image_url:', updateError);
        } else {
          console.log('Successfully updated article featured_image_url:', imageUrl);
          
          // Also update the banner_id to ensure proper linking
          const { data: bannerRecord } = await supabase
            .from('article_banners')
            .select('id')
            .eq('article_id', articleId)
            .eq('generation_status', 'completed')
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
            
          if (bannerRecord) {
            await supabase
              .from('articles')
              .update({ banner_id: bannerRecord.id })
              .eq('id', articleId);
            console.log('Updated article banner_id:', bannerRecord.id);
          }
        }
      } catch (updateErr) {
        console.error('Error updating article featured_image_url:', updateErr);
      }

      // Wait a moment for the database to be updated, then call success callback
      setTimeout(() => {
        options.onSuccess?.(articleId, imageUrl);
        
        // Force a refetch of the articles data to show the banner immediately
        if (options.onRefresh) {
          console.log('Triggering data refresh to show new banner');
          options.onRefresh();
        }
      }, 1000);

    } catch (error) {
      console.error('Banner generation failed:', error);
      showCopyableError(error, "Banner Generation");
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
