
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Loader2, Key, Globe } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AuthValidationResult {
  method: string;
  success: boolean;
  error?: string;
  details?: any;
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

  const testBasicAuth = async (baseUrl: string): Promise<AuthValidationResult> => {
    try {
      const auth = btoa(`${username}:${password}`);
      
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Accept': 'application/json',
        }
      });

      if (response.ok) {
        const userData = await response.json();
        return {
          method: 'Basic Authentication',
          success: true,
          details: {
            userId: userData.id,
            userName: userData.name,
            userRoles: userData.roles
          }
        };
      } else {
        const errorData = await response.json().catch(() => ({}));
        return {
          method: 'Basic Authentication',
          success: false,
          error: `HTTP ${response.status}: ${errorData.message || 'Authentication failed'}`,
          details: { status: response.status, response: errorData }
        };
      }
    } catch (error) {
      return {
        method: 'Basic Authentication',
        success: false,
        error: `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { networkError: true }
      };
    }
  };

  const testApplicationPasswords = async (baseUrl: string): Promise<AuthValidationResult> => {
    try {
      // Test if Application Passwords are supported (WP 5.6+)
      const response = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
          'Accept': 'application/json',
          'X-WP-Application-Password': 'true'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        return {
          method: 'Application Passwords',
          success: true,
          details: {
            userId: userData.id,
            userName: userData.name,
            userRoles: userData.roles,
            appPasswordSupport: true
          }
        };
      } else {
        return {
          method: 'Application Passwords',
          success: false,
          error: `Application Passwords not supported or configured`,
          details: { status: response.status }
        };
      }
    } catch (error) {
      return {
        method: 'Application Passwords',
        success: false,
        error: `Error testing Application Passwords: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  };

  const testRestApiAccess = async (baseUrl: string): Promise<AuthValidationResult> => {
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
          method: 'REST API Access',
          success: true,
          details: {
            apiNamespace: apiData.namespaces || [],
            wpVersion: apiData.name,
            apiUrl: `${baseUrl}/wp-json/wp/v2/`
          }
        };
      } else {
        return {
          method: 'REST API Access',
          success: false,
          error: `REST API not accessible (HTTP ${response.status})`,
          details: { status: response.status }
        };
      }
    } catch (error) {
      return {
        method: 'REST API Access',
        success: false,
        error: `REST API connection failed: ${error instanceof Error ? error.message : 'Network error'}`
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

    try {
      // Test 1: REST API Access
      const apiResult = await testRestApiAccess(baseUrl);
      validationResults.push(apiResult);

      // Test 2: Basic Authentication
      const basicAuthResult = await testBasicAuth(baseUrl);
      validationResults.push(basicAuthResult);

      // Test 3: Application Passwords (if Basic Auth failed)
      if (!basicAuthResult.success) {
        const appPasswordResult = await testApplicationPasswords(baseUrl);
        validationResults.push(appPasswordResult);
      }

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
          description: "Please check your credentials and WordPress configuration.",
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
        <h3 className="text-lg font-semibold text-white">WordPress Authentication Validator</h3>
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
              Validate Connection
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
                  <Badge className={`text-xs ${getStatusColor(result.success)}`}>
                    {result.success ? 'SUCCESS' : 'FAILED'}
                  </Badge>
                </div>
                {result.error && (
                  <p className="text-sm text-red-300 mt-1">{result.error}</p>
                )}
                {result.success && result.details && (
                  <div className="text-xs text-gray-400 mt-1">
                    {result.details.userName && <div>User: {result.details.userName}</div>}
                    {result.details.userRoles && <div>Roles: {result.details.userRoles.join(', ')}</div>}
                    {result.details.wpVersion && <div>WordPress: {result.details.wpVersion}</div>}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Troubleshooting suggestions */}
          {results.some(r => !r.success) && (
            <Alert className="bg-orange-500/10 border-orange-500/20">
              <AlertTriangle className="h-4 w-4 text-orange-400" />
              <AlertDescription className="text-orange-300">
                <div className="font-semibold mb-2">Troubleshooting Suggestions:</div>
                <ul className="text-sm space-y-1 list-disc list-inside">
                  <li>Install the "JSON Basic Authentication" plugin from GitHub</li>
                  <li>Try using Application Passwords (WordPress 5.6+)</li>
                  <li>Check if security plugins are blocking REST API access</li>
                  <li>Verify your WordPress admin credentials</li>
                  <li>Ensure your WordPress site is publicly accessible</li>
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}
    </div>
  );
};
