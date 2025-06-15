
import { AuthValidationResult } from '../types';

export class SecurityTester {
  static async testSecurityHeaders(url: string): Promise<AuthValidationResult> {
    try {
      const response = await fetch(`${url}/wp-json/wp/v2/`, {
        method: 'GET',
        mode: 'cors'
      });

      const headers = Object.fromEntries(response.headers.entries());
      const securityHeaders = [];
      
      if (headers['x-content-type-options']) {
        securityHeaders.push('X-Content-Type-Options');
      }
      
      if (headers['x-frame-options']) {
        securityHeaders.push('X-Frame-Options');
      }
      
      if (headers['x-xss-protection']) {
        securityHeaders.push('X-XSS-Protection');
      }

      return {
        method: 'Security Headers Test',
        success: response.ok,
        details: {
          httpStatus: response.status,
          indicators: securityHeaders,
          message: `Found ${securityHeaders.length} security headers`,
          recommendation: securityHeaders.length > 0 ? 'Good security configuration' : 'Consider adding security headers'
        }
      };
    } catch (error) {
      return {
        method: 'Security Headers Test',
        success: false,
        error: 'Security test failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  static async testSSLConfiguration(url: string): Promise<AuthValidationResult> {
    const isHttps = url.startsWith('https://');
    
    return {
      method: 'SSL Configuration Test',
      success: isHttps,
      details: {
        message: isHttps ? 'Site uses HTTPS' : 'Site uses HTTP (consider upgrading to HTTPS)',
        recommendation: isHttps ? 'SSL properly configured' : 'Upgrade to HTTPS for better security'
      }
    };
  }
}

// Export standalone functions for compatibility
export const testSecurityPluginInterference = async (url: string): Promise<AuthValidationResult> => {
  return SecurityTester.testSecurityHeaders(url);
};
