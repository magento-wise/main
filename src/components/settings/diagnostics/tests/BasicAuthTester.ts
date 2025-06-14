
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
    
    const client = createWordPressClient(wordpressUrl, username, password);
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
        errorType: result.errorType as 'CORS_ERROR' | 'AUTH_ERROR' | 'CONNECTION_ERROR' | 'API_ERROR',
        solution: result.solution,
        details: { latency }
      };
    }
    
  } catch (error: any) {
    const latency = Date.now() - startTime;
    console.error('Basic auth test failed:', error);
    
    let errorMessage = error.message;
    let errorType: 'CORS_ERROR' | 'AUTH_ERROR' | 'CONNECTION_ERROR' | 'API_ERROR' = 'CONNECTION_ERROR';
    let solution = 'Check WordPress site accessibility and configuration.';
    
    if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
      errorType = 'CORS_ERROR';
      errorMessage = 'Network error: Unable to connect to WordPress site. This may be a CORS issue.';
      solution = 'Install a WordPress CORS plugin or contact your hosting provider to enable CORS headers.';
    } else if (error.message.includes('TypeError')) {
      errorType = 'CORS_ERROR';
      errorMessage = 'Connection error: CORS configuration issue detected.';
      solution = 'Enable CORS on your WordPress site or use a CORS plugin.';
    } else if (error.message.includes('timeout')) {
      errorMessage = 'Connection timeout: WordPress site is taking too long to respond.';
      solution = 'Check site performance or try again later.';
    } else if (error.message.includes('401')) {
      errorType = 'AUTH_ERROR';
      errorMessage = 'Authentication failed: Invalid username or password.';
      solution = 'Make sure the JSON Basic Authentication plugin is installed and you are using the correct WordPress admin credentials.';
    }
    
    return {
      method: 'JSON Basic Authentication',
      success: false,
      error: errorMessage,
      errorType,
      solution,
      details: { latency }
    };
  }
};
