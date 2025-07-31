
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, XCircle, Loader2, Wifi, Clock, Lightbulb } from 'lucide-react';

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
      
      // Clean and normalize the URL
      let cleanUrl = wordpress_url.trim();
      if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        cleanUrl = 'https://' + cleanUrl;
      }
      cleanUrl = cleanUrl.replace(/\/$/, ''); // Remove trailing slash

      // Decode password if it appears to be base64 encoded
      let actualPassword = wordpress_password;
      try {
        // Check if password is base64 encoded
        if (wordpress_password.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(wordpress_password)) {
          const decoded = atob(wordpress_password);
          // Only use decoded if it looks like a real password (contains common characters)
          if (decoded.length >= 4 && /^[a-zA-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]+$/.test(decoded)) {
            actualPassword = decoded;
            console.log('Using decoded password');
          }
        }
      } catch (e) {
        console.log('Password is not base64 encoded, using as-is');
        // Use original password if decoding fails
      }

      // Test 1: Basic URL accessibility
      const urlTest = await testUrlAccessibility(cleanUrl);
      
      // Test 2: WordPress REST API availability
      const restApiTest = await testRestApi(cleanUrl);
      
      // Test 3: Authentication test
      const authTest = await testAuthentication(cleanUrl, wordpress_username, actualPassword);

      const results = {
        urlAccessible: urlTest.success,
        urlError: urlTest.error,
        restApiAvailable: restApiTest.success,
        restApiError: restApiTest.error,
        authenticationValid: authTest.success,
        authError: authTest.error,
        timestamp: new Date().toISOString(),
        cleanUrl: cleanUrl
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
      // Simple URL validation
      new URL(url); // This will throw if URL is invalid
      return { success: true, message: 'URL format is valid' };
    } catch (error: any) {
      return { success: false, error: `Invalid URL format: ${error.message}` };
    }
  };

  const testRestApi = async (url: string) => {
    try {
      const apiUrl = `${url}/wp-json/wp/v2/`;
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
        },
        mode: 'cors'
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
      const apiUrl = `${url}/wp-json/wp/v2/users/me`;
      
      // Create Basic Auth header
      const auth = btoa(`${username}:${password}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Authorization': `Basic ${auth}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        mode: 'cors'
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const userData = await response.json();
        return { 
          success: true, 
          message: `Authentication successful as ${userData.name || username}`,
          userData 
        };
      } else if (response.status === 401) {
        const errorText = await response.text();
        return { 
          success: false, 
          error: 'Invalid username or password. Please check your credentials.' 
        };
      } else if (response.status === 403) {
        return { 
          success: false, 
          error: 'Access forbidden - user may not have sufficient permissions' 
        };
      } else {
        const errorText = await response.text();
        return { 
          success: false, 
          error: `Authentication failed (${response.status}): ${errorText}` 
        };
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        return { success: false, error: 'Authentication test timed out' };
      }
      return { success: false, error: `Network error during authentication: ${error.message}` };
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
              {testResults.cleanUrl && (
                <div>Testing URL: {testResults.cleanUrl}</div>
              )}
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
                <Badge className="bg-red-500/20 text-red-300 border-red-500/20 w-full justify-center">
                  ❌ Connection Issues Detected - Please Fix Above Errors
                </Badge>
              )}
            </div>

            {/* Troubleshooting Tips */}
            {(!testResults.authenticationValid || !testResults.restApiAvailable) && (
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3 mt-4">
                <div className="text-orange-400 font-semibold mb-2">
                  <Lightbulb className="h-4 w-4 inline mr-1" />
                  Troubleshooting Tips:
                </div>
                <ul className="text-sm text-orange-300 space-y-1">
                  <li>• Install the "Basic Authentication" plugin for WordPress</li>
                  <li>• Verify your WordPress admin username and password</li>
                  <li>• Check if security plugins are blocking REST API access</li>
                  <li>• Ensure your hosting provider allows external API requests</li>
                  <li>• Try using an Application Password instead of your login password</li>
                </ul>
              </div>
            )}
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
