
import { AuthValidationResult } from '../types';

export class JSONBasicAuthTester {
  static async testJSONBasicAuth(url: string, username: string, password: string): Promise<AuthValidationResult> {
    try {
      const credentials = btoa(`${username}:${password}`);
      const response = await fetch(`${url}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        mode: 'cors'
      });

      if (response.ok) {
        const userData = await response.json();
        return {
          method: 'JSON Basic Auth',
          success: true,
          details: {
            userInfo: userData,
            userName: userData.name || userData.username,
            message: 'JSON Basic Authentication successful'
          }
        };
      } else {
        return {
          method: 'JSON Basic Auth',
          success: false,
          error: 'Authentication failed',
          details: {
            httpStatus: response.status,
            message: `HTTP ${response.status}: ${response.statusText}`
          }
        };
      }
    } catch (error) {
      return {
        method: 'JSON Basic Auth',
        success: false,
        error: 'Request failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error',
          serverResponse: 'Request could not be completed'
        }
      };
    }
  }

  static async testApplicationPasswordAuth(url: string, username: string, appPassword: string): Promise<AuthValidationResult> {
    try {
      const credentials = btoa(`${username}:${appPassword}`);
      const response = await fetch(`${url}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        mode: 'cors'
      });

      if (response.ok) {
        const userData = await response.json();
        return {
          method: 'Application Password Auth',
          success: true,
          details: {
            userInfo: userData,
            userName: userData.name || userData.username,
            message: 'Application Password authentication successful'
          }
        };
      } else {
        const errorText = await response.text();
        return {
          method: 'Application Password Auth',
          success: false,
          error: 'Authentication failed',
          details: {
            httpStatus: response.status,
            message: `HTTP ${response.status}: ${response.statusText}`,
            serverResponse: errorText
          }
        };
      }
    } catch (error) {
      return {
        method: 'Application Password Auth',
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
export const testJSONBasicAuthPlugin = JSONBasicAuthTester.testJSONBasicAuth;
