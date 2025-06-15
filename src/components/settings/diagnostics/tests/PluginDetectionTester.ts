
import { AuthValidationResult } from '../types';

export class PluginDetectionTester {
  static async detectWordPressPlugins(url: string): Promise<AuthValidationResult> {
    try {
      const response = await fetch(`${url}/wp-json/wp/v2/`, {
        method: 'GET',
        mode: 'cors'
      });

      if (response.ok) {
        const data = await response.json();
        const headers = Object.fromEntries(response.headers.entries());
        
        // Check for common plugin indicators
        const pluginIndicators = [];
        
        if (headers['x-powered-by']?.includes('WP')) {
          pluginIndicators.push('WordPress detected via headers');
        }
        
        if (data.namespaces) {
          pluginIndicators.push(`API namespaces: ${data.namespaces.join(', ')}`);
        }

        return {
          method: 'Plugin Detection',
          success: true,
          details: {
            indicators: pluginIndicators,
            serverHeader: headers['server'] || 'Not detected',
            wpVersion: data.wp_version || 'Unknown',
            apiNamespaces: data.namespaces || [],
            message: 'WordPress installation detected'
          }
        };
      } else {
        return {
          method: 'Plugin Detection',
          success: false,
          error: 'Could not detect WordPress',
          details: {
            httpStatus: response.status,
            message: 'WordPress API not accessible'
          }
        };
      }
    } catch (error) {
      return {
        method: 'Plugin Detection',
        success: false,
        error: 'Detection failed',
        details: {
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
}

// Export standalone functions for compatibility
export const testPluginDetection = async (url: string, username: string, password: string): Promise<AuthValidationResult> => {
  return PluginDetectionTester.detectWordPressPlugins(url);
};
