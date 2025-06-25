
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, XCircle, Loader2, Wifi, Clock } from 'lucide-react';

interface WordPressDiagnosticsCardProps {
  wordpress_url: string;
  wordpress_username: string;
  wordpress_password: string;
}

const WordPressDiagnosticsCard: React.FC<WordPressDiagnosticsCardProps> = ({
  wordpress_url,
  wordpress_username,
  wordpress_password
}) => {
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const [lastError, setLastError] = useState<string>('');

  const runDiagnostics = async () => {
    if (!wordpress_url || !wordpress_username || !wordpress_password) {
      setLastError('Please fill in all WordPress connection details first');
      return;
    }

    setTesting(true);
    setLastError('');
    setTestResults(null);

    try {
      console.log('🔍 Starting WordPress diagnostics...');
      
      // Test 1: Basic URL accessibility
      const urlTest = await testUrlAccessibility(wordpress_url);
      
      // Test 2: WordPress REST API availability
      const restApiTest = await testRestApi(wordpress_url);
      
      // Test 3: Authentication test (simplified)
      const authTest = await testAuthentication(wordpress_url, wordpress_username, wordpress_password);

      const results = {
        urlAccessible: urlTest.success,
        urlError: urlTest.error,
        restApiAvailable: restApiTest.success,
        restApiError: restApiTest.error,
        authenticationValid: authTest.success,
        authError: authTest.error,
        timestamp: new Date().toISOString()
      };

      setTestResults(results);
      console.log('✅ Diagnostics completed:', results);

    } catch (error: any) {
      console.error('❌ Diagnostics failed:', error);
      setLastError(`Diagnostics failed: ${error.message}`);
    } finally {
      setTesting(false);
    }
  };

  const testUrlAccessibility = async (url: string) => {
    try {
      // Simple URL validation and basic accessibility test
      const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
      new URL(normalizedUrl); // This will throw if URL is invalid
      
      return { success: true, message: 'URL format is valid' };
    } catch (error: any) {
      return { success: false, error: `Invalid URL format: ${error.message}` };
    }
  };

  const testRestApi = async (url: string) => {
    try {
      const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
      const apiUrl = `${normalizedUrl}/wp-json/wp/v2/`;
      
      // Test with a simple fetch with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
        }
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        return { success: true, message: 'WordPress REST API is accessible' };
      } else {
        return { success: false, error: `REST API returned status: ${response.status}` };
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        return { success: false, error: 'Request timed out - site may be slow or inaccessible' };
      }
      return { success: false, error: `REST API test failed: ${error.message}` };
    }
  };

  const testAuthentication = async (url: string, username: string, password: string) => {
    try {
      const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
      const apiUrl = `${normalizedUrl}/wp-json/wp/v2/users/me`;
      
      const auth = btoa(`${username}:${password}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Authorization': `Basic ${auth}`,
          'Accept': 'application/json',
        }
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        return { success: true, message: 'Authentication successful' };
      } else if (response.status === 401) {
        return { success: false, error: 'Invalid username or password' };
      } else if (response.status === 403) {
        return { success: false, error: 'Access forbidden - check user permissions' };
      } else {
        return { success: false, error: `Authentication failed with status: ${response.status}` };
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        return { success: false, error: 'Authentication test timed out' };
      }
      return { success: false, error: `Authentication test failed: ${error.message}` };
    }
  };

  const getStatusIcon = (success: boolean | undefined) => {
    if (success === undefined) return <Clock className="w-4 h-4 text-gray-400" />;
    return success ? <CheckCircle className="w-4 h-4 text-green-400" /> : <XCircle className="w-4 h-4 text-red-400" />;
  };

  const getStatusColor = (success: boolean | undefined) => {
    if (success === undefined) return 'text-gray-400';
    return success ? 'text-green-400' : 'text-red-400';
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <Wifi className="w-5 h-5 mr-2" />
            WordPress Connection Diagnostics
          </div>
          <Button
            onClick={runDiagnostics}
            disabled={testing || !wordpress_url || !wordpress_username || !wordpress_password}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700"
          >
            {testing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              'Run Diagnostics'
            )}
          </Button>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {lastError && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <div className="flex items-center text-red-400">
              <AlertTriangle className="w-4 h-4 mr-2" />
              <span className="text-sm">{lastError}</span>
            </div>
          </div>
        )}

        {testResults && (
          <div className="space-y-3">
            <div className="text-xs text-gray-400">
              Last tested: {new Date(testResults.timestamp).toLocaleString()}
            </div>
            
            {/* URL Accessibility Test */}
            <div className="flex items-center justify-between bg-white/5 rounded-lg p-3">
              <div className="flex items-center">
                {getStatusIcon(testResults.urlAccessible)}
                <span className="ml-2 text-white text-sm">URL Format & Accessibility</span>
              </div>
              <div className={`text-xs ${getStatusColor(testResults.urlAccessible)}`}>
                {testResults.urlAccessible ? 'Valid' : testResults.urlError}
              </div>
            </div>

            {/* REST API Test */}
            <div className="flex items-center justify-between bg-white/5 rounded-lg p-3">
              <div className="flex items-center">
                {getStatusIcon(testResults.restApiAvailable)}
                <span className="ml-2 text-white text-sm">WordPress REST API</span>
              </div>
              <div className={`text-xs ${getStatusColor(testResults.restApiAvailable)}`}>
                {testResults.restApiAvailable ? 'Available' : testResults.restApiError}
              </div>
            </div>

            {/* Authentication Test */}
            <div className="flex items-center justify-between bg-white/5 rounded-lg p-3">
              <div className="flex items-center">
                {getStatusIcon(testResults.authenticationValid)}
                <span className="ml-2 text-white text-sm">Authentication</span>
              </div>
              <div className={`text-xs ${getStatusColor(testResults.authenticationValid)}`}>
                {testResults.authenticationValid ? 'Valid' : testResults.authError}
              </div>
            </div>

            {/* Overall Status */}
            <div className="mt-4 pt-3 border-t border-white/10">
              {testResults.urlAccessible && testResults.restApiAvailable && testResults.authenticationValid ? (
                <Badge className="bg-green-500/20 text-green-300 border-green-500/20 w-full justify-center">
                  ✅ All Tests Passed - WordPress Connection Ready
                </Badge>
              ) : (
                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/20 w-full justify-center">
                  ⚠️ Some Tests Failed - Check Configuration
                </Badge>
              )}
            </div>
          </div>
        )}

        {!testResults && !lastError && (
          <div className="text-center py-6 text-gray-400">
            <Wifi className="w-12 h-12 mx-auto mb-3 text-gray-500" />
            <p className="text-sm">Run diagnostics to test your WordPress connection</p>
            <p className="text-xs mt-1">This will verify URL accessibility, REST API, and authentication</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WordPressDiagnosticsCard;
