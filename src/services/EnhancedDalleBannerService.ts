
import { UserBannerSettings } from '@/hooks/useBannerSettings';
import { ArticleBanner, useArticleBanners } from '@/hooks/useArticleBanners';

interface ArticleData {
  id?: string;
  title: string;
  category: string;
  content: string;
  topic?: string;
}

export class EnhancedDalleBannerService {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  // Generate banner using user's stored settings
  async generateBannerWithUserSettings(
    articleData: ArticleData,
    userBannerSettings: UserBannerSettings,
    customPromptAdditions?: string
  ): Promise<{ imageUrl: string; bannerRecord: ArticleBanner } | null> {
    try {
      // Create the banner prompt based on user settings
      const bannerPrompt = this.createBannerPromptFromSettings(
        articleData,
        userBannerSettings,
        customPromptAdditions
      );

      console.log('Generated banner prompt:', bannerPrompt);

      // Call DALL-E API
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt: bannerPrompt,
          n: 1,
          size: '1792x1024', // Good banner dimensions
          quality: 'high',
          output_format: 'png'
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`DALL-E API error: ${response.status} ${errorData}`);
      }

      const data = await response.json();
      const imageUrl = data.data[0].url;

      // Create banner record in database
      const { createArticleBanner } = useArticleBanners();
      const bannerRecord = await createArticleBanner(articleData.id || '', {
        banner_url: imageUrl,
        banner_prompt: bannerPrompt,
        ai_service_used: 'dalle',
        generation_settings: {
          model: 'gpt-image-1',
          size: '1792x1024',
          quality: 'high',
          user_settings: userBannerSettings
        },
        banner_width: 1792,
        banner_height: 1024,
        file_format: 'png',
        generation_status: 'completed',
        generation_started_at: new Date().toISOString(),
        generation_completed_at: new Date().toISOString()
      });

      return {
        imageUrl,
        bannerRecord: bannerRecord!
      };

    } catch (error) {
      console.error('Banner generation failed:', error);
      
      // Record the failure in database if we have an article ID
      if (articleData.id) {
        const { createArticleBanner } = useArticleBanners();
        await createArticleBanner(articleData.id, {
          generation_status: 'failed',
          error_message: error instanceof Error ? error.message : 'Unknown error',
          generation_started_at: new Date().toISOString(),
          ai_service_used: 'dalle'
        });
      }
      
      throw error;
    }
  }

  // Create a detailed banner prompt based on user settings
  private createBannerPromptFromSettings(
    articleData: ArticleData,
    settings: UserBannerSettings,
    customAdditions?: string
  ): string {
    let prompt = `Create a professional banner image for an article titled "${articleData.title}"`;

    // Add category context
    if (articleData.category) {
      prompt += ` in the ${articleData.category} category`;
    }

    // Add design style
    if (settings.design_style) {
      prompt += `. Use a ${settings.design_style} design style`;
    }

    // Add visual mood
    if (settings.visual_mood) {
      prompt += ` with a ${settings.visual_mood} mood`;
    }

    // Add banner style
    if (settings.banner_style) {
      prompt += `. Create ${settings.banner_style} visual elements`;
    }

    // Add color information
    const colors = [];
    if (settings.primary_brand_color) colors.push(settings.primary_brand_color);
    if (settings.secondary_brand_color) colors.push(settings.secondary_brand_color);
    if (settings.accent_color) colors.push(settings.accent_color);
    
    if (colors.length > 0) {
      prompt += `. Use these brand colors: ${colors.join(', ')}`;
    }

    // Add color intensity
    if (settings.color_intensity) {
      prompt += ` with ${settings.color_intensity} color intensity`;
    }

    // Add complexity level
    if (settings.complexity_level) {
      prompt += `. Keep the composition ${settings.complexity_level} in complexity`;
    }

    // Add preferred elements
    if (settings.preferred_elements && settings.preferred_elements.length > 0) {
      prompt += `. Include these visual elements: ${settings.preferred_elements.join(', ')}`;
    }

    // Add elements to avoid
    if (settings.avoid_elements && settings.avoid_elements.length > 0) {
      prompt += `. Avoid these elements: ${settings.avoid_elements.join(', ')}`;
    }

    // Add inspiration keywords
    if (settings.inspiration_keywords && settings.inspiration_keywords.length > 0) {
      prompt += `. Draw inspiration from: ${settings.inspiration_keywords.join(', ')}`;
    }

    // Add industry context
    if (settings.business_industry) {
      prompt += `. This is for the ${settings.business_industry} industry`;
    }

    // Add custom additions
    if (customAdditions) {
      prompt += `. ${customAdditions}`;
    }

    // Add technical requirements
    prompt += '. Create a horizontal banner suitable for article headers, with clean typography space and professional composition. No text overlays needed.';

    return prompt;
  }
}
