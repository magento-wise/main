
import { AuthValidationResult } from '../types';

export const testAlternativeAuthMethods = async (
  baseUrl: string, 
  username: string, 
  password: string
): Promise<AuthValidationResult[]> => {
  const results = [];
  const auth = btoa(`${username}:${password}`);

  // Test Application Passwords (WordPress 5.6+)
  try {
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Accept': 'application/json',
        'X-WP-Application-Password': 'true'
      }
    });

    if (response.ok) {
      const userData = await response.json();
      results.push({
        method: 'Application Passwords',
        success: true,
        httpStatus: response.status,
        details: userData
      });
    } else {
      results.push({
        method: 'Application Passwords',
        success: false,
        httpStatus: response.status,
        error: 'Application Passwords not supported or configured'
      });
    }
  } catch (error) {
    results.push({
      method: 'Application Passwords',
      success: false,
      error: `Error testing Application Passwords: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  return results;
};
