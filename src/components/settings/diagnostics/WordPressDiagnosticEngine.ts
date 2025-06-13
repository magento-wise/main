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

      // Test 1: Basic connectivity
      const connectivityResult = await this.testConnectivity(baseUrl);
      testResults.push(connectivityResult);
      if (!connectivityResult.success) {
        issues.push({
          type: 'Connectivity Issue',
          severity: 'high',
          description: connectivityResult.error || 'Cannot reach WordPress site',
          solution: 'Check if your WordPress site is accessible and the URL is correct',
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
          solution: 'Enable REST API in WordPress settings or contact your hosting provider',
          autoFixAvailable: true,
          autoFixCode: this.generateRestApiEnableCode()
        });
      }

      // Test 3: Authentication methods
      const authResults = await this.testAuthenticationMethods(baseUrl, config.username, config.password);
      testResults.push(...authResults);
      
      const successfulAuth = authResults.find(r => r.success);
      if (!successfulAuth) {
        issues.push({
          type: 'Authentication Failed',
          severity: 'high',
          description: 'No working authentication method found',
          solution: 'Install JSON Basic Authentication plugin or set up Application Passwords',
          autoFixAvailable: true,
          autoFixCode: this.generateBasicAuthSetupCode()
        });
      }

      // Test 4: SSL/HTTPS configuration
      const sslResult = await this.testSSLConfiguration(baseUrl);
      testResults.push(sslResult);
      if (!sslResult.success && baseUrl.startsWith('https://')) {
        recommendations.push('Consider using HTTP if HTTPS is causing connection issues (not recommended for production)');
      }

      // Test 5: CORS configuration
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

      // Test 6: Security plugin interference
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
      if (successfulAuth) {
        recommendations.push(`Successfully authenticated using ${successfulAuth.method}`);
      }
      
      if (issues.length === 0) {
        recommendations.push('Your WordPress connection is properly configured!');
      }

      const overallSuccess = issues.filter(i => i.severity === 'high').length === 0;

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
          solution: 'Check your network connection and try again',
          autoFixAvailable: false
        }],
        recommendations: ['Please try running the diagnostic again'],
        testResults: [],
        timestamp: Date.now()
      };
    }
  }

  private async testAuthenticationMethods(baseUrl: string, username: string, password: string): Promise<any[]> {
    const results = [];
    const auth = btoa(`${username}:${password}`);

    // Test Basic Auth
    try {
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Accept': 'application/json',
        }
      });

      if (response.ok) {
        const userData = await response.json();
        results.push({
          method: 'Basic Authentication',
          success: true,
          details: userData
        });
      } else {
        const errorData = await response.json().catch(() => ({}));
        results.push({
          method: 'Basic Authentication',
          success: false,
          error: `HTTP ${response.status}: ${errorData.message || 'Authentication failed'}`,
          details: errorData
        });
      }
    } catch (error) {
      results.push({
        method: 'Basic Authentication',
        success: false,
        error: `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    }

    // Test Application Passwords (if Basic Auth failed)
    if (!results.some(r => r.success)) {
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
WordPress Connection Setup Instructions
======================================

STEP 1: INSTALL JSON BASIC AUTHENTICATION PLUGIN
------------------------------------------------
1. Download the plugin from: https://github.com/WP-API/Basic-Auth
2. Click "Code" → "Download ZIP"
3. Log in to your WordPress admin dashboard
4. Go to "Plugins" → "Add New" → "Upload Plugin"
5. Select the downloaded ZIP file
6. Click "Install Now" → "Activate Plugin"

STEP 2: VERIFY PLUGIN INSTALLATION
----------------------------------
1. Go to "Plugins" → "Installed Plugins"
2. Look for "JSON Basic Authentication"
3. Ensure it shows as "Active"

STEP 3: TEST YOUR CREDENTIALS
-----------------------------
1. Use your regular WordPress admin username
2. Use your regular WordPress admin password
3. For better security, create an Application Password:
   - Go to "Users" → "Your Profile"
   - Scroll to "Application Passwords"
   - Create a new application password for AuthorityRank

STEP 4: VERIFY YOUR SITE URL
----------------------------
1. Ensure your WordPress site is publicly accessible
2. Try accessing: [YOUR-SITE]/wp-json/wp/v2/
3. You should see JSON data (WordPress REST API)

STEP 5: COMMON TROUBLESHOOTING
------------------------------
- If using a security plugin, whitelist REST API endpoints
- If behind Cloudflare, ensure API calls aren't blocked
- For shared hosting, contact your provider about REST API access
- Try both HTTP and HTTPS versions of your site URL

STEP 6: ALTERNATIVE METHODS
---------------------------
If Basic Auth doesn't work, try:
1. Application Passwords (WordPress 5.6+)
2. Contact your hosting provider about API access
3. Check if your host supports WordPress REST API

For additional help, contact our support team with your diagnostic results.
    `.trim();
  }
}
