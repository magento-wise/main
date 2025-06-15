
import { WordPressApiConfig } from './types';
import { WordPressAuth } from './auth';

export class WordPressHttpClient {
  private config: WordPressApiConfig;
  private auth: WordPressAuth;
  
  constructor(config: WordPressApiConfig) {
    this.config = {
      ...config,
      timeout: config.timeout || 10000
    };
    this.auth = new WordPressAuth(this.config);
  }
  
  async makeRequest(endpoint: string, options: RequestInit = {}) {
    const url = `${this.config.baseURL}/wp-json/wp/v2${endpoint}`;
    
    const requestOptions: RequestInit = {
      ...options,
      headers: {
        ...this.auth.getAuthHeaders(),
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
}
