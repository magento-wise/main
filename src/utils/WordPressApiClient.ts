
import { toast } from '@/hooks/use-toast';

export interface WordPressApiConfig {
  baseURL: string;
  username: string;
  password: string;
}

export interface WordPressUser {
  id: number;
  name: string;
  username: string;
  email: string;
  roles: string[];
  capabilities: Record<string, boolean>;
}

export interface WordPressCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  count: number;
  parent: number;
}

export interface WordPressPost {
  id?: number;
  title: string;
  content: string;
  status: 'publish' | 'draft' | 'pending' | 'private';
  categories?: number[];
  tags?: number[];
  featured_media?: number;
  author?: number;
  excerpt?: string;
  meta?: Record<string, any>;
  date?: string;
  slug?: string;
}

export interface ConnectionValidationResult {
  success: boolean;
  wpVersion?: string;
  apiVersion?: string;
  userInfo?: WordPressUser;
  permissions?: string[];
  error?: string;
}

export class WordPressApiClient {
  private config: WordPressApiConfig;
  private authHeader: string;

  constructor(config: WordPressApiConfig) {
    this.config = config;
    this.authHeader = btoa(`${config.username}:${config.password}`);
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const url = `${this.config.baseURL.replace(/\/$/, '')}/wp-json/wp/v2${endpoint}`;
    
    const defaultHeaders = {
      'Authorization': `Basic ${this.authHeader}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    return response;
  }

  // Validate connection and get user info
  async validateConnection(): Promise<ConnectionValidationResult> {
    try {
      console.log('Validating WordPress connection...');

      // Test basic API connectivity
      const postsResponse = await this.makeRequest('/posts?per_page=1');
      if (!postsResponse.ok) {
        throw new Error(`API request failed: ${postsResponse.status}`);
      }

      // Test user authentication
      const userResponse = await this.makeRequest('/users/me');
      if (!userResponse.ok) {
        throw new Error(`User authentication failed: ${userResponse.status}`);
      }

      const userInfo: WordPressUser = await userResponse.json();

      // Get site info
      const siteResponse = await fetch(`${this.config.baseURL.replace(/\/$/, '')}/wp-json/`, {
        headers: {
          'Authorization': `Basic ${this.authHeader}`,
        }
      });

      const siteData = siteResponse.ok ? await siteResponse.json() : {};

      return {
        success: true,
        wpVersion: siteData.name || 'WordPress Site',
        apiVersion: siteData.namespaces?.includes('wp/v2') ? 'wp/v2' : 'unknown',
        userInfo,
        permissions: userInfo.capabilities ? Object.keys(userInfo.capabilities).filter(cap => userInfo.capabilities[cap]) : []
      };

    } catch (error: any) {
      console.error('WordPress connection validation failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get WordPress users
  async getUsers(): Promise<WordPressUser[]> {
    try {
      const response = await this.makeRequest('/users');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.status}`);
      }

      const users = await response.json();
      return users.map((user: any) => ({
        id: user.id,
        name: user.name,
        username: user.slug,
        email: user.email || '',
        roles: user.roles || [],
        capabilities: user.capabilities || {}
      }));

    } catch (error) {
      console.error('Error fetching WordPress users:', error);
      return [];
    }
  }

  // Get WordPress categories
  async getCategories(): Promise<WordPressCategory[]> {
    try {
      const response = await this.makeRequest('/categories?per_page=100');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch categories: ${response.status}`);
      }

      const categories = await response.json();
      return categories.map((category: any) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        count: category.count,
        parent: category.parent
      }));

    } catch (error) {
      console.error('Error fetching WordPress categories:', error);
      return [];
    }
  }

  // Create a new post
  async createPost(postData: WordPressPost): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      console.log('Creating WordPress post:', postData);

      const response = await this.makeRequest('/posts', {
        method: 'POST',
        body: JSON.stringify({
          title: postData.title,
          content: postData.content,
          status: postData.status || 'publish',
          author: postData.author || 1,
          categories: postData.categories || [],
          tags: postData.tags || [],
          featured_media: postData.featured_media,
          excerpt: postData.excerpt,
          meta: postData.meta,
          date: postData.date,
          slug: postData.slug
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const publishedPost = await response.json();

      return {
        success: true,
        data: {
          id: publishedPost.id,
          link: publishedPost.link,
          title: publishedPost.title.rendered,
          status: publishedPost.status,
          date: publishedPost.date
        }
      };

    } catch (error: any) {
      console.error('Error creating WordPress post:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Update an existing post
  async updatePost(postId: number, postData: Partial<WordPressPost>): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      console.log('Updating WordPress post:', postId, postData);

      const response = await this.makeRequest(`/posts/${postId}`, {
        method: 'PUT',
        body: JSON.stringify(postData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const updatedPost = await response.json();

      return {
        success: true,
        data: {
          id: updatedPost.id,
          link: updatedPost.link,
          title: updatedPost.title.rendered,
          status: updatedPost.status,
          date: updatedPost.date
        }
      };

    } catch (error: any) {
      console.error('Error updating WordPress post:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Upload media file
  async uploadMedia(file: File, title?: string, alt?: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      console.log('Uploading media to WordPress:', file.name);

      const formData = new FormData();
      formData.append('file', file);
      if (title) formData.append('title', title);
      if (alt) formData.append('alt_text', alt);

      const response = await fetch(`${this.config.baseURL.replace(/\/$/, '')}/wp-json/wp/v2/media`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${this.authHeader}`,
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const mediaData = await response.json();

      return {
        success: true,
        data: {
          id: mediaData.id,
          url: mediaData.source_url,
          title: mediaData.title.rendered,
          alt: mediaData.alt_text
        }
      };

    } catch (error: any) {
      console.error('Error uploading media to WordPress:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get site health information
  async getSiteHealth(): Promise<{ latency: number; version?: string; accessible: boolean }> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(`${this.config.baseURL.replace(/\/$/, '')}/wp-json/`, {
        headers: {
          'Authorization': `Basic ${this.authHeader}`,
        }
      });

      const latency = Date.now() - startTime;
      
      if (!response.ok) {
        return { latency, accessible: false };
      }

      const siteData = await response.json();
      
      return {
        latency,
        accessible: true,
        version: siteData.name
      };

    } catch (error) {
      return {
        latency: Date.now() - startTime,
        accessible: false
      };
    }
  }
}

// Factory function to create WordPress API client from customer data
export const createWordPressClient = (
  wordpressUrl: string,
  username: string,
  password: string
): WordPressApiClient => {
  return new WordPressApiClient({
    baseURL: wordpressUrl,
    username,
    password
  });
};
