
import { AuthValidationResult } from '../types';

export class RestApiTester {
  static async testRestApiAvailability(url: string): Promise<AuthValidationResult> {
    try {
      const response = await fetch(`${url}/wp-json/wp/v2/`, {
        method: 'GET',
        mode: 'cors'
      });

      if (response.ok) {
        const data = await response.json();
        return {
          method: 'REST API Test',
          success: true,
          details: {
            message: 'WordPress REST API is available',
            description: data.description || 'WordPress REST API',
            apiNamespaces: data.namespaces || [],
            wpVersion: data.wp_version || 'Unknown'
          }
        };
      } else {
        return {
          method: 'REST API Test',
          success: false,
          error: 'REST API not available',
          details: {
            httpStatus: response.status,
            message: `HTTP ${response.status}: ${response.statusText}`,
            status: response.status.toString()
          }
        };
      }
    } catch (error) {
      return {
        method: 'REST API Test',
        success: false,
        error: 'Request failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error',
          networkError: true
        }
      };
    }
  }

  static async testRestApiAuthentication(url: string, username: string, password: string): Promise<AuthValidationResult> {
    try {
      const credentials = btoa(`${username}:${password}`);
      const response = await fetch(`${url}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json'
        },
        mode: 'cors'
      });

      if (response.ok) {
        const userData = await response.json();
        return {
          method: 'REST API Authentication',
          success: true,
          details: {
            userInfo: userData,
            message: 'REST API authentication successful',
            userId: userData.id?.toString() || 'Unknown'
          }
        };
      } else {
        return {
          method: 'REST API Authentication',
          success: false,
          error: 'Authentication failed',
          details: {
            httpStatus: response.status,
            message: `Authentication failed: ${response.statusText}`
          }
        };
      }
    } catch (error) {
      return {
        method: 'REST API Authentication',
        success: false,
        error: 'Request failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
}

// Export standalone functions for compatibility
export const testRestApiAccess = RestApiTester.testRestApiAvailability;
