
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
    return {
      method: 'JSON Basic Authentication Plugin',
      success: false,
      error: `Network error: ${error instanceof Error ? error.message : 'Connection failed'}`,
      details: { 
        networkError: true,
        errorType: error instanceof Error ? error.constructor.name : 'Unknown',
        possibleCauses: [
          'CORS blocking the request',
          'SSL certificate issues',
          'Firewall blocking the connection',
          'WordPress site not accessible'
        ]
      }
    };
  }
};
