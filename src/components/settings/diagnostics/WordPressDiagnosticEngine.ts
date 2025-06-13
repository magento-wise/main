import { toast } from '@/hooks/use-toast';

interface DiagnosticConfig {
  wordpressUrl: string;
  username: string;
  password: string;
}

interface DiagnosticIssue {
  type: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  solution?: string;
  autoFixAvailable?: boolean;
  autoFixCode?: string;
}

interface DiagnosticResult {
  overallSuccess: boolean;
  issues: DiagnosticIssue[];
  recommendations: string[];
  testResults: any[];
  timestamp: number;
}

export class WordPressDiagnosticEngine {
  constructor() {
    // Initialize any necessary resources here
  }

  private normalizeUrl(url: string): string {
    let normalized = url.trim();
    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
      normalized = 'https://' + normalized;
    }
    return normalized.replace(/\/$/, '');
  }

  private async testJSONBasicAuthPlugin(baseUrl: string, username: string, password: string): Promise<any> {
    try {
      const auth = btoa(`${username}:${password}`);
      
      console.log('Testing JSON Basic Auth plugin specifically');
      
      // Test the exact endpoint that the plugin handles
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        credentials: 'omit'
      });

      if (response.ok) {
        const userData = await response.json();
        return {
          method: 'JSON Basic Auth Plugin Test',
          success: true,
          details: {
            pluginWorking: true,
            userId: userData.id,
            userName: userData.name,
            userRoles: userData.roles,
            message: 'JSON Basic Authentication plugin is working correctly'
          }
        };
      } else {
        // Analyze the specific error
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          errorData = { message: await response.text() };
        }

        let diagnosis = 'Unknown authentication error';
        if (response.status === 401) {
          diagnosis = 'JSON Basic Authentication plugin likely not installed or not working';
        } else if (response.status === 403) {
          diagnosis = 'Authentication working but user lacks permissions';
        } else if (response.status === 404) {
          diagnosis = 'REST API endpoint not found - API may be disabled';
        }

        return {
          method: 'JSON Basic Auth Plugin Test',
          success: false,
          error: `${diagnosis} (HTTP ${response.status})`,
          details: {
            pluginWorking: false,
            httpStatus: response.status,
            diagnosis,
            serverResponse: errorData
          }
        };
      }
    } catch (error) {
      return {
        method: 'JSON Basic Auth Plugin Test',
        success: false,
        error: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: {
          pluginWorking: false,
          networkError: true
        }
      };
    }
  }

  private async testConnectivity(baseUrl: string): Promise<any> {
    try {
      const response = await fetch(baseUrl, {
        method: 'GET',
        mode: 'no-cors'
      });

      return {
        method: 'Connectivity Test',
        success: true,
        details: `Successfully connected to ${baseUrl}`
      };
    } catch (error) {
      return {
        method: 'Connectivity Test',
        success: false,
        error: `Cannot connect to ${baseUrl}: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async testRestApiAvailability(baseUrl: string): Promise<any> {
    try {
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        }
      });

      if (response.ok) {
        const apiData = await response.json();
        return {
          method: 'REST API Availability',
          success: true,
          details: `REST API is available at ${baseUrl}/wp-json/wp/v2/`,
          apiData
        };
      } else {
        return {
          method: 'REST API Availability',
          success: false,
          error: `REST API not accessible (HTTP ${response.status})`
        };
      }
    } catch (error) {
      return {
        method: 'REST API Availability',
        success: false,
        error: `REST API connection failed: ${error instanceof Error ? error.message : 'Network error'}`
      };
    }
  }

  private async testSSLConfiguration(baseUrl: string): Promise<any> {
    if (!baseUrl.startsWith('https://')) {
      return {
        method: 'SSL Configuration',
        success: true,
        details: 'SSL not required for HTTP connection'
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
        details: 'SSL is properly configured'
      };
    } catch (error) {
      return {
        method: 'SSL Configuration',
        success: false,
        error: `SSL configuration error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async testCorsConfiguration(baseUrl: string): Promise<any> {
    try {
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/`, {
        method: 'OPTIONS'
      });

      const corsHeaders = response.headers.get('Access-Control-Allow-Origin');
      const isCorsEnabled = corsHeaders !== null;

      return {
        method: 'CORS Configuration',
        success: isCorsEnabled,
        details: isCorsEnabled ? `CORS is enabled: ${corsHeaders}` : 'CORS headers not found',
        corsHeaders
      };
    } catch (error) {
      return {
        method: 'CORS Configuration',
        success: false,
        error: `CORS test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private generateJSONBasicAuthSetupCode(): string {
    return `
Steps to install JSON Basic Authentication plugin:

1. Download the plugin:
   https://github.com/WP-API/Basic-Auth

2. Install via WordPress admin:
   - Go to Plugins → Add New → Upload Plugin
   - Select the downloaded ZIP file
   - Click "Install Now" then "Activate"

3. Alternative manual installation:
   - Extract the ZIP file
   - Upload the 'basic-auth' folder to /wp-content/plugins/
   - Activate the plugin in WordPress admin

4. Verify installation:
   - The plugin should appear in your Plugins list as "JSON Basic Authentication"
   - No additional configuration is required

5. Test the connection:
   - Use your WordPress admin username and password
   - The plugin will handle REST API authentication automatically
    `.trim();
  }

  private generateRestApiEnableCode(): string {
    return `
// Enable REST API in WordPress (functions.php)
add_filter( 'rest_authentication_errors', function( $errors ) {
  return $errors;
});
    `.trim();
  }

  private generateBasicAuthSetupCode(): string {
    return `
// Install JSON Basic Authentication plugin
// 1. Download from: https://github.com/WP-API/Basic-Auth
// 2. Upload to /wp-content/plugins/
// 3. Activate in WordPress admin
    `.trim();
  }

  private generateCorsFixCode(): string {
    return `
// Fix CORS issues in WordPress (functions.php)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
    `.trim();
  }

  async runComprehensiveDiagnostic(config: DiagnosticConfig): Promise<DiagnosticResult> {
    const issues: DiagnosticIssue[] = [];
    const recommendations: string[] = [];
    const testResults: any[] = [];

    try {
      const baseUrl = this.normalizeUrl(config.wordpressUrl);

      console.log('Starting comprehensive diagnostic for:', baseUrl);

      // Test 1: Basic connectivity
      const connectivityResult = await this.testConnectivity(baseUrl);
      testResults.push(connectivityResult);
      if (!connectivityResult.success) {
        issues.push({
          type: 'Connectivity Issue',
          severity: 'high',
          description: connectivityResult.error || 'Cannot reach WordPress site',
          solution: 'Verify the WordPress URL is correct and the site is accessible',
          autoFixAvailable: false
        });
      }

      // Test 2: REST API availability
      const apiResult = await this.testRestApiAvailability(baseUrl);
      testResults.push(apiResult);
      if (!apiResult.success) {
        issues.push({
          type: 'REST API Disabled',
          severity: 'high',
          description: 'WordPress REST API is not accessible',
          solution: 'Enable REST API in WordPress settings',
          autoFixAvailable: true,
          autoFixCode: this.generateRestApiEnableCode()
        });
      }

      // Test 3: JSON Basic Auth Plugin specifically
      const jsonBasicAuthResult = await this.testJSONBasicAuthPlugin(baseUrl, config.username, config.password);
      testResults.push(jsonBasicAuthResult);
      
      if (!jsonBasicAuthResult.success) {
        const severity = jsonBasicAuthResult.details?.httpStatus === 401 ? 'high' : 'medium';
        issues.push({
          type: 'JSON Basic Auth Plugin Issue',
          severity,
          description: jsonBasicAuthResult.error || 'JSON Basic Authentication plugin not working',
          solution: 'Install and activate the JSON Basic Authentication plugin',
          autoFixAvailable: true,
          autoFixCode: this.generateJSONBasicAuthSetupCode()
        });
      } else {
        recommendations.push('JSON Basic Authentication plugin is working correctly');
      }

      // Test 4: Alternative authentication methods (only if JSON Basic Auth failed)
      if (!jsonBasicAuthResult.success) {
        const altAuthResults = await this.testAlternativeAuthMethods(baseUrl, config.username, config.password);
        testResults.push(...altAuthResults);
        
        const workingAuth = altAuthResults.find(r => r.success);
        if (workingAuth) {
          recommendations.push(`Alternative authentication working: ${workingAuth.method}`);
        } else {
          issues.push({
            type: 'No Working Authentication',
            severity: 'high',
            description: 'No authentication method is working',
            solution: 'Install JSON Basic Authentication plugin or set up Application Passwords',
            autoFixAvailable: true,
            autoFixCode: this.generateJSONBasicAuthSetupCode()
          });
        }
      }

      // Test 5: SSL/HTTPS configuration
      const sslResult = await this.testSSLConfiguration(baseUrl);
      testResults.push(sslResult);
      if (!sslResult.success && baseUrl.startsWith('https://')) {
        recommendations.push('Consider using HTTP if HTTPS is causing connection issues (not recommended for production)');
      }

      // Test 6: CORS configuration
      const corsResult = await this.testCorsConfiguration(baseUrl);
      testResults.push(corsResult);
      if (!corsResult.success) {
        issues.push({
          type: 'CORS Configuration',
          severity: 'medium',
          description: 'CORS headers may be blocking API access',
          solution: 'Configure CORS headers in WordPress or hosting settings',
          autoFixAvailable: true,
          autoFixCode: this.generateCorsFixCode()
        });
      }

      // Test 7: Security plugin interference
      const securityResult = await this.testSecurityPluginInterference(baseUrl);
      testResults.push(securityResult);
      if (!securityResult.success) {
        issues.push({
          type: 'Security Plugin Blocking',
          severity: 'medium',
          description: 'Security plugin may be blocking REST API access',
          solution: 'Whitelist REST API endpoints in your security plugin settings',
          autoFixAvailable: false
        });
      }

      // Generate additional recommendations
      if (jsonBasicAuthResult.success) {
        recommendations.push(`Successfully authenticated using JSON Basic Auth plugin`);
      }
      
      if (issues.length === 0) {
        recommendations.push('Your WordPress connection is properly configured!');
      }

      const overallSuccess = issues.filter(i => i.severity === 'high').length === 0;

      console.log('Diagnostic complete. Overall success:', overallSuccess);

      return {
        overallSuccess,
        issues,
        recommendations,
        testResults,
        timestamp: Date.now()
      };

    } catch (error) {
      console.error('Comprehensive diagnostic failed:', error);
      return {
        overallSuccess: false,
        issues: [{
          type: 'Diagnostic Error',
          severity: 'high',
          description: `Diagnostic process failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          solution: 'Check your network connection and WordPress site accessibility',
          autoFixAvailable: false
        }],
        recommendations: ['Please verify your WordPress site is accessible and try again'],
        testResults: [],
        timestamp: Date.now()
      };
    }
  }

  private async testAlternativeAuthMethods(baseUrl: string, username: string, password: string): Promise<any[]> {
    const results = [];
    const auth = btoa(`${username}:${password}`);

    // Test Application Passwords (WordPress 5.6+)
    try {
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Accept': 'application/json',
          'X-WP-Application-Password': 'true'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        results.push({
          method: 'Application Passwords',
          success: true,
          details: userData
        });
      } else {
        results.push({
          method: 'Application Passwords',
          success: false,
          error: 'Application Passwords not supported or configured'
        });
      }
    } catch (error) {
      results.push({
        method: 'Application Passwords',
        success: false,
        error: `Error testing Application Passwords: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    }

    return results;
  }

  private async testSecurityPluginInterference(baseUrl: string): Promise<any> {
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
  }

  generateSetupInstructions(): string {
    return `
WordPress Connection Setup Instructions for AuthorityRank
========================================================

STEP 1: INSTALL JSON BASIC AUTHENTICATION PLUGIN
------------------------------------------------
This is the REQUIRED plugin for AuthorityRank to connect to WordPress.

1. Download the plugin:
   → Go to: https://github.com/WP-API/Basic-Auth
   → Click "Code" → "Download ZIP"

2. Install in WordPress:
   → Log in to your WordPress admin
   → Go to "Plugins" → "Add New" → "Upload Plugin"
   → Select the downloaded ZIP file
   → Click "Install Now" → "Activate Plugin"

3. Verify installation:
   → Go to "Plugins" → "Installed Plugins"
   → Look for "JSON Basic Authentication"
   → Ensure it shows as "Active"

STEP 2: VERIFY YOUR CREDENTIALS
------------------------------
1. Use your WordPress admin username (not email)
2. Use your WordPress admin password
3. Ensure the user has administrator role

STEP 3: TEST YOUR CONNECTION
---------------------------
1. In AuthorityRank, go to Integrations
2. Enter your WordPress details
3. Click "Test Connection" in the diagnostics
4. All tests should show "SUCCESS"

STEP 4: VERIFY REST API ACCESS
-----------------------------
Test this URL in your browser:
[YOUR-WORDPRESS-URL]/wp-json/wp/v2/

You should see JSON data, not an error page.

COMMON ISSUES AND SOLUTIONS
---------------------------
❌ "401 Unauthorized" Error:
   → JSON Basic Auth plugin not installed/activated
   → Incorrect username or password
   → User lacks administrator privileges

❌ "404 Not Found" Error:
   → REST API is disabled
   → Permalink structure issues
   → Contact your hosting provider

❌ "403 Forbidden" Error:
   → Security plugin blocking access
   → Server-level restrictions
   → IP address not whitelisted

❌ Network/CORS Errors:
   → Try HTTP instead of HTTPS (temporarily)
   → Check if Cloudflare is blocking requests
   → Contact hosting provider about API access

HOSTING-SPECIFIC NOTES
---------------------
• WP Engine: Enable REST API in hosting panel
• SiteGround: May need to contact support for API access
• Cloudflare: Check security settings and rate limiting
• Shared hosting: Some providers block REST API by default

For additional support, use the AuthorityRank support system
with your diagnostic results attached.
    `.trim();
  }
}
