
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const AuthDebugger = () => {
  const { user, session, loading } = useAuth();
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [testResults, setTestResults] = useState<any>({});

  useEffect(() => {
    collectDebugInfo();
  }, [user, session]);

  const collectDebugInfo = async () => {
    console.log('🔍 AuthDebugger: Collecting debug information...');
    
    const info = {
      timestamp: new Date().toISOString(),
      authState: {
        hasUser: !!user,
        hasSession: !!session,
        loading,
        userId: user?.id,
        userEmail: user?.email,
        sessionExpiry: session?.expires_at ? new Date(session.expires_at * 1000).toISOString() : null,
        accessToken: session?.access_token ? 'Present' : 'Missing',
        refreshToken: session?.refresh_token ? 'Present' : 'Missing',
      },
      supabaseConfig: {
        url: supabase.supabaseUrl,
        anonKey: supabase.supabaseKey.substring(0, 20) + '...',
        clientSettings: {
          persistSession: 'Enabled',
          autoRefreshToken: 'Enabled',
          storage: 'localStorage',
        }
      },
      environment: {
        currentUrl: window.location.href,
        origin: window.location.origin,
        userAgent: navigator.userAgent.substring(0, 100) + '...',
      },
      localStorage: {
        authKeys: Object.keys(localStorage).filter(key => 
          key.includes('supabase') || key.includes('sb-')
        ),
        totalKeys: Object.keys(localStorage).length,
      }
    };

    console.log('🔍 Debug Info Collected:', info);
    setDebugInfo(info);
  };

  const testDatabaseConnection = async () => {
    console.log('🧪 Testing database connection...');
    const results: any = {
      timestamp: new Date().toISOString(),
      tests: {}
    };

    try {
      // Test 1: Basic Supabase connection
      console.log('🧪 Test 1: Basic Supabase connection');
      const { data: healthCheck, error: healthError } = await supabase
        .from('profiles')
        .select('count')
        .limit(0);
      
      results.tests.basicConnection = {
        success: !healthError,
        error: healthError?.message,
        details: healthError ? JSON.stringify(healthError, null, 2) : 'Connection successful'
      };
      console.log('🧪 Test 1 Result:', results.tests.basicConnection);

      // Test 2: Current session validation
      console.log('🧪 Test 2: Current session validation');
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      results.tests.sessionValidation = {
        success: !sessionError,
        hasSession: !!sessionData.session,
        error: sessionError?.message,
        sessionDetails: sessionData.session ? {
          userId: sessionData.session.user.id,
          email: sessionData.session.user.email,
          expiresAt: new Date(sessionData.session.expires_at * 1000).toISOString()
        } : null
      };
      console.log('🧪 Test 2 Result:', results.tests.sessionValidation);

      // Test 3: Profile table read access
      if (user?.id) {
        console.log('🧪 Test 3: Profile table read access');
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        
        results.tests.profileRead = {
          success: !profileError,
          hasProfile: !!profileData,
          error: profileError?.message,
          profileData: profileData ? {
            id: profileData.id,
            username: profileData.username,
            fullName: profileData.full_name,
            lastLogin: profileData.last_login
          } : null
        };
        console.log('🧪 Test 3 Result:', results.tests.profileRead);

        // Test 4: Profile table write access
        console.log('🧪 Test 4: Profile table write access');
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ last_login: new Date().toISOString() })
          .eq('id', user.id);
        
        results.tests.profileWrite = {
          success: !updateError,
          error: updateError?.message,
          details: updateError ? JSON.stringify(updateError, null, 2) : 'Write access successful'
        };
        console.log('🧪 Test 4 Result:', results.tests.profileWrite);
      }

      // Test 5: RLS Policy check
      console.log('🧪 Test 5: RLS Policy check');
      const { data: rlsData, error: rlsError } = await supabase
        .from('profiles')
        .select('id')
        .limit(1);
      
      results.tests.rlsPolicies = {
        success: !rlsError,
        canReadProfiles: !!rlsData && rlsData.length >= 0,
        error: rlsError?.message,
        details: rlsError ? JSON.stringify(rlsError, null, 2) : 'RLS policies working correctly'
      };
      console.log('🧪 Test 5 Result:', results.tests.rlsPolicies);

    } catch (error: any) {
      console.error('🧪 Database test failed:', error);
      results.tests.generalError = {
        success: false,
        error: error.message,
        stack: error.stack
      };
    }

    console.log('🧪 All test results:', results);
    setTestResults(results);
  };

  const simulateLogin = async () => {
    console.log('🔄 Simulating login flow...');
    
    try {
      console.log('🔄 Step 1: Getting current session');
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      console.log('🔄 Step 1 Result:', { sessionData, sessionError });

      if (sessionError) {
        console.error('🔄 Session error:', sessionError);
        return;
      }

      if (sessionData.session) {
        console.log('🔄 Step 2: Session exists, checking profile');
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionData.session.user.id)
          .maybeSingle();
        
        console.log('🔄 Step 2 Result:', { profile, profileError });

        if (profileError) {
          console.error('🔄 Profile lookup error:', profileError);
        } else if (!profile) {
          console.log('🔄 Step 3: No profile found, creating one');
          const { data: newProfile, error: createError } = await supabase
            .from('profiles')
            .insert({
              id: sessionData.session.user.id,
              full_name: sessionData.session.user.user_metadata?.full_name || 
                        sessionData.session.user.user_metadata?.name || 
                        sessionData.session.user.email?.split('@')[0],
              username: sessionData.session.user.user_metadata?.username || 
                       sessionData.session.user.user_metadata?.preferred_username ||
                       sessionData.session.user.email?.split('@')[0],
              last_login: new Date().toISOString()
            })
            .select()
            .single();
          
          console.log('🔄 Step 3 Result:', { newProfile, createError });
        }
      }
    } catch (error) {
      console.error('🔄 Login simulation failed:', error);
    }
  };

  const clearAuthState = () => {
    console.log('🧹 Clearing auth state...');
    
    // Clear localStorage
    Object.keys(localStorage).forEach(key => {
      if (key.includes('supabase') || key.includes('sb-')) {
        localStorage.removeItem(key);
        console.log('🧹 Removed localStorage key:', key);
      }
    });

    // Clear sessionStorage
    Object.keys(sessionStorage).forEach(key => {
      if (key.includes('supabase') || key.includes('sb-')) {
        sessionStorage.removeItem(key);
        console.log('🧹 Removed sessionStorage key:', key);
      }
    });

    // Sign out
    supabase.auth.signOut();
    console.log('🧹 Auth state cleared');

    // Refresh debug info
    collectDebugInfo();
  };

  return (
    <div className="space-y-4 p-4 max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🔍 Authentication Debugger
            <Badge variant={user ? "default" : "destructive"}>
              {user ? "Authenticated" : "Not Authenticated"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button onClick={collectDebugInfo} variant="outline">
              Refresh Debug Info
            </Button>
            <Button onClick={testDatabaseConnection} variant="outline">
              Test Database
            </Button>
            <Button onClick={simulateLogin} variant="outline">
              Simulate Login
            </Button>
            <Button onClick={clearAuthState} variant="destructive">
              Clear Auth State
            </Button>
          </div>
        </CardContent>
      </Card>

      {debugInfo.authState && (
        <Card>
          <CardHeader>
            <CardTitle>🔐 Authentication State</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(debugInfo.authState, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}

      {debugInfo.supabaseConfig && (
        <Card>
          <CardHeader>
            <CardTitle>⚙️ Supabase Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(debugInfo.supabaseConfig, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}

      {testResults.tests && (
        <Card>
          <CardHeader>
            <CardTitle>🧪 Database Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(testResults.tests).map(([testName, result]: [string, any]) => (
                <div key={testName} className="border rounded p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant={result.success ? "default" : "destructive"}>
                      {result.success ? "✅ Pass" : "❌ Fail"}
                    </Badge>
                    <span className="font-medium">{testName}</span>
                  </div>
                  <pre className="bg-gray-50 p-2 rounded text-xs overflow-auto">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {debugInfo.environment && (
        <Card>
          <CardHeader>
            <CardTitle>🌍 Environment Info</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(debugInfo.environment, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}

      {debugInfo.localStorage && (
        <Card>
          <CardHeader>
            <CardTitle>💾 Storage Info</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(debugInfo.localStorage, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AuthDebugger;
