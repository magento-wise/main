
import { AuthValidationResult } from '../types';

export const testConnectivity = async (baseUrl: string): Promise<AuthValidationResult> => {
  try {
    const response = await fetch(baseUrl, {
      method: 'GET',
      mode: 'no-cors'
    });

    return {
      method: 'Connectivity Test',
      success: true,
      httpStatus: response.status,
      details: { message: `Successfully connected to ${baseUrl}` }
    };
  } catch (error) {
    return {
      method: 'Connectivity Test',
      success: false,
      error: `Cannot connect to ${baseUrl}: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const testSSLConfiguration = async (baseUrl: string): Promise<AuthValidationResult> => {
  if (!baseUrl.startsWith('https://')) {
    return {
      method: 'SSL Configuration',
      success: true,
      details: { message: 'SSL not required for HTTP connection' }
    };
  }

  try {
    const response = await fetch(baseUrl, {
      method: 'GET',
      mode: 'cors'
    });

    return {
      method: 'SSL Configuration',
      success: true,
      httpStatus: response.status,
      details: { message: 'SSL is properly configured' }
    };
  } catch (error) {
    return {
      method: 'SSL Configuration',
      success: false,
      error: `SSL configuration error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const testCorsConfiguration = async (baseUrl: string): Promise<AuthValidationResult> => {
  try {
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/`, {
      method: 'OPTIONS'
    });

    const corsHeaders = response.headers.get('Access-Control-Allow-Origin');
    const isCorsEnabled = corsHeaders !== null;

    return {
      method: 'CORS Configuration',
      success: isCorsEnabled,
      httpStatus: response.status,
      details: { 
        message: isCorsEnabled ? `CORS is enabled: ${corsHeaders}` : 'CORS headers not found',
        corsHeaders 
      }
    };
  } catch (error) {
    return {
      method: 'CORS Configuration',
      success: false,
      error: `CORS test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};
