
import { AuthValidationResult } from '../types';

export const testCorsWorkaround = async (baseUrl: string): Promise<AuthValidationResult> => {
  try {
    // Test if we can at least reach the WordPress site
    const response = await fetch(baseUrl, {
      method: 'HEAD',
      mode: 'no-cors'
    });

    return {
      method: 'CORS Workaround Test',
      success: true,
      details: {
        message: 'WordPress site is reachable',
        recommendation: 'Site is accessible, but CORS may be blocking API requests'
      }
    };
  } catch (error) {
    return {
      method: 'CORS Workaround Test',
      success: false,
      error: `Cannot reach WordPress site: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: {
        recommendation: 'Check if the WordPress URL is correct and the site is online'
      }
    };
  }
};

export const generateCorsInstructions = (): string => {
  return `
CORS (Cross-Origin Resource Sharing) Fix Instructions:

The "Failed to fetch" error usually means CORS is blocking the request.
This is normal browser security behavior when testing from a web application.

SOLUTIONS:

1. ADD CORS HEADERS TO WORDPRESS:
   Add this to your WordPress theme's functions.php:
   
   function enable_cors_for_api() {
       header("Access-Control-Allow-Origin: *");
       header("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE");
       header("Access-Control-Allow-Headers: Content-Type, Authorization");
   }
   add_action('rest_api_init', 'enable_cors_for_api');

2. USE A CORS BROWSER EXTENSION (Testing Only):
   - Install "CORS Unblock" or similar extension
   - Enable it temporarily for testing
   - DO NOT leave this enabled for regular browsing

3. TEST DIRECTLY IN BROWSER:
   - Open: ${location.origin}/wp-json/wp/v2/
   - You should see JSON data if REST API is working
   - For authenticated endpoint: ${location.origin}/wp-json/wp/v2/users/me

4. USE WORDPRESS PLUGIN:
   - Install "CORS Plugin" from WordPress repository
   - Configure it to allow your domain

5. SERVER-SIDE TESTING:
   Use curl or Postman to test without CORS restrictions:
   curl -u username:password ${location.origin}/wp-json/wp/v2/users/me

Remember: CORS is a browser security feature. The WordPress API may be 
working perfectly, but the browser blocks cross-origin requests.
  `.trim();
};
