
import { supabase } from '@/integrations/supabase/client';
import { EnhancedDalleBannerService } from './EnhancedDalleBannerService';
import { toast } from '@/hooks/use-toast';

interface Article {
  id: string;
  title: string;
  content?: string;
  excerpt?: string;
  category?: string;
}

export class AutomaticBannerService {
  private static instance: AutomaticBannerService;
  
  static getInstance(): AutomaticBannerService {
    if (!AutomaticBannerService.instance) {
      AutomaticBannerService.instance = new AutomaticBannerService();
    }
    return AutomaticBannerService.instance;
  }

  async generateBannerForArticle(article: Article, userId: string): Promise<string | null> {
    try {
      console.log('Starting automatic banner generation for article:', article.title);

      // Get user's banner settings
      const { data: bannerSettings, error: settingsError } = await supabase
        .from('user_banner_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (settingsError) {
        console.error('Error fetching banner settings:', settingsError);
        return null;
      }

      if (!bannerSettings) {
        console.log('No banner settings found for user, skipping automatic generation');
        return null;
      }

      // Get OpenAI API key from customer settings
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('brand_settings')
        .eq('user_id', userId)
        .single();

      if (customerError) {
        console.error('Error fetching customer data:', customerError);
        return null;
      }

      const brandSettings = customer?.brand_settings as any;
      const openaiApiKey = brandSettings?.ai_integrations?.find(
        (integration: any) => integration.type === 'openai'
      )?.apiKey;

      if (!openaiApiKey) {
        console.log('No OpenAI API key found, skipping automatic banner generation');
        return null;
      }

      // Check if banner already exists
      const { data: existingBanner } = await supabase
        .from('article_banners')
        .select('id, banner_url')
        .eq('article_id', article.id)
        .eq('generation_status', 'completed')
        .maybeSingle();

      if (existingBanner) {
        console.log('Banner already exists for article:', article.id);
        return existingBanner.banner_url;
      }

      // Generate banner using Enhanced DALL-E service
      const dalleService = new EnhancedDalleBannerService(openaiApiKey);
      
      const articleData = {
        id: article.id,
        title: article.title,
        category: article.category || 'general',
        content: article.content || '',
        excerpt: article.excerpt
      };

      const result = await dalleService.generateBannerWithUserSettings(
        articleData,
        bannerSettings
      );

      if (result) {
        console.log('Banner generated successfully for article:', article.title);
        
        // Update article with banner URL
        await this.updateArticleBannerUrl(article.id, result.imageUrl);
        
        return result.imageUrl;
      }

      return null;
    } catch (error) {
      console.error('Automatic banner generation failed:', error);
      return null;
    }
  }

  private async updateArticleBannerUrl(articleId: string, bannerUrl: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ workflow_stage: 'banner_generated' })
        .eq('id', articleId);

      if (error) {
        console.error('Error updating article with banner URL:', error);
      } else {
        console.log('Article updated with banner URL:', articleId);
      }
    } catch (error) {
      console.error('Error updating article banner URL:', error);
    }
  }

  async generateBannerForExistingArticles(userId: string, limit: number = 10): Promise<number> {
    try {
      // First get the customer ID for this user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (customerError || !customer) {
        console.error('Error getting customer for user:', customerError);
        return 0;
      }

      // Get articles without banners (only published/approved articles) - using user_id
      const { data: articles, error } = await supabase
        .from('articles')
        .select('id, title, content, excerpt, status')
        .eq('user_id', customer.user_id)
        .in('status', ['published', 'approved', 'pending']) // Include articles that are ready for banners
        .is('featured_image_url', null)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      if (!articles || articles.length === 0) {
        console.log('No articles found without banners for customer:', customer.id);
        return 0;
      }

      console.log(`Found ${articles.length} articles without banners`);

      let successCount = 0;
      
      for (const article of articles) {
        const bannerUrl = await this.generateBannerForArticle(article, userId);
        if (bannerUrl) {
          successCount++;
        }
        
        // Add delay between generations to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

      return successCount;
    } catch (error) {
      console.error('Error generating banners for existing articles:', error);
      return 0;
    }
  }

  async checkAndGenerateMissingBanners(userId: string): Promise<void> {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('brand_settings')
        .eq('user_id', userId)
        .single();

      const brandSettings = customer?.brand_settings as any;
      const autoGenerateBanners = brandSettings?.auto_generate_banners !== false;

      if (!autoGenerateBanners) {
        console.log('Auto banner generation disabled for user:', userId);
        return;
      }

      await this.generateBannerForExistingArticles(userId, 5);
    } catch (error) {
      console.error('Error checking and generating missing banners:', error);
    }
  }
}

export const automaticBannerService = AutomaticBannerService.getInstance();
