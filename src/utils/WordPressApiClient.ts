import { decryptSensitiveData, logAuditAction, sanitizeInput } from './securityUtils';

export interface WordPressPost {
  title: string;
  content: string;
  status: 'publish' | 'draft' | 'pending' | 'private';
  categories?: number[];
  featured_media?: number;
  author?: number;
  excerpt?: string;
  meta?: Record<string, string>;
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
  count: number;
}

export interface ConnectionValidationResult {
  success: boolean;
  error?: string;
  user?: WordPressUser;
  capabilities?: string[];
  version?: string;
}

export interface SiteHealthResult {
  latency: number;
  accessible: boolean;
  version?: string;
  phpVersion?: string;
  memoryLimit?: string;
}

// Rate limiting for WordPress API calls
const rateLimiter = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_MAX = 60; // requests per minute
const RATE_LIMIT_WINDOW = 60000; // 1 minute in ms

const checkRateLimit = (url: string): boolean => {
  const now = Date.now();
  const key = new URL(url).hostname;
  const current = rateLimiter.get(key);
  
  if (!current || now > current.resetTime) {
    rateLimiter.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  
  if (current.count >= RATE_LIMIT_MAX) {
    return false;
  }
  
  current.count++;
  return true;
};

export const createWordPressClient = (url: string, username: string, password: string) => {
  // Sanitize inputs to prevent injection attacks
  const sanitizedUrl = sanitizeInput(url);
  const sanitizedUsername = sanitizeInput(username);
  
  // Normalize URL
  let normalizedUrl = sanitizedUrl.trim();
  if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
    normalizedUrl = 'https://' + normalizedUrl;
  }
  normalizedUrl = normalizedUrl.replace(/\/$/, '');

  const makeAuthenticatedRequest = async (endpoint: string, options: RequestInit = {}) => {
    const fullUrl = `${normalizedUrl}${endpoint}`;
    
    // Check rate limiting
    if (!checkRateLimit(fullUrl)) {
      throw new Error('Rate limit exceeded. Please try again later.');
    }

    // Decrypt password for API calls
    const decryptedPassword = await decryptSensitiveData(password);
    const auth = btoa(`${sanitizedUsername}:${decryptedPassword}`);

    const startTime = Date.now();
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(fullUrl, {
        ...options,
        signal: controller.signal,
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
          'User-Agent': 'AuthorityRank-App/1.0',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      const latency = Date.now() - startTime;

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`WordPress API error (${response.status}): ${errorData.message || response.statusText}`);
      }

      // Log successful API call
      await logAuditAction(
        'WORDPRESS_API_SUCCESS',
        undefined,
        undefined,
        undefined,
        { endpoint, latency, status: response.status }
      );

      return { response, latency };
    } catch (error: any) {
      // Log failed API call
      await logAuditAction(
        'WORDPRESS_API_ERROR',
        undefined,
        undefined,
        undefined,
        { endpoint, error: error.message, latency: Date.now() - startTime }
      );
      throw error;
    }
  };

  return {
    async validateConnection(): Promise<ConnectionValidationResult> {
      try {
        const { response } = await makeAuthenticatedRequest('/wp-json/wp/v2/users/me');
        const userData = await response.json();

        // Get WordPress version and other site info
        const { response: siteResponse } = await makeAuthenticatedRequest('/wp-json/');
        const siteData = await siteResponse.json();

        return {
          success: true,
          user: {
            id: userData.id,
            name: userData.name,
            username: userData.username,
            email: userData.email,
            roles: userData.roles || []
          },
          capabilities: userData.capabilities ? Object.keys(userData.capabilities) : [],
          version: siteData.name || 'WordPress'
        };
      } catch (error: any) {
        return {
          success: false,
          error: error.message
        };
      }
    },

    async createPost(postData: WordPressPost): Promise<{ success: boolean; data?: any; error?: string }> {
      try {
        // Sanitize post data
        const sanitizedData = {
          ...postData,
          title: sanitizeInput(postData.title),
          content: postData.content, // Content may contain HTML, so we don't sanitize it
          excerpt: postData.excerpt ? sanitizeInput(postData.excerpt) : undefined
        };

        const { response } = await makeAuthenticatedRequest('/wp-json/wp/v2/posts', {
          method: 'POST',
          body: JSON.stringify(sanitizedData)
        });

        const responseData = await response.json();
        
        return {
          success: true,
          data: responseData
        };
      } catch (error: any) {
        return {
          success: false,
          error: error.message
        };
      }
    },

    async getUsers(): Promise<WordPressUser[]> {
      try {
        const { response } = await makeAuthenticatedRequest('/wp-json/wp/v2/users');
        const users = await response.json();
        
        return users.map((user: any) => ({
          id: user.id,
          name: user.name,
          username: user.username,
          email: user.email,
          roles: user.roles || []
        }));
      } catch (error) {
        console.error('Error fetching WordPress users:', error);
        return [];
      }
    },

    async getCategories(): Promise<WordPressCategory[]> {
      try {
        const { response } = await makeAuthenticatedRequest('/wp-json/wp/v2/categories');
        const categories = await response.json();
        
        return categories.map((cat: any) => ({
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          count: cat.count
        }));
      } catch (error) {
        console.error('Error fetching WordPress categories:', error);
        return [];
      }
    },

    async getSiteHealth(): Promise<SiteHealthResult> {
      const startTime = Date.now();
      
      try {
        const { response, latency } = await makeAuthenticatedRequest('/wp-json/');
        const siteData = await response.json();
        
        return {
          latency,
          accessible: true,
          version: siteData.name,
          phpVersion: siteData.php_version,
          memoryLimit: siteData.memory_limit
        };
      } catch (error) {
        return {
          latency: Date.now() - startTime,
          accessible: false
        };
      }
    },

    async uploadMedia(file: File, title?: string, alt?: string): Promise<{ success: boolean; data?: any; error?: string }> {
      try {
        const formData = new FormData();
        formData.append('file', file);
        if (title) formData.append('title', sanitizeInput(title));
        if (alt) formData.append('alt_text', sanitizeInput(alt));

        const decryptedPassword = await decryptSensitiveData(password);
        const auth = btoa(`${sanitizedUsername}:${decryptedPassword}`);

        const response = await fetch(`${normalizedUrl}/wp-json/wp/v2/media`, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
          },
          body: formData
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(`Media upload failed: ${errorData.message || response.statusText}`);
        }

        const mediaData = await response.json();
        
        return {
          success: true,
          data: mediaData
        };
      } catch (error: any) {
        return {
          success: false,
          error: error.message
        };
      }
    }
  };
};
