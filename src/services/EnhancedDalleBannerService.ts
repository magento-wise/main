
import { UserBannerSettings } from '@/hooks/useBannerSettings';
import { ArticleBanner, useArticleBanners } from '@/hooks/useArticleBanners';

interface ArticleData {
  id?: string;
  title: string;
  category: string;
  content: string;
  topic?: string;
  excerpt?: string;
}

export class EnhancedDalleBannerService {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  // Generate banner using user's stored settings with article-specific context
  async generateBannerWithUserSettings(
    articleData: ArticleData,
    userBannerSettings: UserBannerSettings,
    customPromptAdditions?: string
  ): Promise<{ imageUrl: string; bannerRecord: ArticleBanner } | null> {
    try {
      // Create the banner prompt based on user settings and specific article content
      const bannerPrompt = this.createArticleSpecificBannerPrompt(
        articleData,
        userBannerSettings,
        customPromptAdditions
      );

      console.log('Generated article-specific banner prompt:', bannerPrompt);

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
          size: '1792x1024',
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

      // Create banner record in database with article-specific metadata
      const { createArticleBanner } = useArticleBanners();
      const bannerRecord = await createArticleBanner(articleData.id || '', {
        banner_url: imageUrl,
        banner_prompt: bannerPrompt,
        ai_service_used: 'dalle',
        generation_settings: {
          model: 'gpt-image-1',
          size: '1792x1024',
          quality: 'high',
          user_settings: userBannerSettings,
          article_context: {
            title: articleData.title,
            category: articleData.category,
            topic: articleData.topic,
            content_length: articleData.content.length,
            excerpt: articleData.excerpt
          }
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
      console.error('Article-specific banner generation failed:', error);
      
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

  // Create a detailed banner prompt that's specifically tailored to the article content
  private createArticleSpecificBannerPrompt(
    articleData: ArticleData,
    settings: UserBannerSettings,
    customAdditions?: string
  ): string {
    let prompt = `Create a professional banner image specifically for an article titled "${articleData.title}"`;

    // Add article content context for better relevance
    if (articleData.excerpt) {
      prompt += ` with the following key message: "${articleData.excerpt.substring(0, 200)}..."`;
    } else if (articleData.content) {
      // Extract key themes from article content
      const contentPreview = articleData.content.substring(0, 300).replace(/[^\w\s]/gi, ' ');
      prompt += ` covering topics related to: ${contentPreview}...`;
    }

    // Add category context
    if (articleData.category) {
      prompt += ` in the ${articleData.category} category`;
    }

    // Add topic specificity
    if (articleData.topic) {
      prompt += ` focusing on ${articleData.topic}`;
    }

    // Add design style based on user settings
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

    // Add inspiration keywords that relate to the article
    if (settings.inspiration_keywords && settings.inspiration_keywords.length > 0) {
      prompt += `. Draw inspiration from: ${settings.inspiration_keywords.join(', ')} as they relate to the article topic`;
    }

    // Add industry context
    if (settings.business_industry) {
      prompt += `. This is for the ${settings.business_industry} industry`;
    }

    // Add custom additions
    if (customAdditions) {
      prompt += `. ${customAdditions}`;
    }

    // Add article-specific technical requirements
    prompt += `. Create a horizontal banner that visually represents the specific content and themes of this article about "${articleData.title}". The image should be immediately recognizable as relating to this particular article's subject matter. No text overlays needed.`;

    return prompt;
  }

  // Extract key themes from article content for better image relevance
  private extractKeyThemes(content: string): string[] {
    // Simple keyword extraction - in production, you might want to use more sophisticated NLP
    const words = content.toLowerCase()
      .replace(/[^\w\s]/gi, ' ')
      .split(/\s+/)
      .filter(word => word.length > 4);
    
    // Get most frequent words (simplified approach)
    const wordCount: { [key: string]: number } = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    return Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);
  }
}
