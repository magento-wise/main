
export interface DiagnosticTest {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'success' | 'warning' | 'error';
  result?: any;
  error?: string;
  autoFixAvailable?: boolean;
  severity: 'low' | 'medium' | 'high';
}

export interface AuthenticationStrategy {
  primary: 'basic-auth' | 'app-passwords' | 'jwt';
  fallback: string[];
  autoDetect: boolean;
  available: string[];
}

export interface DiagnosticResult {
  overall: 'success' | 'warning' | 'error';
  tests: DiagnosticTest[];
  authStrategy: AuthenticationStrategy;
  autoFixSuggestions: AutoFixSuggestion[];
  performanceMetrics: PerformanceMetrics;
}

export interface AutoFixSuggestion {
  id: string;
  title: string;
  description: string;
  code?: string;
  instructions: string[];
  severity: 'low' | 'medium' | 'high';
  canAutoApply: boolean;
}

export interface PerformanceMetrics {
  responseTime: number;
  sslValid: boolean;
  httpToHttpsRedirect: boolean;
  compressionEnabled: boolean;
}

export class WordPressDiagnosticEngine {
  private wordpressUrl: string;
  private username: string;
  private password: string;
  private tests: DiagnosticTest[] = [];

  constructor(wordpressUrl: string, username: string, password: string) {
    this.wordpressUrl = this.normalizeUrl(wordpressUrl);
    this.username = username;
    this.password = password;
    this.initializeTests();
  }

  private normalizeUrl(url: string): string {
    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }
    return normalizedUrl.replace(/\/$/, '');
  }

  private initializeTests(): void {
    this.tests = [
      {
        id: 'basic_connectivity',
        name: 'Basic Site Connectivity',
        description: 'Testing if WordPress site is accessible',
        status: 'pending',
        severity: 'high'
      },
      {
        id: 'ssl_certificate',
        name: 'SSL Certificate Validation',
        description: 'Checking SSL certificate validity',
        status: 'pending',
        severity: 'medium'
      },
      {
        id: 'rest_api_discovery',
        name: 'REST API Discovery',
        description: 'Testing WordPress REST API availability',
        status: 'pending',
        severity: 'high'
      },
      {
        id: 'auth_method_detection',
        name: 'Authentication Method Detection',
        description: 'Detecting available authentication methods',
        status: 'pending',
        severity: 'high'
      },
      {
        id: 'basic_auth_plugin',
        name: 'Basic Auth Plugin Test',
        description: 'Testing JSON Basic Authentication plugin',
        status: 'pending',
        severity: 'medium'
      },
      {
        id: 'user_authentication',
        name: 'User Authentication Test',
        description: 'Testing user credentials and permissions',
        status: 'pending',
        severity: 'high'
      },
      {
        id: 'publishing_permissions',
        name: 'Publishing Permissions',
        description: 'Checking post creation and publishing capabilities',
        status: 'pending',
        severity: 'high'
      },
      {
        id: 'media_upload_test',
        name: 'Media Upload Test',
        description: 'Testing media upload capabilities',
        status: 'pending',
        severity: 'medium'
      }
    ];
  }

  async runComprehensiveDiagnostic(): Promise<DiagnosticResult> {
    const startTime = Date.now();
    const autoFixSuggestions: AutoFixSuggestion[] = [];

    // Step 1: Basic Connectivity
    await this.testBasicConnectivity();

    // Step 2: SSL Certificate
    await this.testSSLCertificate();

    // Step 3: REST API Discovery
    await this.testRestApiDiscovery();

    // Step 4: Authentication Method Detection
    const authStrategy = await this.detectAuthenticationMethods();

    // Step 5: Plugin-Specific Testing
    await this.testBasicAuthPlugin();

    // Step 6: User Authentication
    await this.testUserAuthentication();

    // Step 7: Permission Testing
    await this.testPublishingPermissions();
    await this.testMediaUpload();

    // Generate auto-fix suggestions
    autoFixSuggestions.push(...this.generateAutoFixSuggestions());

    const performanceMetrics: PerformanceMetrics = {
      responseTime: Date.now() - startTime,
      sslValid: this.getTestResult('ssl_certificate'),
      httpToHttpsRedirect: await this.testHttpsRedirect(),
      compressionEnabled: await this.testCompression()
    };

    const overall = this.determineOverallStatus();

    return {
      overall,
      tests: this.tests,
      authStrategy,
      autoFixSuggestions,
      performanceMetrics
    };
  }

  private async testBasicConnectivity(): Promise<void> {
    const test = this.getTest('basic_connectivity');
    test.status = 'running';

    try {
      const response = await fetch(this.wordpressUrl, {
        method: 'HEAD',
        mode: 'no-cors'
      });

      test.status = 'success';
      test.result = { accessible: true, status: response.status };
    } catch (error) {
      test.status = 'error';
      test.error = `Site not accessible: ${error instanceof Error ? error.message : 'Unknown error'}`;
      test.autoFixAvailable = true;
    }
  }

  private async testSSLCertificate(): Promise<void> {
    const test = this.getTest('ssl_certificate');
    test.status = 'running';

    try {
      if (this.wordpressUrl.startsWith('https://')) {
        const response = await fetch(this.wordpressUrl, { method: 'HEAD' });
        test.status = 'success';
        test.result = { sslValid: true, httpsEnabled: true };
      } else {
        test.status = 'warning';
        test.result = { sslValid: false, httpsEnabled: false };
        test.error = 'HTTPS not enabled';
        test.autoFixAvailable = true;
      }
    } catch (error: any) {
      if (error.message?.includes('certificate')) {
        test.status = 'error';
        test.error = 'SSL certificate issues detected';
        test.autoFixAvailable = true;
      } else {
        test.status = 'warning';
        test.error = 'Unable to verify SSL certificate';
      }
    }
  }

  private async testRestApiDiscovery(): Promise<void> {
    const test = this.getTest('rest_api_discovery');
    test.status = 'running';

    try {
      const response = await fetch(`${this.wordpressUrl}/wp-json/wp/v2/`);
      
      if (response.ok) {
        const apiData = await response.json();
        test.status = 'success';
        test.result = {
          apiAvailable: true,
          wpVersion: apiData.name || 'WordPress',
          namespaces: apiData.namespaces || []
        };
      } else {
        test.status = 'error';
        test.error = `REST API not accessible (${response.status})`;
        test.autoFixAvailable = true;
      }
    } catch (error) {
      test.status = 'error';
      test.error = `REST API connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      test.autoFixAvailable = true;
    }
  }

  private async detectAuthenticationMethods(): Promise<AuthenticationStrategy> {
    const test = this.getTest('auth_method_detection');
    test.status = 'running';

    const availableMethods: string[] = [];

    // Test Basic Auth
    if (await this.testBasicAuthAvailability()) {
      availableMethods.push('basic-auth');
    }

    // Test Application Passwords (WP 5.6+)
    if (await this.testAppPasswordsAvailability()) {
      availableMethods.push('app-passwords');
    }

    // Test JWT if available
    if (await this.testJWTAvailability()) {
      availableMethods.push('jwt');
    }

    const authStrategy: AuthenticationStrategy = {
      primary: (availableMethods[0] as any) || 'app-passwords',
      fallback: availableMethods.slice(1),
      autoDetect: true,
      available: availableMethods
    };

    test.status = availableMethods.length > 0 ? 'success' : 'warning';
    test.result = authStrategy;

    if (availableMethods.length === 0) {
      test.error = 'No authentication methods detected';
      test.autoFixAvailable = true;
    }

    return authStrategy;
  }

  private async testBasicAuthPlugin(): Promise<void> {
    const test = this.getTest('basic_auth_plugin');
    test.status = 'running';

    try {
      const response = await fetch(`${this.wordpressUrl}/wp-json/wp/v2/users/me`, {
        headers: {
          'Authorization': `Basic ${btoa(`${this.username}:${this.password}`)}`
        }
      });

      if (response.ok) {
        test.status = 'success';
        test.result = { pluginActive: true, basicAuthWorking: true };
      } else if (response.status === 401) {
        test.status = 'warning';
        test.error = 'Basic Auth plugin might be missing or credentials invalid';
        test.autoFixAvailable = true;
      } else {
        test.status = 'error';
        test.error = `Basic Auth test failed (${response.status})`;
        test.autoFixAvailable = true;
      }
    } catch (error) {
      test.status = 'error';
      test.error = `Basic Auth plugin test failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      test.autoFixAvailable = true;
    }
  }

  private async testUserAuthentication(): Promise<void> {
    const test = this.getTest('user_authentication');
    test.status = 'running';

    try {
      const auth = btoa(`${this.username}:${this.password}`);
      const response = await fetch(`${this.wordpressUrl}/wp-json/wp/v2/users/me`, {
        headers: { 'Authorization': `Basic ${auth}` }
      });

      if (response.ok) {
        const userData = await response.json();
        test.status = 'success';
        test.result = {
          authenticated: true,
          user: userData.name || this.username,
          roles: userData.roles || [],
          capabilities: userData.capabilities || {}
        };
      } else {
        test.status = 'error';
        test.error = `Authentication failed (${response.status})`;
        test.autoFixAvailable = true;
      }
    } catch (error) {
      test.status = 'error';
      test.error = `Authentication test failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }

  private async testPublishingPermissions(): Promise<void> {
    const test = this.getTest('publishing_permissions');
    test.status = 'running';

    try {
      const auth = btoa(`${this.username}:${this.password}`);
      
      // Test if user can create posts
      const response = await fetch(`${this.wordpressUrl}/wp-json/wp/v2/posts`, {
        method: 'OPTIONS',
        headers: { 'Authorization': `Basic ${auth}` }
      });

      if (response.ok) {
        const allowedMethods = response.headers.get('Allow') || '';
        const canPost = allowedMethods.includes('POST');
        
        test.status = canPost ? 'success' : 'warning';
        test.result = {
          canCreatePosts: canPost,
          allowedMethods: allowedMethods.split(',').map(m => m.trim())
        };

        if (!canPost) {
          test.error = 'User lacks post creation permissions';
          test.autoFixAvailable = true;
        }
      } else {
        test.status = 'error';
        test.error = `Permission test failed (${response.status})`;
      }
    } catch (error) {
      test.status = 'error';
      test.error = `Publishing permission test failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }

  private async testMediaUpload(): Promise<void> {
    const test = this.getTest('media_upload_test');
    test.status = 'running';

    try {
      const auth = btoa(`${this.username}:${this.password}`);
      
      // Test media endpoint accessibility
      const response = await fetch(`${this.wordpressUrl}/wp-json/wp/v2/media`, {
        method: 'OPTIONS',
        headers: { 'Authorization': `Basic ${auth}` }
      });

      if (response.ok) {
        const allowedMethods = response.headers.get('Allow') || '';
        const canUpload = allowedMethods.includes('POST');
        
        test.status = canUpload ? 'success' : 'warning';
        test.result = { canUploadMedia: canUpload };

        if (!canUpload) {
          test.error = 'Media upload permissions limited';
        }
      } else {
        test.status = 'warning';
        test.error = `Media endpoint test failed (${response.status})`;
      }
    } catch (error) {
      test.status = 'error';
      test.error = `Media upload test failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }

  // Helper methods for authentication detection
  private async testBasicAuthAvailability(): Promise<boolean> {
    try {
      const response = await fetch(`${this.wordpressUrl}/wp-json/wp/v2/users/me`, {
        headers: { 'Authorization': `Basic ${btoa('test:test')}` }
      });
      
      // If we get 401, Basic Auth is available but credentials are wrong
      // If we get 403 or other, Basic Auth might not be available
      return response.status === 401;
    } catch {
      return false;
    }
  }

  private async testAppPasswordsAvailability(): Promise<boolean> {
    try {
      // Application passwords are available in WP 5.6+ by default
      const response = await fetch(`${this.wordpressUrl}/wp-json/wp/v2/`);
      if (response.ok) {
        const data = await response.json();
        // Check if WordPress version supports app passwords
        return data.name && data.name.includes('WordPress');
      }
    } catch {
      return false;
    }
    return false;
  }

  private async testJWTAvailability(): Promise<boolean> {
    try {
      const response = await fetch(`${this.wordpressUrl}/wp-json/jwt-auth/v1/token/validate`);
      return response.status !== 404;
    } catch {
      return false;
    }
  }

  private async testHttpsRedirect(): Promise<boolean> {
    try {
      const httpUrl = this.wordpressUrl.replace('https://', 'http://');
      const response = await fetch(httpUrl, { method: 'HEAD', redirect: 'manual' });
      return response.status >= 300 && response.status < 400;
    } catch {
      return false;
    }
  }

  private async testCompression(): Promise<boolean> {
    try {
      const response = await fetch(this.wordpressUrl, {
        headers: { 'Accept-Encoding': 'gzip, deflate' }
      });
      return response.headers.get('content-encoding')?.includes('gzip') || false;
    } catch {
      return false;
    }
  }

  private generateAutoFixSuggestions(): AutoFixSuggestion[] {
    const suggestions: AutoFixSuggestion[] = [];

    this.tests.forEach(test => {
      if (test.status === 'error' || test.status === 'warning') {
        switch (test.id) {
          case 'basic_connectivity':
            suggestions.push({
              id: 'fix_connectivity',
              title: 'Fix Site Connectivity',
              description: 'Your WordPress site is not accessible. This could be due to server issues or incorrect URL.',
              instructions: [
                'Verify the WordPress URL is correct',
                'Check if the site is currently online',
                'Try using HTTPS instead of HTTP',
                'Contact your hosting provider if issues persist'
              ],
              severity: 'high',
              canAutoApply: false
            });
            break;

          case 'ssl_certificate':
            suggestions.push({
              id: 'fix_ssl',
              title: 'Enable HTTPS',
              description: 'HTTPS is recommended for security and API access.',
              instructions: [
                'Contact your hosting provider to install SSL certificate',
                'Update WordPress URL to use HTTPS',
                'Install a free SSL certificate (Let\'s Encrypt)'
              ],
              severity: 'medium',
              canAutoApply: false
            });
            break;

          case 'rest_api_discovery':
            suggestions.push({
              id: 'fix_rest_api',
              title: 'Enable WordPress REST API',
              description: 'The WordPress REST API is disabled or blocked.',
              code: `// Add to your theme's functions.php or a plugin
add_filter('rest_enabled', '__return_true');
add_filter('rest_jsonp_enabled', '__return_true');`,
              instructions: [
                'Add the provided code to your theme\'s functions.php file',
                'Or install a plugin that enables the REST API',
                'Check if security plugins are blocking API access',
                'Verify .htaccess file doesn\'t block wp-json requests'
              ],
              severity: 'high',
              canAutoApply: false
            });
            break;

          case 'basic_auth_plugin':
            suggestions.push({
              id: 'install_basic_auth',
              title: 'Install JSON Basic Authentication Plugin',
              description: 'Install the required authentication plugin for API access.',
              instructions: [
                'Download "JSON Basic Authentication" plugin',
                'Upload and activate the plugin in WordPress admin',
                'Or install via WP-CLI: wp plugin install json-basic-authentication --activate',
                'Verify the plugin is active and working'
              ],
              severity: 'medium',
              canAutoApply: false
            });
            break;

          case 'user_authentication':
            suggestions.push({
              id: 'fix_credentials',
              title: 'Fix User Credentials',
              description: 'Username or password is incorrect, or user lacks permissions.',
              instructions: [
                'Verify username and password are correct',
                'Ensure user has Administrator or Editor role',
                'Try creating a new user with Administrator privileges',
                'Check if two-factor authentication is interfering'
              ],
              severity: 'high',
              canAutoApply: false
            });
            break;
        }
      }
    });

    return suggestions;
  }

  private getTest(id: string): DiagnosticTest {
    const test = this.tests.find(t => t.id === id);
    if (!test) throw new Error(`Test ${id} not found`);
    return test;
  }

  private getTestResult(id: string): any {
    const test = this.getTest(id);
    return test.result;
  }

  private determineOverallStatus(): 'success' | 'warning' | 'error' {
    const hasErrors = this.tests.some(t => t.status === 'error' && t.severity === 'high');
    const hasWarnings = this.tests.some(t => t.status === 'warning' || t.status === 'error');
    
    if (hasErrors) return 'error';
    if (hasWarnings) return 'warning';
    return 'success';
  }
}
