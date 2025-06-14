
interface WordPressApiConfig {
  baseURL: string;
  username: string;
  password: string;
  timeout?: number;
}

interface WordPressPost {
  title: string;
  content: string;
  status: 'draft' | 'publish' | 'private';
  excerpt?: string;
  categories?: number[];
  tags?: number[];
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
}
