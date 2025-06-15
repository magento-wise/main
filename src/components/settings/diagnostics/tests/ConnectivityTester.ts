
import { AuthValidationResult } from '../types';

export class ConnectivityTester {
  static async testBasicConnectivity(url: string): Promise<AuthValidationResult> {
    try {
      const response = await fetch(`${url}/wp-json/wp/v2/`, {
        method: 'GET',
        mode: 'cors'
      });

      return {
        method: 'Connectivity Test',
        success: response.ok,
        details: {
          httpStatus: response.status,
          corsHeaders: true,
          message: response.ok ? 'WordPress API is accessible' : 'API not accessible'
        }
      };
    } catch (error) {
      return {
        method: 'Connectivity Test',
        success: false,
        error: 'Connection failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error',
          networkError: true
        }
      };
    }
  }

  static async testCorsHeaders(url: string): Promise<AuthValidationResult> {
    try {
      const response = await fetch(`${url}/wp-json/wp/v2/`, {
        method: 'GET',
        mode: 'cors'
      });

      const corsHeaders = response.headers.get('Access-Control-Allow-Origin') !== null;

      return {
        method: 'CORS Headers Test',
        success: corsHeaders,
        details: {
          httpStatus: response.status,
          corsHeaders: corsHeaders,
          message: corsHeaders ? 'CORS headers present' : 'CORS headers missing'
        }
      };
    } catch (error) {
      return {
        method: 'CORS Headers Test',
        success: false,
        error: 'CORS test failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error',
          corsHeaders: false
        }
      };
    }
  }

  static async testApiEndpoint(url: string, endpoint: string): Promise<AuthValidationResult> {
    try {
      const response = await fetch(`${url}/wp-json/wp/v2${endpoint}`, {
        method: 'GET',
        mode: 'cors'
      });

      return {
        method: `API Endpoint Test (${endpoint})`,
        success: response.ok,
        details: {
          httpStatus: response.status,
          message: response.ok ? `Endpoint ${endpoint} accessible` : `Endpoint ${endpoint} not accessible`,
          status: response.status.toString()
        }
      };
    } catch (error) {
      return {
        method: `API Endpoint Test (${endpoint})`,
        success: false,
        error: 'Endpoint test failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
}

// Export standalone functions for compatibility
export const testConnectivity = ConnectivityTester.testBasicConnectivity;
export const testSSLConfiguration = async (url: string): Promise<AuthValidationResult> => {
  const isHttps = url.startsWith('https://');
  
  return {
    method: 'SSL Configuration Test',
    success: isHttps,
    details: {
      message: isHttps ? 'Site uses HTTPS' : 'Site uses HTTP (consider upgrading to HTTPS)',
      recommendation: isHttps ? 'SSL properly configured' : 'Upgrade to HTTPS for better security'
    }
  };
};
export const testCorsConfiguration = ConnectivityTester.testCorsHeaders;
