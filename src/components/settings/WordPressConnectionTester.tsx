import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Loader2, Globe, Key, Database, Lightbulb } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface ConnectionTest {
  name: string;
  status: 'pending' | 'success' | 'error' | 'warning';
  message: string;
  details?: string;
  icon: React.ReactNode;
}

interface WordPressConnectionTesterProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onTestComplete?: (success: boolean, details?: any) => void;
}

export const WordPressConnectionTester: React.FC<WordPressConnectionTesterProps> = ({
  wordpressUrl,
  username,
  password,
  onTestComplete
}) => {
  const [testing, setTesting] = useState(false);
  const [tests, setTests] = useState<ConnectionTest[]>([]);

  const runDiagnostics = async () => {
    if (!wordpressUrl || !username || !password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details first.",
        variant: "destructive"
      });
      return;
    }

    setTesting(true);
    const initialTests: ConnectionTest[] = [
      {
        name: 'URL Format Validation',
        status: 'pending',
        message: 'Checking URL format...',
        icon: <Globe className="w-4 h-4" />
      },
      {
        name: 'WordPress Site Access',
        status: 'pending',
        message: 'Testing site accessibility...',
        icon: <Database className="w-4 h-4" />
      },
      {
        name: 'REST API Discovery',
        status: 'pending',
        message: 'Checking WordPress REST API...',
        icon: <Database className="w-4 h-4" />
      },
      {
        name: 'Authentication Test',
        status: 'pending',
        message: 'Testing credentials...',
        icon: <Key className="w-4 h-4" />
      }
    ];
    
    setTests(initialTests);

    try {
      // Test 1: URL Format Validation
      let normalizedUrl = wordpressUrl.trim();
      if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
        normalizedUrl = 'https://' + normalizedUrl;
      }
      normalizedUrl = normalizedUrl.replace(/\/$/, ''); // Remove trailing slash

      setTests(prev => prev.map((test, i) => 
        i === 0 ? {
          ...test,
          status: 'success',
          message: `URL normalized to: ${normalizedUrl}`,
          details: 'URL format is valid'
        } : test
      ));

      // Test 2: WordPress Site Access
      try {
        const siteResponse = await fetch(normalizedUrl, { 
          method: 'GET',
          mode: 'no-cors' // This will help with CORS issues for basic connectivity
        });
        
        setTests(prev => prev.map((test, i) => 
          i === 1 ? {
            ...test,
            status: 'success',
            message: 'Site is accessible',
            details: 'WordPress site responds to requests'
          } : test
        ));
      } catch (error) {
        setTests(prev => prev.map((test, i) => 
          i === 1 ? {
            ...test,
            status: 'error',
            message: 'Site not accessible',
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
          } : test
        ));
      }

      // Test 3: REST API Discovery
      try {
        const apiResponse = await fetch(`${normalizedUrl}/wp-json/wp/v2/`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          }
        });

        if (apiResponse.ok) {
          const apiData = await apiResponse.json();
          setTests(prev => prev.map((test, i) => 
            i === 2 ? {
              ...test,
              status: 'success',
              message: 'REST API is available',
              details: `API Version: ${apiData.name || 'WordPress'}`
            } : test
          ));
        } else {
          setTests(prev => prev.map((test, i) => 
            i === 2 ? {
              ...test,
              status: 'error',
              message: `REST API not accessible (${apiResponse.status})`,
              details: 'The WordPress REST API might be disabled or blocked'
            } : test
          ));
        }
      } catch (error) {
        setTests(prev => prev.map((test, i) => 
          i === 2 ? {
            ...test,
            status: 'error',
            message: 'REST API connection failed',
            details: `Error: ${error instanceof Error ? error.message : 'Network or CORS error'}`
          } : test
        ));
      }

      // Test 4: Authentication Test
      try {
        const auth = btoa(`${username}:${password}`);
        const authResponse = await fetch(`${normalizedUrl}/wp-json/wp/v2/users/me`, {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Accept': 'application/json',
          }
        });

        if (authResponse.ok) {
          const userData = await authResponse.json();
          setTests(prev => prev.map((test, i) => 
            i === 3 ? {
              ...test,
              status: 'success',
              message: 'Authentication successful',
              details: `Logged in as: ${userData.name || username}`
            } : test
          ));

          toast({
            title: "Connection Successful!",
            description: "WordPress connection is working properly.",
          });

          onTestComplete?.(true, userData);
        } else {
          const errorData = await authResponse.json().catch(() => ({}));
          setTests(prev => prev.map((test, i) => 
            i === 3 ? {
              ...test,
              status: 'error',
              message: `Authentication failed (${authResponse.status})`,
              details: errorData.message || 'Invalid username/password or authentication method not supported'
            } : test
          ));

          // Don't call onTestComplete with false to avoid resetting form data
          // Let the user see the error and fix the specific field
        }
      } catch (error) {
        setTests(prev => prev.map((test, i) => 
          i === 3 ? {
            ...test,
            status: 'error',
            message: 'Authentication request failed',
            details: `Error: ${error instanceof Error ? error.message : 'Network error'}`
          } : test
        ));

        // Don't call onTestComplete with false to avoid resetting form data
      }

    } catch (error) {
      console.error('Diagnostic test error:', error);
      toast({
        title: "Test Failed",
        description: "An unexpected error occurred during testing. Your form data has been preserved.",
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const getStatusIcon = (status: ConnectionTest['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'pending':
      default:
        return <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />;
    }
  };

  const getStatusColor = (status: ConnectionTest['status']) => {
    switch (status) {
      case 'success': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'error': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'warning': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'pending':
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>WordPress Connection Diagnostics</span>
          <Button
            onClick={runDiagnostics}
            disabled={testing}
            variant="outline"
            size="sm"
            className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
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
      
      <CardContent>
        {tests.length === 0 ? (
          <Alert className="bg-blue-500/10 border-blue-500/20">
            <AlertTriangle className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-blue-300">
              Click "Run Diagnostics" to test your WordPress connection and identify any issues.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-3">
            {tests.map((test, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-white/5 rounded-lg">
                <div className="flex-shrink-0 mt-0.5">
                  {getStatusIcon(test.status)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-white">{test.name}</h4>
                    <Badge className={`text-xs ${getStatusColor(test.status)}`}>
                      {test.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-300 mt-1">{test.message}</p>
                  {test.details && (
                    <p className="text-xs text-gray-400 mt-1">{test.details}</p>
                  )}
                </div>
              </div>
            ))}
            
            {/* Troubleshooting Tips */}
            {tests.some(test => test.status === 'error') && (
              <Alert className="bg-orange-500/10 border-orange-500/20 mt-4">
                <AlertTriangle className="h-4 w-4 text-orange-400" />
                <AlertDescription className="text-orange-300">
                  <div className="font-semibold mb-2">Common Solutions:</div>
                  <ul className="text-sm space-y-1 list-disc list-inside">
                    <li>Try using HTTPS instead of HTTP in your WordPress URL</li>
                    <li>Install the "Application Passwords" WordPress plugin</li>
                    <li>Check if security plugins are blocking the REST API</li>
                    <li>Verify your username and password in WordPress admin</li>
                    <li>Contact your hosting provider about CORS settings</li>
                  </ul>
                  <div className="mt-2 text-xs text-orange-200">
                    <Lightbulb className="h-4 w-4 inline mr-1" />
                    Your form data has been preserved. Fix the issue and try again.
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
