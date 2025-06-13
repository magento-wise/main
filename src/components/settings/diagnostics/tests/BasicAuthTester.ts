
import { AuthValidationResult } from '../types';
import { getPossibleCauses } from '../utils/validationUtils';

export const testBasicAuthPlugin = async (
  baseUrl: string,
  username: string,
  password: string
): Promise<AuthValidationResult> => {
  try {
    const auth = btoa(`${username}:${password}`);
    
    console.log('Testing JSON Basic Auth plugin with credentials:', { username, baseUrl });
    
    // First, try a simple approach with mode: 'no-cors' to bypass CORS for basic connectivity
    try {
      const corsTestResponse = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        mode: 'no-cors',
        headers: {
          'Authorization': `Basic ${auth}`,
        }
      });
      
      // If no-cors mode doesn't throw, the endpoint exists but we can't read the response
      console.log('CORS test completed, endpoint is reachable');
    } catch (noCorsError) {
      console.log('No-cors test failed:', noCorsError);
    }

    // Now try the actual request
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      credentials: 'omit'
    });

    console.log('Basic Auth response status:', response.status);
    console.log('Basic Auth response headers:', [...response.headers.entries()]);

    if (response.ok) {
      const userData = await response.json();
      console.log('Basic Auth success, user data:', userData);
      
      return {
        method: 'JSON Basic Authentication Plugin',
        success: true,
        httpStatus: response.status,
        details: {
          userId: userData.id,
          userName: userData.name,
          userRoles: userData.roles,
          capabilities: userData.capabilities
        }
      };
    } else {
      let errorData;
      try {
        errorData = await response.json();
      } catch (e) {
        errorData = { message: await response.text() || 'Unknown error' };
      }
      
      console.error('Basic Auth failed:', response.status, errorData);
      
      let errorMessage = `HTTP ${response.status}`;
      if (response.status === 401) {
        errorMessage = 'Invalid credentials or JSON Basic Auth plugin not installed/activated';
      } else if (response.status === 403) {
        errorMessage = 'User does not have sufficient permissions';
      } else if (response.status === 404) {
        errorMessage = 'WordPress REST API not found - check if REST API is enabled';
      } else if (response.status === 500) {
        errorMessage = 'Server error - check WordPress error logs';
      }
      
      return {
        method: 'JSON Basic Authentication Plugin',
        success: false,
        httpStatus: response.status,
        error: `${errorMessage}: ${errorData.message || 'Authentication failed'}`,
        details: { 
          status: response.status, 
          response: errorData,
          possibleCauses: getPossibleCauses(response.status)
        }
      };
    }
  } catch (error) {
    console.error('Basic Auth network error:', error);
    
    // Enhanced error detection
    const errorMessage = error instanceof Error ? error.message : 'Connection failed';
    const isCorsError = errorMessage.includes('Failed to fetch') || errorMessage.includes('CORS');
    const isNetworkError = errorMessage.includes('NetworkError') || errorMessage.includes('ERR_NETWORK');
    
    let diagnosis = 'Network connection error';
    let causes = [
      'CORS blocking the request',
      'SSL certificate issues', 
      'Firewall blocking the connection',
      'WordPress site not accessible'
    ];
    
    if (isCorsError) {
      diagnosis = 'CORS (Cross-Origin) blocking detected';
      causes = [
        'WordPress site needs CORS headers configured',
        'Use a browser extension to disable CORS (for testing only)',
        'Configure WordPress to allow cross-origin requests',
        'Use a proxy server to bypass CORS restrictions'
      ];
    }
    
    return {
      method: 'JSON Basic Authentication Plugin',
      success: false,
      error: `${diagnosis}: ${errorMessage}`,
      details: { 
        networkError: true,
        corsBlocked: isCorsError,
        errorType: error instanceof Error ? error.constructor.name : 'Unknown',
        possibleCauses: causes,
        recommendation: isCorsError ? 
          'This is likely a CORS issue. The WordPress site may be working, but browser security is blocking the request.' :
          'Check network connectivity and WordPress site accessibility'
      }
    };
  }
};
