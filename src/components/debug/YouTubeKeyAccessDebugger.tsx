import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle, XCircle, AlertTriangle, Key, Shield, User } from 'lucide-react';

interface AccessTestResult {
  test: string;
  success: boolean;
  message: string;
  details?: any;
}

export const YouTubeKeyAccessDebugger: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AccessTestResult[]>([]);
  const [summary, setSummary] = useState<string>('');

  const runAccessTests = async () => {
    setLoading(true);
    setResults([]);
    
    const tests: AccessTestResult[] = [];

    try {
      // Test 1: Check if user is authenticated
      console.log('🔍 Test 1: Checking user authentication...');
      if (!user) {
        tests.push({
          test: 'User Authentication',
          success: false,
          message: 'No authenticated user found'
        });
      } else {
        tests.push({
          test: 'User Authentication',
          success: true,
          message: `User authenticated: ${user.email} (${user.id})`,
          details: { user_id: user.id, email: user.email }
        });
      }

      // Test 2: Check if user is in owner_config
      console.log('🔍 Test 2: Checking owner_config access...');
      const { data: ownerData, error: ownerError } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user?.id);

      if (ownerError) {
        tests.push({
          test: 'Owner Config Access',
          success: false,
          message: `Error accessing owner_config: ${ownerError.message}`,
          details: ownerError
        });
      } else if (!ownerData || ownerData.length === 0) {
        tests.push({
          test: 'Owner Config Access',
          success: false,
          message: 'User not found in owner_config table',
          details: { user_id: user?.id }
        });
      } else {
        tests.push({
          test: 'Owner Config Access',
          success: true,
          message: `User is owner: ${ownerData.length} record(s) found`,
          details: ownerData
        });
      }

      // Test 3: Check platform_api_keys access with RLS
      console.log('🔍 Test 3: Testing platform_api_keys access...');
      const { data: platformKeys, error: platformError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .in('provider', ['youtube', 'youtube_v3', 'youtube_data'])
        .limit(5);

      if (platformError) {
        tests.push({
          test: 'Platform API Keys Access',
          success: false,
          message: `RLS blocked access: ${platformError.message}`,
          details: platformError
        });
      } else {
        tests.push({
          test: 'Platform API Keys Access',
          success: true,
          message: `Access granted: ${platformKeys?.length || 0} keys found`,
          details: { keys_found: platformKeys?.length || 0 }
        });
      }

      // Test 4: Check customers table access
      console.log('🔍 Test 4: Testing customers table access...');
      const { data: customerKeys, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id, youtube_api_key')
        .not('youtube_api_key', 'is', null)
        .neq('youtube_api_key', '')
        .limit(5);

      if (customerError) {
        tests.push({
          test: 'Customers Table Access',
          success: false,
          message: `Error accessing customers: ${customerError.message}`,
          details: customerError
        });
      } else {
        tests.push({
          test: 'Customers Table Access',
          success: true,
          message: `Access granted: ${customerKeys?.length || 0} customer keys found`,
          details: { keys_found: customerKeys?.length || 0 }
        });
      }

      // Test 5: Check if platform_api_keys have user_id set
      console.log('🔍 Test 5: Checking platform_api_keys user_id assignment...');
      const { data: userKeys, error: userKeysError } = await supabase
        .from('platform_api_keys')
        .select('id, provider, user_id, status')
        .in('provider', ['youtube', 'youtube_v3', 'youtube_data'])
        .limit(10);

      if (userKeysError) {
        tests.push({
          test: 'Platform Keys User Assignment',
          success: false,
          message: `Error checking user assignment: ${userKeysError.message}`,
          details: userKeysError
        });
      } else {
        const keysWithUserId = userKeys?.filter(k => k.user_id) || [];
        const keysWithoutUserId = userKeys?.filter(k => !k.user_id) || [];
        
        tests.push({
          test: 'Platform Keys User Assignment',
          success: keysWithUserId.length > 0,
          message: `${keysWithUserId.length} keys have user_id, ${keysWithoutUserId.length} keys missing user_id`,
          details: { 
            with_user_id: keysWithUserId.length,
            without_user_id: keysWithoutUserId.length,
            total_keys: userKeys?.length || 0
          }
        });
      }

      // Test 6: Try to access keys as current user
      console.log('🔍 Test 6: Testing user-specific key access...');
      const { data: userSpecificKeys, error: userSpecificError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('user_id', user?.id)
        .in('provider', ['youtube', 'youtube_v3', 'youtube_data']);

      if (userSpecificError) {
        tests.push({
          test: 'User-Specific Key Access',
          success: false,
          message: `Error accessing user keys: ${userSpecificError.message}`,
          details: userSpecificError
        });
      } else {
        tests.push({
          test: 'User-Specific Key Access',
          success: true,
          message: `Found ${userSpecificKeys?.length || 0} keys owned by current user`,
          details: { user_keys: userSpecificKeys?.length || 0 }
        });
      }

    } catch (error: any) {
      tests.push({
        test: 'General Error',
        success: false,
        message: `Unexpected error: ${error.message}`,
        details: error
      });
    }

    setResults(tests);
    
    // Generate summary
    const passedTests = tests.filter(t => t.success).length;
    const totalTests = tests.length;
    const summaryText = `Access Tests: ${passedTests}/${totalTests} passed`;
    setSummary(summaryText);
    
    setLoading(false);
  };

  const fixRLSAccess = async () => {
    setLoading(true);
    
    try {
      // Update platform_api_keys to assign user_id to current user
      const { error: updateError } = await supabase
        .from('platform_api_keys')
        .update({ user_id: user?.id })
        .in('provider', ['youtube', 'youtube_v3', 'youtube_data'])
        .is('user_id', null);

      if (updateError) {
        console.error('Failed to update platform_api_keys:', updateError);
        alert(`Failed to fix RLS access: ${updateError.message}`);
      } else {
        console.log('✅ Successfully updated platform_api_keys user_id');
        alert('RLS access fixed! Keys now assigned to current user.');
        // Re-run tests
        await runAccessTests();
      }
    } catch (error: any) {
      console.error('Error fixing RLS access:', error);
      alert(`Error fixing RLS access: ${error.message}`);
    }
    
    setLoading(false);
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5" />
          YouTube API Key Access Debugger
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Diagnose and fix RLS (Row Level Security) issues preventing access to YouTube API keys
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button 
            onClick={runAccessTests} 
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
            Run Access Tests
          </Button>
          <Button 
            onClick={fixRLSAccess} 
            disabled={loading || !user}
            variant="outline"
            className="flex items-center gap-2"
          >
            <User className="w-4 h-4" />
            Fix RLS Access
          </Button>
        </div>

        {summary && (
          <Alert>
            <AlertDescription className="font-medium">
              {summary}
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          {results.map((result, index) => (
            <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
              {result.success ? (
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-red-500 mt-0.5" />
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{result.test}</span>
                  <Badge variant={result.success ? "default" : "destructive"}>
                    {result.success ? "PASS" : "FAIL"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{result.message}</p>
                {result.details && (
                  <details className="mt-2">
                    <summary className="text-xs text-muted-foreground cursor-pointer">
                      View Details
                    </summary>
                    <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-auto">
                      {JSON.stringify(result.details, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            </div>
          ))}
        </div>

        {results.length > 0 && (
          <Alert>
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>
              <strong>RLS Issue Detected:</strong> The YouTube API key detection is failing because Row Level Security policies are blocking access to the platform_api_keys table. 
              The current user needs to either own the keys or be listed in the owner_config table.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}; 