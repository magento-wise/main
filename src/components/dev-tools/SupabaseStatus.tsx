import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, Loader2, Server } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const SupabaseStatus = () => {
  const [status, setStatus] = useState<'idle' | 'checking' | 'success' | 'error'>('idle');
  const [results, setResults] = useState<any>(null);

  const checkSupabaseStatus = async () => {
    setStatus('checking');
    
    try {
      const checks = {
        database: false,
        auth: false,
        edgeFunctions: false,
        storage: false
      };

      // Test database connection
      try {
        const { data, error } = await supabase
          .from('customers')
          .select('count')
          .limit(1);
        
        checks.database = !error;
        console.log('✅ Database connection:', !error);
      } catch (error) {
        console.error('❌ Database connection failed:', error);
      }

      // Test auth
      try {
        const { data, error } = await supabase.auth.getSession();
        checks.auth = !error;
        console.log('✅ Auth connection:', !error);
      } catch (error) {
        console.error('❌ Auth connection failed:', error);
      }

      // Test Edge Functions
      try {
        const { data, error } = await supabase.functions.invoke('extract-channel-avatar', {
          body: { channel_id: 'test' }
        });
        checks.edgeFunctions = !error;
        console.log('✅ Edge Functions:', !error);
      } catch (error) {
        console.error('❌ Edge Functions failed:', error);
      }

      // Test storage
      try {
        const { data, error } = await supabase.storage.listBuckets();
        checks.storage = !error;
        console.log('✅ Storage connection:', !error);
      } catch (error) {
        console.error('❌ Storage connection failed:', error);
      }

      setResults(checks);
      setStatus('success');
    } catch (error) {
      console.error('❌ Status check failed:', error);
      setStatus('error');
    }
  };

  const getStatusIcon = (check: boolean) => {
    return check ? <CheckCircle className="w-4 h-4 text-green-500" /> : <AlertCircle className="w-4 h-4 text-red-500" />;
  };

  return (
    <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Server className="w-5 h-5" />
          Supabase Status Checker
        </CardTitle>
        <p className="text-gray-300 text-sm">
          Check if Supabase services are accessible
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={checkSupabaseStatus}
          disabled={status === 'checking'}
          className="w-full"
        >
          {status === 'checking' ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Checking Status...
            </>
          ) : (
            'Check Supabase Status'
          )}
        </Button>

        {results && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-white">Service Status:</h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2">
                {getStatusIcon(results.database)}
                <span className="text-sm">Database</span>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(results.auth)}
                <span className="text-sm">Authentication</span>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(results.edgeFunctions)}
                <span className="text-sm">Edge Functions</span>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(results.storage)}
                <span className="text-sm">Storage</span>
              </div>
            </div>
            
            {!results.edgeFunctions && (
              <div className="mt-4 p-3 bg-red-900/20 border border-red-700 rounded-md">
                <p className="text-sm text-red-300">
                  <strong>Edge Functions Issue:</strong> This is likely why video processing is failing. 
                  The Supabase project may be inactive or paused.
                </p>
              </div>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="p-3 bg-red-900/20 border border-red-700 rounded-md">
            <p className="text-sm text-red-300">
              Failed to check Supabase status. Check console for details.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 