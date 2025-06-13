
import { AuthValidationResult } from '../types';

export const testJSONBasicAuthPlugin = async (
  baseUrl: string, 
  username: string, 
  password: string
): Promise<AuthValidationResult> => {
  try {
    const auth = btoa(`${username}:${password}`);
    
    console.log('Testing JSON Basic Auth plugin specifically');
    
    // Test the exact endpoint that the plugin handles
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      credentials: 'omit'
    });

    if (response.ok) {
      const userData = await response.json();
      return {
        method: 'JSON Basic Auth Plugin Test',
        success: true,
        httpStatus: response.status,
        details: {
          pluginWorking: true,
          userId: userData.id,
          userName: userData.name,
          userRoles: userData.roles,
          message: 'JSON Basic Authentication plugin is working correctly'
        }
      };
    } else {
      // Analyze the specific error
      let errorData;
      try {
        errorData = await response.json();
      } catch (e) {
        errorData = { message: await response.text() };
      }

      let diagnosis = 'Unknown authentication error';
      if (response.status === 401) {
        diagnosis = 'JSON Basic Authentication plugin likely not installed or not working';
      } else if (response.status === 403) {
        diagnosis = 'Authentication working but user lacks permissions';
      } else if (response.status === 404) {
        diagnosis = 'REST API endpoint not found - API may be disabled';
      }

      return {
        method: 'JSON Basic Auth Plugin Test',
        success: false,
        httpStatus: response.status,
        error: `${diagnosis} (HTTP ${response.status})`,
        details: {
          pluginWorking: false,
          httpStatus: response.status,
          diagnosis,
          serverResponse: errorData
        }
      };
    }
  } catch (error) {
    return {
      method: 'JSON Basic Auth Plugin Test',
      success: false,
      error: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: {
        pluginWorking: false,
        networkError: true
      }
    };
  }
};
