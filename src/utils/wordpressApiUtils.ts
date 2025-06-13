
import { supabase } from '@/integrations/supabase/client';
import { decryptSensitiveData } from './securityUtils';
import { createWordPressClient, WordPressPost, ConnectionValidationResult, WordPressUser, WordPressCategory } from './WordPressApiClient';

export interface WordPressApiEndpoints {
  validateConnection: string;
  publishPost: string;
  getUsers: string;
  getCategories: string;
  uploadMedia: string;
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

// Validate WordPress connection and permissions using JSON Basic Auth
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
    
    // Create WordPress API client
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    // Validate connection
    const result = await wpClient.validateConnection();
    
    return result;

  } catch (error: any) {
    console.error('WordPress connection validation failed:', error);
    return {
      success: false,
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
    
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    return await wpClient.getUsers();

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
    
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    return await wpClient.getCategories();

  } catch (error) {
    console.error('Error fetching WordPress categories:', error);
    return [];
  }
};

// Enhanced publish article with JSON Basic Auth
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
    
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    // Prepare post data
    const postData: WordPressPost = {
      title: articleData.title,
      content: articleData.content,
      status: articleData.status || 'publish',
      author: articleData.author || 1,
      categories: articleData.categories,
      featured_media: articleData.featured_media,
      excerpt: articleData.excerpt,
      meta: articleData.meta
    };

    console.log('Publishing article with JSON Basic Auth:', postData);

    return await wpClient.createPost(postData);

  } catch (error: any) {
    console.error('Error publishing article to WordPress:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Get WordPress site health information
export const getWordPressSiteHealth = async (customerId: string) => {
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
    
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    return await wpClient.getSiteHealth();

  } catch (error) {
    console.error('Error getting WordPress site health:', error);
    return {
      latency: 0,
      accessible: false
    };
  }
};

// Upload media to WordPress
export const uploadMediaToWordPress = async (
  customerId: string,
  file: File,
  title?: string,
  alt?: string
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
    
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    return await wpClient.uploadMedia(file, title, alt);

  } catch (error: any) {
    console.error('Error uploading media to WordPress:', error);
    return {
      success: false,
      error: error.message
    };
  }
};
