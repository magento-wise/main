
import { supabase } from '@/integrations/supabase/client';
import { encryptSensitiveData, decryptSensitiveData, logAuditAction } from './securityUtils';

export interface WordPressPostData {
  title: string;
  content: string;
  excerpt?: string;
  status?: 'publish' | 'draft' | 'private';
  categories?: number[];
  featured_media?: number;
  author?: number;
}

export interface WordPressResponse {
  id: number;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
  status: string;
  date: string;
}

export interface WordPressError {
  code: string;
  message: string;
  data?: any;
}

// Publish article to WordPress
export const publishToWordPress = async (
  customerId: string, 
  articleData: WordPressPostData
): Promise<{ success: boolean; data?: WordPressResponse; error?: string }> => {
  try {
    console.log('Publishing to WordPress for customer:', customerId);

    // Get customer WordPress credentials
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password, wordpress_default_category')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      throw new Error('Customer not found or missing WordPress configuration');
    }

    if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
      throw new Error('WordPress credentials not configured');
    }

    // Decrypt password if needed
    const password = await decryptSensitiveData(customer.wordpress_password);

    // Prepare authentication
    const auth = btoa(`${customer.wordpress_username}:${password}`);

    // Prepare post data
    const postData: any = {
      title: articleData.title,
      content: articleData.content,
      status: articleData.status || 'publish',
      author: articleData.author || 1,
    };

    // Add excerpt if provided
    if (articleData.excerpt) {
      postData.excerpt = articleData.excerpt;
    }

    // Add categories (use default category if none provided)
    if (articleData.categories && articleData.categories.length > 0) {
      postData.categories = articleData.categories;
    } else if (customer.wordpress_default_category) {
      // Try to find category by name
      const categoryId = await getWordPressCategoryId(
        customer.wordpress_url,
        auth,
        customer.wordpress_default_category
      );
      if (categoryId) {
        postData.categories = [categoryId];
      }
    }

    // Add featured image if provided
    if (articleData.featured_media) {
      postData.featured_media = articleData.featured_media;
    }

    console.log('Publishing post with data:', postData);

    // Make WordPress API request
    const response = await fetch(`${customer.wordpress_url}/wp-json/wp/v2/posts`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(postData)
    });

    const responseData = await response.json();

    if (!response.ok) {
      const error = responseData as WordPressError;
      console.error('WordPress API error:', error);
      
      // Log failed publish attempt
      await logAuditAction(
        'WORDPRESS_PUBLISH_FAILED',
        'articles',
        undefined,
        undefined,
        { 
          customerId,
          error: error.message,
          code: error.code
        }
      );

      throw new Error(`WordPress API error: ${error.message}`);
    }

    const wpPost = responseData as WordPressResponse;
    console.log('Successfully published to WordPress:', wpPost);

    // Log successful publish
    await logAuditAction(
      'WORDPRESS_PUBLISH_SUCCESS',
      'articles',
      undefined,
      undefined,
      { 
        customerId,
        wordpressPostId: wpPost.id,
        postUrl: wpPost.link
      }
    );

    return {
      success: true,
      data: wpPost
    };

  } catch (error: any) {
    console.error('Error publishing to WordPress:', error);
    
    // Log error
    await logAuditAction(
      'WORDPRESS_PUBLISH_ERROR',
      'articles',
      undefined,
      undefined,
      { 
        customerId,
        error: error.message
      }
    );

    return {
      success: false,
      error: error.message
    };
  }
};

// Get WordPress category ID by name
const getWordPressCategoryId = async (
  wordpressUrl: string, 
  auth: string, 
  categoryName: string
): Promise<number | null> => {
  try {
    const response = await fetch(`${wordpressUrl}/wp-json/wp/v2/categories?search=${encodeURIComponent(categoryName)}`, {
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    if (!response.ok) {
      console.warn('Failed to fetch WordPress categories');
      return null;
    }

    const categories = await response.json();
    const category = categories.find((cat: any) => 
      cat.name.toLowerCase() === categoryName.toLowerCase()
    );

    return category ? category.id : null;
  } catch (error) {
    console.warn('Error fetching WordPress category:', error);
    return null;
  }
};

// Test WordPress connection
export const testWordPressConnection = async (
  wordpressUrl: string,
  username: string,
  password: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const auth = btoa(`${username}:${password}`);
    
    const response = await fetch(`${wordpressUrl}/wp-json/wp/v2/users/me`, {
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Authentication failed');
    }

    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error.message
    };
  }
};

// Upload image to WordPress media library
export const uploadImageToWordPress = async (
  customerId: string,
  imageFile: File,
  altText?: string
): Promise<{ success: boolean; mediaId?: number; url?: string; error?: string }> => {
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

    // Decrypt password if needed
    const password = await decryptSensitiveData(customer.wordpress_password);
    const auth = btoa(`${customer.wordpress_username}:${password}`);

    // Prepare form data
    const formData = new FormData();
    formData.append('file', imageFile);
    if (altText) {
      formData.append('alt_text', altText);
    }

    const response = await fetch(`${customer.wordpress_url}/wp-json/wp/v2/media`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
      },
      body: formData
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to upload image');
    }

    const mediaData = await response.json();

    return {
      success: true,
      mediaId: mediaData.id,
      url: mediaData.source_url
    };

  } catch (error: any) {
    console.error('Error uploading image to WordPress:', error);
    return {
      success: false,
      error: error.message
    };
  }
};
