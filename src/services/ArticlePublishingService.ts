import { supabase } from '@/integrations/supabase/client';

export interface PublishingResult {
  success: boolean;
  wordpressPostId?: number;
  error?: string;
  status?: string;
}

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

      // 3. Check rate limiting
      const rateLimitExceeded = await this.checkRateLimit(userId);
      if (rateLimitExceeded) {
        throw new Error('Rate limit exceeded: Maximum 3 publishing attempts per minute');
      }

      // 4. Publish to WordPress via edge function
      const wpResult = await this.publishToWordPress(articleId, userId);

      if (wpResult.success) {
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
   * Bulk publish multiple articles
   */
  static async bulkPublishArticles(articleIds: string[], userId: string): Promise<PublishingResult[]> {
    const results: PublishingResult[] = [];
    
    for (const articleId of articleIds) {
      try {
        const result = await this.publishArticle(articleId, userId);
        results.push(result);
        
        // Add small delay between requests to avoid overwhelming the API
        if (articleIds.length > 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        results.push({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    
    return results;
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

    return data;
  }

  /**
   * Fetch WordPress integration data from customers table
   */
  private static async getWordPressIntegration(userId: string): Promise<WordPressIntegration | null> {
    console.log(`🔍 Fetching WordPress integration for user: ${userId}`);
    
    const { data: customer, error } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password, automation_status')
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error('Error fetching WordPress integration:', error);
      return null;
    }

    console.log(`📋 Customer data found:`, customer);

    if (!customer || !customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
      console.error('❌ Missing WordPress credentials in customer data:', {
        hasUrl: !!customer?.wordpress_url,
        hasUsername: !!customer?.wordpress_username,
        hasPassword: !!customer?.wordpress_password
      });
      return null;
    }

    // Create WordPress integration object from customer data
    const wpIntegration = {
      id: 'customer-integration',
      user_id: userId,
      wp_url: customer.wordpress_url,
      wp_username: customer.wordpress_username,
      wp_password: customer.wordpress_password,
      status: (customer.automation_status === 'active' ? 'active' : 'inactive') as 'active' | 'auth_error' | 'inactive',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    console.log(`✅ WordPress integration created:`, {
      url: wpIntegration.wp_url,
      username: wpIntegration.wp_username,
      status: wpIntegration.status
    });

    return wpIntegration;
  }

  /**
   * Check rate limiting (3 attempts per minute per user)
   */
  private static async checkRateLimit(userId: string): Promise<boolean> {
    const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
    
    const { data, error } = await supabase
      .from('publishing_logs')
      .select('created_at')
      .eq('user_id', userId)
      .gte('created_at', oneMinuteAgo)
      .order('created_at', { ascending: false })
      .limit(3);

    if (error) {
      console.error('Error checking rate limit:', error);
      return false; // Allow publishing if we can't check rate limit
    }

    return data && data.length >= 3;
  }

  /**
   * Publish to WordPress via edge function
   */
  private static async publishToWordPress(articleId: string, userId: string): Promise<PublishingResult> {
    try {
      const { data, error } = await supabase.functions.invoke('publish-to-wordpress', {
        body: {
          articleId,
          userId
        }
      });

      if (error) {
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error calling WordPress publishing function:', error);
      throw error;
    }
  }

  /**
   * Update WordPress integration status in customers table
   */
  private static async updateWordPressIntegrationStatus(userId: string, status: 'active' | 'auth_error' | 'inactive'): Promise<void> {
    const automationStatus = status === 'active' ? 'active' : 'inactive';
    const { error } = await supabase
      .from('customers')
      .update({ automation_status: automationStatus })
      .eq('user_id', userId);

    if (error) {
      console.error('Error updating WordPress integration status:', error);
    }
  }

  /**
   * Log publishing activity
   */
  static async logPublishingActivity(logData: {
    user_id: string;
    article_id: string;
    action: string;
    wordpress_post_id?: number;
    details: string;
  }): Promise<void> {
    try {
      await supabase
        .from('publishing_logs')
        .insert({
          user_id: logData.user_id,
          article_id: logData.article_id,
          action: logData.action,
          wordpress_post_id: logData.wordpress_post_id,
          details: logData.details,
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Error logging publishing activity:', error);
    }
  }
} 