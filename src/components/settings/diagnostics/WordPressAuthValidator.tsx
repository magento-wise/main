
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Loader2, Key, Globe, Code } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AuthValidationResult {
  method: string;
  success: boolean;
  error?: string;
  details?: any;
  httpStatus?: number;
}

interface WordPressAuthValidatorProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onValidationComplete?: (results: AuthValidationResult[]) => void;
}

export const WordPressAuthValidator: React.FC<WordPressAuthValidatorProps> = ({
  wordpressUrl,
  username,
  password,
  onValidationComplete
}) => {
  const [validating, setValidating] = useState(false);
  const [results, setResults] = useState<AuthValidationResult[]>([]);

  const normalizeUrl = (url: string): string => {
    let normalized = url.trim();
    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
      normalized = 'https://' + normalized;
    }
    return normalized.replace(/\/$/, '');
  };

  const testBasicAuthPlugin = async (baseUrl: string): Promise<AuthValidationResult> => {
    try {
      // Test the specific endpoint that the JSON Basic Auth plugin handles
      const auth = btoa(`${username}:${password}`);
      
      console.log('Testing JSON Basic Auth plugin with credentials:', { username, baseUrl });
      
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        credentials: 'omit' // Don't send cookies to avoid conflicts
      });

      console.log('Basic Auth response status:', response.status);
      console.log('Basic Auth response headers:', [...response.headers.entries()]);

      if (response.ok) {
        const userData = await response.json();
        console.log('Basic Auth success, user data:', userData);
        
        return {
          method: 'JSON Basic Authentication Plugin',
          success: true,
          httpStatus: response.status,
          details: {
            userId: userData.id,
            userName: userData.name,
            userRoles: userData.roles,
            capabilities: userData.capabilities
          }
        };
      } else {
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          errorData = { message: await response.text() || 'Unknown error' };
        }
        
        console.error('Basic Auth failed:', response.status, errorData);
        
        // Specific error handling for common issues
        let errorMessage = `HTTP ${response.status}`;
        if (response.status === 401) {
          errorMessage = 'Invalid credentials or JSON Basic Auth plugin not installed/activated';
        } else if (response.status === 403) {
          errorMessage = 'User does not have sufficient permissions';
        } else if (response.status === 404) {
          errorMessage = 'WordPress REST API not found - check if REST API is enabled';
        } else if (response.status === 500) {
          errorMessage = 'Server error - check WordPress error logs';
        }
        
        return {
          method: 'JSON Basic Authentication Plugin',
          success: false,
          httpStatus: response.status,
          error: `${errorMessage}: ${errorData.message || 'Authentication failed'}`,
          details: { 
            status: response.status, 
            response: errorData,
            possibleCauses: this.getPossibleCauses(response.status)
          }
        };
      }
    } catch (error) {
      console.error('Basic Auth network error:', error);
      return {
        method: 'JSON Basic Authentication Plugin',
        success: false,
        error: `Network error: ${error instanceof Error ? error.message : 'Connection failed'}`,
        details: { 
          networkError: true,
          errorType: error instanceof Error ? error.constructor.name : 'Unknown',
          possibleCauses: [
            'CORS blocking the request',
            'SSL certificate issues',
            'Firewall blocking the connection',
            'WordPress site not accessible'
          ]
        }
      };
    }
  };

  const getPossibleCauses = (status: number): string[] => {
    switch (status) {
      case 401:
        return [
          'JSON Basic Authentication plugin not installed',
          'Plugin not activated',
          'Incorrect username or password',
          'User account disabled'
        ];
      case 403:
        return [
          'User lacks necessary permissions',
          'Security plugin blocking access',
          'IP address not whitelisted'
        ];
      case 404:
        return [
          'REST API disabled in WordPress',
          'Permalink structure issues',
          'Plugin conflicts'
        ];
      case 500:
        return [
          'WordPress fatal error',
          'Plugin conflicts',
          'Server configuration issues',
          'Database connection problems'
        ];
      default:
        return ['Unknown server error'];
    }
  };

  const testRestApiAccess = async (baseUrl: string): Promise<AuthValidationResult> => {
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

  const testPluginDetection = async (baseUrl: string): Promise<AuthValidationResult> => {
    try {
      // Try to detect if the JSON Basic Auth plugin is installed by testing auth endpoint
      const auth = btoa(`${username}:${password}`);
      
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/users`, {
        method: 'HEAD', // Use HEAD to avoid data transfer
        headers: {
          'Authorization': `Basic ${auth}`,
        }
      });

      // Check response headers for plugin indicators
      const authHeader = response.headers.get('WWW-Authenticate');
      const serverHeader = response.headers.get('Server');
      
      let pluginDetected = false;
      let pluginIndicators = [];

      // The JSON Basic Auth plugin typically returns specific headers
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

  const runValidation = async () => {
    if (!wordpressUrl || !username || !password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details first.",
        variant: "destructive"
      });
      return;
    }

    setValidating(true);
    setResults([]);

    const baseUrl = normalizeUrl(wordpressUrl);
    const validationResults: AuthValidationResult[] = [];

    console.log('Starting WordPress validation for:', baseUrl);

    try {
      // Test 1: REST API Access
      const apiResult = await testRestApiAccess(baseUrl);
      validationResults.push(apiResult);

      // Test 2: Plugin Detection
      const pluginResult = await testPluginDetection(baseUrl);
      validationResults.push(pluginResult);

      // Test 3: JSON Basic Authentication
      const basicAuthResult = await testBasicAuthPlugin(baseUrl);
      validationResults.push(basicAuthResult);

      setResults(validationResults);
      onValidationComplete?.(validationResults);

      // Show summary toast
      const successfulAuth = validationResults.find(r => r.success && r.method.includes('Authentication'));
      if (successfulAuth) {
        toast({
          title: "Authentication Successful!",
          description: `Connected using ${successfulAuth.method}`,
        });
      } else {
        toast({
          title: "Authentication Failed",
          description: "Please check the troubleshooting suggestions below.",
          variant: "destructive"
        });
      }

    } catch (error) {
      console.error('Validation error:', error);
      toast({
        title: "Validation Error",
        description: "An unexpected error occurred during validation.",
        variant: "destructive"
      });
    } finally {
      setValidating(false);
    }
  };

  const getStatusIcon = (success: boolean) => {
    return success ? 
      <CheckCircle className="w-4 h-4 text-green-500" /> : 
      <XCircle className="w-4 h-4 text-red-500" />;
  };

  const getStatusColor = (success: boolean) => {
    return success ? 
      'bg-green-500/10 text-green-400 border-green-500/20' : 
      'bg-red-500/10 text-red-400 border-red-500/20';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">WordPress Connection Validator</h3>
        <Button
          onClick={runValidation}
          disabled={validating}
          variant="outline"
          size="sm"
          className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
        >
          {validating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Validating...
            </>
          ) : (
            <>
              <Key className="w-4 h-4 mr-2" />
              Test Connection
            </>
          )}
        </Button>
      </div>

      {results.length > 0 && (
        <div className="space-y-3">
          {results.map((result, index) => (
            <div key={index} className="flex items-start space-x-3 p-3 bg-white/5 rounded-lg">
              <div className="flex-shrink-0 mt-0.5">
                {getStatusIcon(result.success)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-white">{result.method}</h4>
                  <div className="flex items-center space-x-2">
                    {result.httpStatus && (
                      <Badge variant="outline" className="text-xs text-gray-400">
                        HTTP {result.httpStatus}
                      </Badge>
                    )}
                    <Badge className={`text-xs ${getStatusColor(result.success)}`}>
                      {result.success ? 'SUCCESS' : 'FAILED'}
                    </Badge>
                  </div>
                </div>
                {result.error && (
                  <p className="text-sm text-red-300 mt-1">{result.error}</p>
                )}
                {result.success && result.details && (
                  <div className="text-xs text-gray-400 mt-1">
                    {result.details.userName && <div>User: {result.details.userName}</div>}
                    {result.details.userRoles && <div>Roles: {result.details.userRoles.join(', ')}</div>}
                    {result.details.siteName && <div>Site: {result.details.siteName}</div>}
                    {result.details.apiNamespaces && <div>API: {result.details.apiNamespaces.join(', ')}</div>}
                  </div>
                )}
                {!result.success && result.details?.possibleCauses && (
                  <div className="text-xs text-orange-300 mt-2">
                    <div className="font-semibold">Possible causes:</div>
                    <ul className="list-disc list-inside ml-2">
                      {result.details.possibleCauses.map((cause: string, i: number) => (
                        <li key={i}>{cause}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Enhanced troubleshooting suggestions */}
          {results.some(r => !r.success) && (
            <Alert className="bg-orange-500/10 border-orange-500/20">
              <AlertTriangle className="h-4 w-4 text-orange-400" />
              <AlertDescription className="text-orange-300">
                <div className="font-semibold mb-2">Step-by-Step Fix Guide:</div>
                <div className="text-sm space-y-2">
                  <div>
                    <strong>1. Install the JSON Basic Authentication plugin:</strong>
                    <div className="ml-4 text-xs bg-black/20 p-2 rounded mt-1 font-mono">
                      Download: https://github.com/WP-API/Basic-Auth<br/>
                      Upload to: /wp-content/plugins/<br/>
                      Activate in WordPress admin → Plugins
                    </div>
                  </div>
                  <div>
                    <strong>2. Verify REST API is enabled:</strong>
                    <div className="ml-4 text-xs">
                      Visit: {normalizeUrl(wordpressUrl)}/wp-json/wp/v2/<br/>
                      You should see JSON data, not an error page
                    </div>
                  </div>
                  <div>
                    <strong>3. Check credentials:</strong>
                    <div className="ml-4 text-xs">
                      Use your WordPress admin username and password<br/>
                      Ensure the user has administrator privileges
                    </div>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}
    </div>
  );
};
