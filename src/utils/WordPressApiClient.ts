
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
  errorType?: 'CORS_ERROR' | 'AUTH_ERROR' | 'CONNECTION_ERROR' | 'API_ERROR';
  solution?: string;
}

export class WordPressApiClient {
  private config: WordPressApiConfig;
  private authHeader: string;

  constructor(config: WordPressApiConfig) {
    this.config = {
      ...config,
      baseURL: this.normalizeUrl(config.baseURL),
      timeout: config.timeout || 15000
    };
    this.authHeader = btoa(`${config.username}:${config.password}`);
  }

  private normalizeUrl(url: string): string {
    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }
    return normalizedUrl.replace(/\/$/, '');
  }

  private getAuthHeaders() {
    return {
      'Authorization': `Basic ${this.authHeader}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'Cache-Control': 'no-cache'
    };
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const url = `${this.config.baseURL}/wp-json/wp/v2${endpoint}`;
    
    const requestOptions: RequestInit = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
      mode: 'cors',
      credentials: 'include'
    };

    // Add timeout support
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
    requestOptions.signal = controller.signal;

    try {
      console.log(`Making WordPress API request to: ${url}`);
      console.log('Request headers:', requestOptions.headers);
      
      const response = await fetch(url, requestOptions);
      clearTimeout(timeoutId);
      
      console.log(`Response status: ${response.status}`);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));
      
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request timeout - WordPress site may be slow or unreachable');
      }
      throw error;
    }
  }

  async validateConnection(): Promise<ConnectionValidationResult> {
    try {
      console.log('Starting WordPress connection validation...');
      
      // Step 1: Test base WordPress REST API availability
      console.log('Testing base WordPress REST API...');
      const baseResponse = await fetch(`${this.config.baseURL}/wp-json/`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        mode: 'cors',
        credentials: 'omit'
      });

      if (!baseResponse.ok) {
        return {
          success: false,
          error: `WordPress REST API not accessible: HTTP ${baseResponse.status}`,
          errorType: 'API_ERROR',
          solution: 'Check if your WordPress site is accessible and the REST API is enabled'
        };
      }

      const apiInfo = await baseResponse.json();
      console.log('WordPress REST API is available:', apiInfo);

      // Step 2: Test authenticated endpoint
      console.log('Testing authenticated endpoint...');
      
      const authResponse = await this.makeRequest('/users/me');

      if (!authResponse.ok) {
        const errorData = await authResponse.json().catch(() => ({}));
        console.log('Auth error data:', errorData);
        
        if (authResponse.status === 401) {
          return {
            success: false,
            error: 'Authentication failed: Invalid username or password',
            errorType: 'AUTH_ERROR',
            solution: 'Verify your WordPress username and password. Make sure the JSON Basic Authentication plugin is installed and activated.'
          };
        } else if (authResponse.status === 403) {
          return {
            success: false,
            error: 'Access forbidden: Insufficient permissions',
            errorType: 'AUTH_ERROR',
            solution: 'The user account needs administrator or editor permissions to access the WordPress API.'
          };
        } else {
          return {
            success: false,
            error: `Authentication error: HTTP ${authResponse.status} - ${errorData.message || 'Unknown error'}`,
            errorType: 'CONNECTION_ERROR',
            solution: 'Check WordPress site configuration and security settings.'
          };
        }
      }

      const userInfo: WordPressUser = await authResponse.json();
      console.log('Authentication successful:', userInfo);

      return {
        success: true,
        wpVersion: apiInfo.name || 'WordPress Site',
        apiVersion: apiInfo.namespaces?.includes('wp/v2') ? 'wp/v2' : 'unknown',
        userInfo,
        permissions: userInfo.capabilities ? Object.keys(userInfo.capabilities).filter(cap => userInfo.capabilities[cap]) : []
      };

    } catch (error: any) {
      console.error('WordPress connection validation failed:', error);
      
      let errorType: ConnectionValidationResult['errorType'] = 'CONNECTION_ERROR';
      let solution = 'Check your WordPress site accessibility and configuration.';
      let errorMessage = error.message;
      
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        errorType = 'CORS_ERROR';
        errorMessage = 'Connection failed: Unable to reach WordPress site due to network or CORS restrictions.';
        solution = 'Ensure your WordPress site allows cross-origin requests. You may need to install a CORS plugin or contact your hosting provider.';
      } else if (error.message.includes('TypeError: Failed to fetch')) {
        errorType = 'CORS_ERROR';
        errorMessage = 'Connection blocked: This appears to be a CORS configuration issue.';
        solution = 'Install a WordPress CORS plugin or contact your hosting provider to enable CORS headers.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Connection timeout: WordPress site is not responding within the expected time.';
        solution = 'Check your site performance or try again later.';
      }
      
      return {
        success: false,
        error: errorMessage,
        errorType,
        solution
      };
    }
  }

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

  async getSiteHealth(): Promise<{ latency: number; version?: string; accessible: boolean }> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(`${this.config.baseURL}/wp-json/`, {
        headers: {
          'Accept': 'application/json'
        },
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
