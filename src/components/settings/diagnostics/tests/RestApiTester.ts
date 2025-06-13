
import { AuthValidationResult } from '../types';

export const testRestApiAccess = async (baseUrl: string): Promise<AuthValidationResult> => {
  try {
    console.log('Testing REST API access at:', `${baseUrl}/wp-json/wp/v2/`);
    
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      }
    });

    console.log('REST API response status:', response.status);

    if (response.ok) {
      const apiData = await response.json();
      console.log('REST API data:', apiData);
      
      return {
        method: 'REST API Access',
        success: true,
        httpStatus: response.status,
        details: {
          apiNamespaces: apiData.namespaces || [],
          siteName: apiData.name,
          description: apiData.description,
          wpVersion: apiData.gmt_offset !== undefined ? 'WordPress detected' : 'Unknown',
          apiUrl: `${baseUrl}/wp-json/wp/v2/`
        }
      };
    } else {
      const errorText = await response.text();
      return {
        method: 'REST API Access',
        success: false,
        httpStatus: response.status,
        error: `REST API not accessible (HTTP ${response.status})`,
        details: { 
          status: response.status,
          responseBody: errorText.substring(0, 200)
        }
      };
    }
  } catch (error) {
    console.error('REST API test error:', error);
    return {
      method: 'REST API Access',
      success: false,
      error: `REST API connection failed: ${error instanceof Error ? error.message : 'Network error'}`,
      details: { networkError: true }
    };
  }
};
