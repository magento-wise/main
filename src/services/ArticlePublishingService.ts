import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface WordPressIntegration {
  id: string;
  user_id: string;
  wp_url: string;
  wp_username: string;
  wp_password: string;
  status: 'active' | 'auth_error' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Article {
  id: string;
  title: string;
  content: string;
  featured_image_url?: string | null;
  status: string;
  wordpress_post_id?: number | null;
  customer_id: string;
  created_at: string;
}

export interface PublishingResult {
  success: boolean;
  wordpressPostId?: number;
  error?: string;
  status?: string;
}

export class ArticlePublishingService {
  /**
   * Publish an article to WordPress
   */
  static async publishArticle(articleId: string, userId: string): Promise<PublishingResult> {
    try {
      console.log(`🚀 Starting publication for article ${articleId}`);

      // 1. Fetch article data
      const article = await this.getArticleData(articleId);
      if (!article) {
        throw new Error('Article not found');
      }

      // 2. Fetch WordPress integration
      const wpIntegration = await this.getWordPressIntegration(userId);
      if (!wpIntegration) {
        throw new Error('WordPress integration not configured');
      }

      if (wpIntegration.status === 'auth_error') {
        throw new Error('WordPress authentication error - please check credentials');
      }

      // 3. Publish to WordPress
      const wpResult = await this.publishToWordPress(article, wpIntegration);

      if (wpResult.success) {
        // 4. Update article status in database
        await this.updateArticleStatus(articleId, 'published', wpResult.wordpressPostId);
        
        console.log(`✅ Article ${articleId} published successfully to WordPress`);
        
        return {
          success: true,
          wordpressPostId: wpResult.wordpressPostId,
          status: 'published'
        };
      } else {
        // Handle WordPress API errors
        if (wpResult.status === 401) {
          await this.updateWordPressIntegrationStatus(userId, 'auth_error');
          throw new Error('WordPress authentication failed - credentials updated');
        }
        
        throw new Error(wpResult.error || 'WordPress publishing failed');
      }

    } catch (error) {
      console.error(`❌ Article publishing failed for ${articleId}:`, error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown publishing error'
      };
    }
  }

  /**
   * Fetch article data from database
   */
  private static async getArticleData(articleId: string): Promise<Article | null> {
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .eq('id', articleId)
      .single();

    if (error) {
      console.error('Error fetching article:', error);
      return null;
    }

    return data as Article;
  }

  /**
   * Fetch WordPress integration data
   */
  private static async getWordPressIntegration(userId: string): Promise<WordPressIntegration | null> {
    const { data, error } = await supabase
      .from('wordpress_integrations')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();

    if (error) {
      console.error('Error fetching WordPress integration:', error);
      return null;
    }

    return data as WordPressIntegration;
  }

  /**
   * Publish article to WordPress via REST API
   */
  private static async publishToWordPress(
    article: Article, 
    wpIntegration: WordPressIntegration
  ): Promise<{ success: boolean; wordpressPostId?: number; error?: string; status?: number }> {
    try {
      const apiUrl = `${wpIntegration.wp_url}/wp-json/wp/v2/posts`;
      
      // Prepare request body
      const requestBody = {
        title: article.title,
        content: article.content,
        status: 'publish'
      };

      // Add featured image if available
      if (article.featured_image_url) {
        // Note: In a real implementation, you'd need to upload the image first
        // and get the WordPress media ID, then include it in the post
        console.log('Featured image available but not yet implemented');
      }

      console.log(`📤 Publishing to WordPress: ${apiUrl}`);

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${btoa(`${wpIntegration.wp_username}:${wpIntegration.wp_password}`)}`
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`WordPress API error (${response.status}):`, errorText);
        
        return {
          success: false,
          error: `WordPress API error: ${response.status} ${response.statusText}`,
          status: response.status
        };
      }

      const wpPost = await response.json();
      console.log('WordPress response:', wpPost);

      return {
        success: true,
        wordpressPostId: wpPost.id
      };

    } catch (error) {
      console.error('WordPress publishing error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'WordPress publishing failed'
      };
    }
  }

  /**
   * Update article status in database
   */
  private static async updateArticleStatus(
    articleId: string, 
    status: string, 
    wordpressPostId?: number
  ): Promise<void> {
    const updateData: any = {
      status,
      published_at: new Date().toISOString()
    };

    if (wordpressPostId) {
      updateData.wordpress_post_id = wordpressPostId;
    }

    const { error } = await supabase
      .from('articles')
      .update(updateData)
      .eq('id', articleId);

    if (error) {
      console.error('Error updating article status:', error);
      throw error;
    }
  }

  /**
   * Update WordPress integration status
   */
  private static async updateWordPressIntegrationStatus(
    userId: string, 
    status: string
  ): Promise<void> {
    const { error } = await supabase
      .from('wordpress_integrations')
      .update({ 
        status,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    if (error) {
      console.error('Error updating WordPress integration status:', error);
      throw error;
    }
  }

  /**
   * Bulk publish multiple articles
   */
  static async bulkPublishArticles(articleIds: string[], userId: string): Promise<{
    success: boolean;
    published: number;
    failed: number;
    errors: string[];
  }> {
    const results = {
      success: true,
      published: 0,
      failed: 0,
      errors: [] as string[]
    };

    console.log(`🚀 Starting bulk publish for ${articleIds.length} articles`);

    for (const articleId of articleIds) {
      try {
        const result = await this.publishArticle(articleId, userId);
        
        if (result.success) {
          results.published++;
        } else {
          results.failed++;
          results.errors.push(`Article ${articleId}: ${result.error}`);
        }
      } catch (error) {
        results.failed++;
        results.errors.push(`Article ${articleId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    if (results.failed > 0) {
      results.success = false;
    }

    console.log(`📊 Bulk publish completed: ${results.published} published, ${results.failed} failed`);

    return results;
  }
} 