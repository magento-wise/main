
import { supabase } from '@/integrations/supabase/client';
import { decryptSensitiveData } from './securityUtils';

export interface WordPressApiEndpoints {
  validateConnection: string;
  publishPost: string;
  getUsers: string;
  getCategories: string;
  uploadMedia: string;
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

export interface PublishArticleRequest {
  title: string;
  content: string;
  status: 'publish' | 'draft' | 'pending' | 'private';
  categories?: number[];
  featured_media?: number;
  author?: number;
  excerpt?: string;
  meta?: Record<string, string>;
}

export interface ConnectionValidationResult {
  isValid: boolean;
  wpVersion?: string;
  apiVersion?: string;
  permissions?: string[];
  error?: string;
}

// Validate WordPress connection and permissions
export const validateWordPressConnection = async (
  customerId: string
): Promise<ConnectionValidationResult> => {
  try {
    // Get customer WordPress credentials
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      throw new Error('Customer not found or missing WordPress configuration');
    }

    const password = await decryptSensitiveData(customer.wordpress_password);
    const auth = btoa(`${customer.wordpress_username}:${password}`);

    // Test basic API connectivity
    const apiResponse = await fetch(`${customer.wordpress_url}/wp-json/wp/v2/posts?per_page=1`, {
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    if (!apiResponse.ok) {
      throw new Error(`API request failed: ${apiResponse.status}`);
    }

    // Test user permissions
    const userResponse = await fetch(`${customer.wordpress_url}/wp-json/wp/v2/users/me`, {
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    if (!userResponse.ok) {
      throw new Error(`User authentication failed: ${userResponse.status}`);
    }

    const userData = await userResponse.json();

    // Get site info for version details
    const siteResponse = await fetch(`${customer.wordpress_url}/wp-json/`, {
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    const siteData = siteResponse.ok ? await siteResponse.json() : {};

    return {
      isValid: true,
      wpVersion: siteData.gmt_offset !== undefined ? 'WordPress Site' : undefined,
      apiVersion: siteData.namespaces ? 'wp/v2' : undefined,
      permissions: userData.capabilities ? Object.keys(userData.capabilities) : []
    };

  } catch (error: any) {
    console.error('WordPress connection validation failed:', error);
    return {
      isValid: false,
      error: error.message
    };
  }
};

// Get WordPress users for author assignment
export const getWordPressUsers = async (customerId: string): Promise<WordPressUser[]> => {
  try {
    const { data: customer, error } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password')
      .eq('id', customerId)
      .single();

    if (error || !customer) {
      throw new Error('Customer not found');
    }

    const password = await decryptSensitiveData(customer.wordpress_password);
    const auth = btoa(`${customer.wordpress_username}:${password}`);

    const response = await fetch(`${customer.wordpress_url}/wp-json/wp/v2/users`, {
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch users: ${response.status}`);
    }

    const users = await response.json();
    return users.map((user: any) => ({
      id: user.id,
      name: user.name,
      username: user.slug,
      email: user.email || '',
      roles: user.roles || []
    }));

  } catch (error) {
    console.error('Error fetching WordPress users:', error);
    return [];
  }
};

// Get WordPress categories
export const getWordPressCategories = async (customerId: string): Promise<WordPressCategory[]> => {
  try {
    const { data: customer, error } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password')
      .eq('id', customerId)
      .single();

    if (error || !customer) {
      throw new Error('Customer not found');
    }

    const password = await decryptSensitiveData(customer.wordpress_password);
    const auth = btoa(`${customer.wordpress_username}:${password}`);

    const response = await fetch(`${customer.wordpress_url}/wp-json/wp/v2/categories?per_page=100`, {
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch categories: ${response.status}`);
    }

    const categories = await response.json();
    return categories.map((category: any) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      count: category.count
    }));

  } catch (error) {
    console.error('Error fetching WordPress categories:', error);
    return [];
  }
};

// Enhanced publish article with advanced options
export const publishArticleToWordPress = async (
  customerId: string,
  articleData: PublishArticleRequest
): Promise<{ success: boolean; data?: any; error?: string }> => {
  try {
    const { data: customer, error } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password')
      .eq('id', customerId)
      .single();

    if (error || !customer) {
      throw new Error('Customer not found');
    }

    const password = await decryptSensitiveData(customer.wordpress_password);
    const auth = btoa(`${customer.wordpress_username}:${password}`);

    // Prepare post data with advanced options
    const postData: any = {
      title: articleData.title,
      content: articleData.content,
      status: articleData.status || 'publish',
      author: articleData.author || 1,
    };

    // Add optional fields
    if (articleData.excerpt) postData.excerpt = articleData.excerpt;
    if (articleData.categories) postData.categories = articleData.categories;
    if (articleData.featured_media) postData.featured_media = articleData.featured_media;
    if (articleData.meta) postData.meta = articleData.meta;

    console.log('Publishing article with advanced data:', postData);

    const response = await fetch(`${customer.wordpress_url}/wp-json/wp/v2/posts`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(postData)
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
    console.error('Error publishing article to WordPress:', error);
    return {
      success: false,
      error: error.message
    };
  }
};
