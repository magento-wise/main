
import { AuthValidationResult } from '../types';

export const testPluginDetection = async (
  baseUrl: string,
  username: string,
  password: string
): Promise<AuthValidationResult> => {
  try {
    const auth = btoa(`${username}:${password}`);
    
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/users`, {
      method: 'HEAD',
      headers: {
        'Authorization': `Basic ${auth}`,
      }
    });

    const authHeader = response.headers.get('WWW-Authenticate');
    const serverHeader = response.headers.get('Server');
    
    let pluginDetected = false;
    let pluginIndicators = [];

    if (response.status === 401 && authHeader) {
      pluginIndicators.push('Basic auth challenge detected');
      pluginDetected = true;
    }
    
    if (response.status === 200) {
      pluginIndicators.push('Basic auth accepted');
      pluginDetected = true;
    }

    return {
      method: 'Plugin Detection',
      success: pluginDetected,
      httpStatus: response.status,
      error: pluginDetected ? undefined : 'JSON Basic Authentication plugin may not be installed',
      details: {
        indicators: pluginIndicators,
        authHeader,
        serverHeader,
        recommendation: pluginDetected ? 
          'Plugin appears to be working' : 
          'Install and activate the JSON Basic Authentication plugin'
      }
    };

  } catch (error) {
    return {
      method: 'Plugin Detection',
      success: false,
      error: `Plugin detection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: { networkError: true }
    };
  }
};
