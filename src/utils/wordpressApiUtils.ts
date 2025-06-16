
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

// Validate WordPress connection and permissions
export const validateWordPressConnection = async (
  customerId: string
): Promise<ConnectionValidationResult> => {
  try {
    console.log('Validating WordPress connection for customer:', customerId);
    
    // Get customer WordPress credentials
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      console.error('Customer lookup failed:', customerError);
      throw new Error('Customer not found or missing WordPress configuration');
    }

    console.log('Customer WordPress config:', {
      url: customer.wordpress_url,
      username: customer.wordpress_username,
      hasPassword: !!customer.wordpress_password
    });

    if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
      throw new Error('WordPress connection details are incomplete');
    }

    const password = await decryptSensitiveData(customer.wordpress_password);
    
    // Create WordPress API client with improved implementation
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    // Validate connection using the improved client
    const result = await wpClient.validateConnection();
    console.log('WordPress connection validation result:', result);
    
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

// Enhanced publish article with improved client
export const publishArticleToWordPress = async (
  customerId: string,
  articleData: PublishArticleRequest
): Promise<{ success: boolean; data?: any; error?: string }> => {
  try {
    console.log('Publishing article to WordPress for customer:', customerId);
    console.log('Article data:', articleData);
    
    const { data: customer, error } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password')
      .eq('id', customerId)
      .single();

    if (error || !customer) {
      console.error('Customer lookup failed:', error);
      throw new Error('Customer not found');
    }

    console.log('Customer WordPress settings:', {
      url: customer.wordpress_url,
      username: customer.wordpress_username,
      hasPassword: !!customer.wordpress_password
    });

    if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
      throw new Error('WordPress connection details are incomplete');
    }

    const password = await decryptSensitiveData(customer.wordpress_password);
    
    const wpClient = createWordPressClient(
      customer.wordpress_url,
      customer.wordpress_username,
      password
    );

    // Prepare post data for WordPress API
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

    console.log('Sending post data to WordPress:', postData);

    // Use the improved client to create the post
    const result = await wpClient.createPost(postData);
    console.log('WordPress publish result:', result);

    return result;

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
