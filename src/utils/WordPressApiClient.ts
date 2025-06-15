interface WordPressApiConfig {
  baseURL: string;
  username: string;
  password: string;
  timeout?: number;
}

export interface WordPressPost {
  title: string;
  content: string;
  status: 'draft' | 'publish' | 'private' | 'pending';
  excerpt?: string;
  categories?: number[];
  tags?: number[];
  author?: number;
  featured_media?: number;
  meta?: Record<string, string>;
}

export interface ConnectionValidationResult {
  success: boolean;
  error?: string;
  errorType?: 'CORS_ERROR' | 'AUTH_ERROR' | 'CONNECTION_ERROR' | 'API_ERROR';
  solution?: string;
  userInfo?: any;
  wpVersion?: string;
  permissions?: string[];
}

export interface WordPressUser {
  id: number;
  name: string;
  username: string;
  email: string;
  roles: string[];
}

export interface WordPressCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  count: number;
}

export class WordPressApiClient {
  private config: WordPressApiConfig;
  
  constructor(config: WordPressApiConfig) {
    this.config = {
      ...config,
      timeout: config.timeout || 10000
    };
  }
  
  private getAuthHeaders() {
    const credentials = btoa(`${this.config.username}:${this.config.password}`);
    return {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }
  
  private async makeRequest(endpoint: string, options: RequestInit = {}) {
    const url = `${this.config.baseURL}/wp-json/wp/v2${endpoint}`;
    
    const requestOptions: RequestInit = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers
      },
      mode: 'cors',
      credentials: 'include'
    };
    
    // Handle preflight for POST/PUT requests
    if (options.method && ['POST', 'PUT', 'DELETE'].includes(options.method)) {
      try {
        await fetch(url, {
          method: 'OPTIONS',
          headers: {
            'Access-Control-Request-Method': options.method,
            'Access-Control-Request-Headers': 'Authorization, Content-Type, Accept'
          },
          mode: 'cors'
        });
      } catch (preflightError) {
        console.warn('Preflight request failed, continuing anyway:', preflightError);
      }
    }
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
    
    try {
      const response = await fetch(url, {
        ...requestOptions,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`WordPress API error: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      return response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }
  
  async validateConnection(): Promise<ConnectionValidationResult> {
    try {
      console.log('Testing WordPress connection...');
      const userData = await this.makeRequest('/users/me');
      console.log('WordPress connection successful:', userData);
      return { 
        success: true, 
        userInfo: userData,
        wpVersion: userData.wp_version || 'Unknown'
      };
    } catch (error) {
      console.error('WordPress connection failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async getUsers(): Promise<WordPressUser[]> {
    try {
      const users = await this.makeRequest('/users');
      return users;
    } catch (error) {
      console.error('Failed to get users:', error);
      return [];
    }
  }

  async getCategories(): Promise<WordPressCategory[]> {
    try {
      const categories = await this.makeRequest('/categories');
      return categories;
    } catch (error) {
      console.error('Failed to get categories:', error);
      return [];
    }
  }
  
  async testConnection() {
    try {
      console.log('Testing WordPress connection...');
      const userData = await this.makeRequest('/users/me');
      console.log('WordPress connection successful:', userData);
      return { 
        success: true, 
        user: userData,
        message: 'Connection successful'
      };
    } catch (error) {
      console.error('WordPress connection failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Connection failed'
      };
    }
  }
  
  async createPost(postData: WordPressPost) {
    try {
      console.log('Creating WordPress post:', postData);
      const result = await this.makeRequest('/posts', {
        method: 'POST',
        body: JSON.stringify(postData)
      });
      console.log('Post created successfully:', result);
      return { success: true, post: result };
    } catch (error) {
      console.error('Failed to create post:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
  
  async updatePost(postId: number, postData: Partial<WordPressPost>) {
    try {
      console.log('Updating WordPress post:', postId, postData);
      const result = await this.makeRequest(`/posts/${postId}`, {
        method: 'PUT',
        body: JSON.stringify(postData)
      });
      console.log('Post updated successfully:', result);
      return { success: true, post: result };
    } catch (error) {
      console.error('Failed to update post:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
  
  async getPost(postId: number) {
    try {
      const post = await this.makeRequest(`/posts/${postId}`);
      return { success: true, post };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
  
  async getPosts(params: Record<string, string | number> = {}) {
    try {
      const queryString = new URLSearchParams(
        Object.entries(params).map(([key, value]) => [key, String(value)])
      ).toString();
      
      const endpoint = queryString ? `/posts?${queryString}` : '/posts';
      const posts = await this.makeRequest(endpoint);
      return { success: true, posts };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async uploadMedia(file: File, title?: string, alt?: string) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title) formData.append('title', title);
      if (alt) formData.append('alt_text', alt);

      const response = await fetch(`${this.config.baseURL}/wp-json/wp/v2/media`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`${this.config.username}:${this.config.password}`)}`
        },
        body: formData
      });

      if (response.ok) {
        const media = await response.json();
        return { success: true, data: media };
      } else {
        throw new Error(`Upload failed: ${response.statusText}`);
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async getSiteHealth() {
    try {
      const start = Date.now();
      // This first request checks for basic authenticated API access
      await this.makeRequest('/');
      const latency = Date.now() - start;

      let wpVersion: string | null = null;
      try {
        // This second request attempts to get user-specific data, including WP version
        const userData = await this.makeRequest('/users/me');
        if (userData && userData.wp_version) {
          wpVersion = userData.wp_version;
        } else {
          wpVersion = 'Unknown';
        }
      } catch (e) {
        // If this fails, it might be an auth issue, but the site is still accessible.
        // We just can't fetch the version.
        console.warn('Could not fetch user data to get WP version, but site is connectable.');
        wpVersion = null;
      }

      return {
        accessible: true,
        latency,
        version: wpVersion,
      };
    } catch (error) {
      // Always include the 'version' key for consistent type usage
      return {
        accessible: false,
        latency: 0,
        version: null
      };
    }
  }
}

// Factory function to create WordPress client
export function createWordPressClient(baseURL: string, username: string, password: string): WordPressApiClient {
  return new WordPressApiClient({
    baseURL: baseURL.replace(/\/$/, ''), // Remove trailing slash
    username,
    password
  });
}
