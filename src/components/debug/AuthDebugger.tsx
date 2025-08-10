import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, User, Shield, Database, TestTube, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface AuthTestResult {
  test: string;
  status: 'pass' | 'fail' | 'pending';
  message: string;
  details?: any;
}

export default function AuthDebugger() {
  const [testResults, setTestResults] = useState<AuthTestResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const runAuthTests = async () => {
    setLoading(true);
    setTestResults([]);

    const results: AuthTestResult[] = [];

    // Test 1: Check Supabase connection
    try {
      const { data, error } = await supabase.from('auth.users').select('count').limit(1);
      results.push({
        test: 'Supabase Connection',
        status: error ? 'fail' : 'pass',
        message: error ? `Connection failed: ${error.message}` : 'Connection successful',
        details: error
      });
    } catch (error: any) {
      results.push({
        test: 'Supabase Connection',
        status: 'fail',
        message: `Connection error: ${error.message}`,
        details: error
      });
    }

    // Test 2: Check current session
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      results.push({
        test: 'Current Session',
        status: session ? 'pass' : 'fail',
        message: session ? `Session found for user: ${session.user.email}` : 'No active session',
        details: session
      });
      if (session) {
        setCurrentUser(session.user);
      }
    } catch (error: any) {
      results.push({
        test: 'Current Session',
        status: 'fail',
        message: `Session check failed: ${error.message}`,
        details: error
      });
    }

    // Test 3: Check auth.users table access
    try {
      const { data, error } = await supabase
        .from('auth.users')
        .select('id, email, created_at')
        .limit(5);
      
      results.push({
        test: 'Auth Users Table Access',
        status: error ? 'fail' : 'pass',
        message: error ? `Access denied: ${error.message}` : `Found ${data?.length || 0} users`,
        details: data
      });
    } catch (error: any) {
      results.push({
        test: 'Auth Users Table Access',
        status: 'fail',
        message: `Access error: ${error.message}`,
        details: error
      });
    }

    // Test 4: Test sign in with test credentials
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: 'test@example.com',
        password: 'testpassword123'
      });
      
      results.push({
        test: 'Test Sign In',
        status: error && error.message.includes('Invalid login credentials') ? 'pass' : 'fail',
        message: error ? `Expected error: ${error.message}` : 'Unexpected success',
        details: error
      });
    } catch (error: any) {
      results.push({
        test: 'Test Sign In',
        status: 'fail',
        message: `Sign in test failed: ${error.message}`,
        details: error
      });
    }

    // Test 5: Check RLS status
    try {
      const { data, error } = await supabase
        .rpc('get_rls_status')
        .select('*');
      
      results.push({
        test: 'RLS Status Check',
        status: error ? 'fail' : 'pass',
        message: error ? `RLS check failed: ${error.message}` : 'RLS status accessible',
        details: data
      });
    } catch (error: any) {
      results.push({
        test: 'RLS Status Check',
        status: 'fail',
        message: `RLS check error: ${error.message}`,
        details: error
      });
    }

    setTestResults(results);
    setLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass': return 'text-green-600';
      case 'fail': return 'text-red-600';
      default: return 'text-yellow-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <TestTube className="w-4 h-4 text-green-600" />;
      case 'fail': return <AlertCircle className="w-4 h-4 text-red-600" />;
      default: return <Loader2 className="w-4 h-4 text-yellow-600 animate-spin" />;
    }
  };

  useEffect(() => {
    // Check current session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setCurrentUser(session.user);
      }
    });
  }, []);

  return (
    <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          Authentication Debugger
        </CardTitle>
        <CardDescription className="text-gray-300">
          Test authentication system and identify issues
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current User Status */}
        {currentUser && (
          <Alert className="bg-green-500/10 border-green-500/20">
            <User className="w-4 h-4 text-green-400" />
            <AlertDescription className="text-green-300">
              Currently signed in as: <strong>{currentUser.email}</strong>
            </AlertDescription>
          </Alert>
        )}

        {/* Run Tests Button */}
        <Button 
          onClick={runAuthTests} 
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <TestTube className="w-4 h-4 mr-2" />
          )}
          {loading ? 'Running Tests...' : 'Run Authentication Tests'}
        </Button>

        {/* Test Results */}
        {testResults.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-white font-medium">Test Results:</h4>
            {testResults.map((result, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-gray-700/50 rounded-lg">
                {getStatusIcon(result.status)}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-white font-medium">{result.test}</span>
                    <Badge 
                      variant={result.status === 'pass' ? 'default' : 'destructive'}
                      className="text-xs"
                    >
                      {result.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className={`text-sm ${getStatusColor(result.status)}`}>
                    {result.message}
                  </p>
                  {result.details && (
                    <details className="mt-2">
                      <summary className="text-xs text-gray-400 cursor-pointer">
                        Show Details
                      </summary>
                      <pre className="text-xs text-gray-300 mt-1 p-2 bg-gray-800 rounded overflow-auto">
                        {JSON.stringify(result.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Fix Instructions */}
        <Alert className="bg-blue-500/10 border-blue-500/20">
          <Database className="w-4 h-4 text-blue-400" />
          <AlertDescription className="text-blue-300">
            <strong>Quick Fix:</strong> If tests fail, run the <code>diagnose_auth_issues.sql</code> script in Supabase SQL Editor to fix authentication issues.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
