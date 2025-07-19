import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

const AccessDebugger = () => {
  const { user } = useAuth();
  const [testResult, setTestResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Check owner status using React Query (same as SecurityGuard)
  const { data: ownerConfig, isLoading: ownerLoading, error: ownerError } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      console.log('🔍 Checking owner status for user:', user.id);
      
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .single();
      
      if (error) {
        console.log('❌ Owner check error:', error);
        if (error.code === 'PGRST116') {
          // No rows found
          return null;
        }
        throw error;
      }
      
      console.log('✅ Owner config found:', data);
      return data;
    },
    enabled: !!user,
    retry: 1
  });

  const testAccessViaFunction = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('check-user-access');
      
      if (error) {
        console.error('Function error:', error);
        setTestResult({ error: error.message });
      } else {
        console.log('Function result:', data);
        setTestResult(data);
      }
    } catch (error) {
      console.error('Test error:', error);
      setTestResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <Card className="mb-4 border-yellow-500 bg-yellow-50">
        <CardContent className="p-4">
          <p className="text-yellow-800">❌ No user authenticated</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-blue-500 bg-blue-50">
        <CardHeader>
          <CardTitle className="text-blue-800">🔍 Access Debugger</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold text-blue-800">Current User:</h4>
            <p className="text-sm font-mono text-blue-600">ID: {user.id}</p>
            <p className="text-sm text-blue-600">Email: {user.email}</p>
          </div>

          <div>
            <h4 className="font-semibold text-blue-800">Owner Status (via React Query):</h4>
            {ownerLoading ? (
              <p className="text-blue-600">⏳ Loading...</p>
            ) : ownerError ? (
              <p className="text-red-600">❌ Error: {ownerError.message}</p>
            ) : ownerConfig ? (
              <div>
                <p className="text-green-600">✅ You are an owner!</p>
                <p className="text-xs font-mono text-green-500">Config ID: {ownerConfig.id}</p>
              </div>
            ) : (
              <p className="text-red-600">❌ Not an owner</p>
            )}
          </div>

          <Button 
            onClick={testAccessViaFunction}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? '⏳ Testing...' : '🧪 Test Access via Edge Function'}
          </Button>

          {testResult && (
            <div>
              <h4 className="font-semibold text-blue-800">Function Test Result:</h4>
              <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify(testResult, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AccessDebugger;