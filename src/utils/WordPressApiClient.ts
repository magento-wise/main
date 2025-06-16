
import { WordPressApiConfig, WordPressPost, ConnectionValidationResult, WordPressUser, WordPressCategory, SiteHealthResult } from './wordpress/types';

export type { WordPressPost, ConnectionValidationResult, WordPressUser, WordPressCategory } from './wordpress/types';

export class WordPressApiClient {
  private baseURL: string;
  private credentials: string;
  private timeout: number;
  
  constructor(config: WordPressApiConfig) {
    this.baseURL = config.baseURL.replace(/\/$/, ''); // Remove trailing slash
    this.credentials = btoa(`${config.username}:${config.password}`);
    this.timeout = config.timeout || 15000;
  }
  
  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseURL}/wp-json/wp/v2${endpoint}`;
    
    const defaultHeaders = {
      'Authorization': `Basic ${this.credentials}`,
      'Accept': 'application/json',
      'User-Agent': 'AuthorityRank/1.0',
      'X-Requested-With': 'XMLHttpRequest'
    };
    
    // Only set Content-Type for JSON requests
    if (options.method && options.method !== 'GET' && options.body && typeof options.body === 'string') {
      defaultHeaders['Content-Type'] = 'application/json';
    }
    
    const requestOptions: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      credentials: 'omit', // Don't send cookies
      mode: 'cors',
      cache: 'no-cache'
    };
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    
    try {
      console.log('Making WordPress API request:', {
        url,
        method: options.method || 'GET',
        headers: requestOptions.headers
      });
      
      const response = await fetch(url, {
        ...requestOptions,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      console.log('WordPress API response:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.message || errorJson.data?.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        
        console.error('WordPress API Error Response:', errorMessage);
        throw new Error(errorMessage);
      }
      
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const jsonData = await response.json();
        console.log('WordPress API JSON Response:', jsonData);
        return jsonData;
      } else {
        const textData = await response.text();
        console.log('WordPress API Text Response:', textData);
        return textData;
      }
      
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Request timeout - WordPress site may be slow to respond');
      }
      
      console.error('WordPress API Request Failed:', {
        url,
        method: options.method || 'GET',
        error: error.message,
        stack: error.stack
      });
      
      throw error;
    }
  }
  
  // Connection methods
  async validateConnection(): Promise<ConnectionValidationResult> {
    try {
      console.log('Testing WordPress connection...');
      
      // First test basic API availability
      const apiRoot = await this.makeRequest('');
      console.log('WordPress API Root response:', apiRoot);
      
      // Then test authentication by getting current user
      const userMe = await this.makeRequest('/users/me');
      console.log('WordPress authenticated user:', userMe);
      
      return {
        success: true,
        userInfo: userMe,
        wpVersion: apiRoot?.description || 'Unknown'
      };
      
    } catch (error: any) {
      console.error('WordPress connection validation failed:', error);
      
      // Determine error type for better user feedback
      let errorType: ConnectionValidationResult['errorType'] = 'CONNECTION_ERROR';
      let solution = 'Please check your WordPress URL and credentials.';
      
      if (error.message.includes('CORS') || error.message.includes('cors')) {
        errorType = 'CORS_ERROR';
        solution = 'Install a CORS plugin on your WordPress site or contact your hosting provider.';
      } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        errorType = 'AUTH_ERROR';
        solution = 'Please verify your WordPress username and password are correct.';
      } else if (error.message.includes('404') || error.message.includes('Not Found')) {
        errorType = 'API_ERROR';
        solution = 'WordPress REST API may not be enabled. Please check your WordPress configuration.';
      }
      
      return {
        success: false,
        error: error.message,
        errorType,
        solution
      };
    }
  }

  async testConnection() {
    return this.validateConnection();
  }

  // Data methods
  async getUsers(): Promise<WordPressUser[]> {
    try {
      return await this.makeRequest('/users');
    } catch (error) {
      console.error('Error fetching WordPress users:', error);
      return [];
    }
  }

  async getCategories(): Promise<WordPressCategory[]> {
    try {
      return await this.makeRequest('/categories');
    } catch (error) {
      console.error('Error fetching WordPress categories:', error);
      return [];
    }
  }
  
  // Post methods
  async createPost(postData: WordPressPost): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      console.log('Creating WordPress post:', postData);
      
      // Prepare the post data according to WordPress REST API format
      const wpPostData = {
        title: postData.title,
        content: postData.content,
        status: postData.status || 'publish',
        author: postData.author || 1,
        excerpt: postData.excerpt || '',
        categories: postData.categories || [],
        featured_media: postData.featured_media || 0,
        meta: postData.meta || {}
      };
      
      const result = await this.makeRequest('/posts', {
        method: 'POST',
        body: JSON.stringify(wpPostData)
      });
      
      console.log('WordPress post created successfully:', result);
      
      return {
        success: true,
        data: result
      };
      
    } catch (error: any) {
      console.error('Failed to create WordPress post:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  async updatePost(postId: number, postData: Partial<WordPressPost>) {
    try {
      return await this.makeRequest(`/posts/${postId}`, {
        method: 'POST', // WordPress REST API uses POST for updates
        body: JSON.stringify(postData)
      });
    } catch (error) {
      console.error('Error updating WordPress post:', error);
      throw error;
    }
  }
  
  async getPost(postId: number) {
    try {
      return await this.makeRequest(`/posts/${postId}`);
    } catch (error) {
      console.error('Error fetching WordPress post:', error);
      throw error;
    }
  }
  
  async getPosts(params: Record<string, string | number> = {}) {
    try {
      const queryString = new URLSearchParams(
        Object.entries(params).map(([key, value]) => [key, String(value)])
      ).toString();
      const endpoint = queryString ? `/posts?${queryString}` : '/posts';
      return await this.makeRequest(endpoint);
    } catch (error) {
      console.error('Error fetching WordPress posts:', error);
      throw error;
    }
  }

  // Media methods
  async uploadMedia(file: File, title?: string, alt?: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title) formData.append('title', title);
      if (alt) formData.append('alt_text', alt);
      
      const result = await this.makeRequest('/media', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${this.credentials}`,
          // Don't set Content-Type for FormData - let browser set it with boundary
        },
        body: formData
      });
      
      return {
        success: true,
        data: result
      };
      
    } catch (error: any) {
      console.error('Failed to upload media to WordPress:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Health methods
  async getSiteHealth(): Promise<SiteHealthResult> {
    try {
      // Test basic connectivity and response time
      const startTime = Date.now();
      const apiResponse = await this.makeRequest('');
      const endTime = Date.now();
      
      return {
        latency: endTime - startTime,
        accessible: true,
        version: apiResponse?.description || 'Unknown'
      };
    } catch (error) {
      console.error('WordPress site health check failed:', error);
      return {
        latency: 0,
        accessible: false,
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
    password,
    timeout: 15000
  });
}
