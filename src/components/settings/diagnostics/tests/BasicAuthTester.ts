
import { createWordPressClient } from '@/utils/WordPressApiClient';
import { AuthValidationResult } from '../types';

export const testBasicAuthPlugin = async (
  wordpressUrl: string,
  username: string,
  password: string
): Promise<AuthValidationResult> => {
  const startTime = Date.now();
  
  try {
    console.log('Testing Basic Auth with credentials:', { wordpressUrl, username });
    
    // Create client with improved CORS handling
    const client = createWordPressClient(wordpressUrl, username, password);
    
    // Test connection using the improved validation method
    const result = await client.validateConnection();
    const latency = Date.now() - startTime;
    
    if (result.success) {
      return {
        method: 'JSON Basic Authentication',
        success: true,
        details: {
          userInfo: result.userInfo,
          latency,
          message: `Connected successfully as ${result.userInfo?.name || username}`,
          wpVersion: result.wpVersion,
          permissions: result.permissions
        }
      };
    } else {
      return {
        method: 'JSON Basic Authentication',
        success: false,
        error: result.error || 'Unknown connection error',
        details: { latency }
      };
    }
    
  } catch (error: any) {
    const latency = Date.now() - startTime;
    console.error('Basic auth test failed:', error);
    
    // Provide specific error messages based on error type
    let errorMessage = error.message;
    
    if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
      errorMessage = 'Network error: Unable to connect to WordPress site. Please verify the URL is correct and accessible.';
    } else if (error.message.includes('TypeError')) {
      errorMessage = 'Connection error: This may be a CORS issue or the WordPress site is not responding properly.';
    } else if (error.message.includes('timeout')) {
      errorMessage = 'Connection timeout: WordPress site is taking too long to respond. Try again or check site performance.';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication failed: Invalid username or password. Make sure the JSON Basic Authentication plugin is installed and you are using the correct WordPress admin credentials.';
    }
    
    return {
      method: 'JSON Basic Authentication',
      success: false,
      error: errorMessage,
      details: { latency }
    };
  }
};
