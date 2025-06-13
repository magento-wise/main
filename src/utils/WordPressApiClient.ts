import { toast } from '@/hooks/use-toast';

export interface WordPressApiConfig {
  baseURL: string;
  username: string;
  password: string;
  timeout?: number;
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
    this.config = {
      ...config,
      timeout: config.timeout || 10000
    };
    this.authHeader = btoa(`${config.username}:${config.password}`);
  }

  private getAuthHeaders() {
    return {
      'Authorization': `Basic ${this.authHeader}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const url = `${this.config.baseURL.replace(/\/$/, '')}/wp-json/wp/v2${endpoint}`;
    
    const requestOptions: RequestInit = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
      mode: 'cors',
      credentials: 'omit'
    };

    // Add timeout support
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
    requestOptions.signal = controller.signal;

    try {
      const response = await fetch(url, requestOptions);
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request timeout - WordPress site may be slow or unreachable');
      }
      throw error;
    }
  }

  // Enhanced validation following the Basic Auth plugin documentation
  async validateConnection(): Promise<ConnectionValidationResult> {
    try {
      console.log('Starting WordPress connection validation...');
      
      // Step 1: Test basic authentication against wp-json endpoint (as per plugin docs)
      console.log('Testing Basic Authentication...');
      const baseUrl = this.config.baseURL.replace(/\/$/, '');
      const authTestResponse = await fetch(`${baseUrl}/wp-json/`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
        mode: 'cors',
        credentials: 'omit'
      });

      if (!authTestResponse.ok) {
        if (authTestResponse.status === 401) {
          throw new Error('Authentication failed: Invalid username or password');
        } else if (authTestResponse.status === 403) {
          throw new Error('Authentication failed: Access forbidden - check user permissions');
        } else {
          throw new Error(`WordPress API error: HTTP ${authTestResponse.status}`);
        }
      }

      const apiInfo = await authTestResponse.json();
      console.log('Basic authentication successful, API info:', apiInfo);

      // Step 2: Test user endpoint to get user information
      console.log('Testing user endpoint...');
      const userResponse = await this.makeRequest('/users/me', {
        method: 'GET'
      });

      if (!userResponse.ok) {
        if (userResponse.status === 401) {
          throw new Error('User authentication failed: Check Basic Auth plugin installation');
        } else if (userResponse.status === 403) {
          throw new Error('User access forbidden: User may not have sufficient permissions');
        } else {
          throw new Error(`User endpoint error: HTTP ${userResponse.status}`);
        }
      }

      const userInfo: WordPressUser = await userResponse.json();
      console.log('User authentication successful:', userInfo);

      return {
        success: true,
        wpVersion: apiInfo.name || 'WordPress Site',
        apiVersion: apiInfo.namespaces?.includes('wp/v2') ? 'wp/v2' : 'unknown',
        userInfo,
        permissions: userInfo.capabilities ? Object.keys(userInfo.capabilities).filter(cap => userInfo.capabilities[cap]) : []
      };

    } catch (error: any) {
      console.error('WordPress connection validation failed:', error);
      
      // Enhanced error messages based on common issues
      let errorMessage = error.message;
      
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        errorMessage = 'Connection failed: Unable to reach WordPress site. Please verify the URL is correct and the site is accessible.';
      } else if (error.message.includes('TypeError: Failed to fetch')) {
        errorMessage = 'Connection blocked: This appears to be a network or CORS configuration issue. Ensure your WordPress site allows cross-origin requests.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Connection timeout: WordPress site is not responding within the expected time.';
      } else if (error.message.includes('401') || error.message.includes('Authentication failed')) {
        errorMessage = 'Authentication failed: Please verify your username and password, and ensure the JSON Basic Authentication plugin is installed and activated.';
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  // Get WordPress users with improved error handling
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

  // Get WordPress categories with improved error handling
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

  // Create a new post with improved error handling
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
        const errorData = await response.json().catch(() => ({}));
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
        const errorData = await response.json().catch(() => ({}));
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

  // Upload media file with improved CORS handling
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
          'Authorization': `Basic ${this.authHeader}`
        },
        body: formData,
        mode: 'cors',
        credentials: 'omit'
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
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

  // Get site health information with improved error handling
  async getSiteHealth(): Promise<{ latency: number; version?: string; accessible: boolean }> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(`${this.config.baseURL.replace(/\/$/, '')}/wp-json/`, {
        headers: this.getAuthHeaders(),
        mode: 'cors',
        credentials: 'omit'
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
    password,
    timeout: 15000
  });
};
