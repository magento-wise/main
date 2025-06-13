
import { AuthValidationResult } from '../types';

export const testSecurityPluginInterference = async (baseUrl: string): Promise<AuthValidationResult> => {
  try {
    // Test for common security plugin patterns
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'AuthorityRank-Connector/1.0'
      }
    });

    const responseText = await response.text();
    
    // Check for common security plugin blocking patterns
    const securityPatterns = [
      'wordfence',
      'security',
      'blocked',
      'forbidden',
      'access denied',
      'rate limited'
    ];

    const hasSecurityBlocking = securityPatterns.some(pattern => 
      responseText.toLowerCase().includes(pattern)
    );

    return {
      method: 'Security Plugin Test',
      success: !hasSecurityBlocking,
      httpStatus: response.status,
      error: hasSecurityBlocking ? 'Security plugin may be blocking access' : undefined,
      details: { responsePreview: responseText.substring(0, 200) }
    };

  } catch (error) {
    return {
      method: 'Security Plugin Test',
      success: false,
      error: `Error testing security interference: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};
