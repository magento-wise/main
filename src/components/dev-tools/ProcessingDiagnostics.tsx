import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Loader2,
  Database,
  Key,
  Globe,
  Bot
} from 'lucide-react';

interface DiagnosticResult {
  test: string;
  status: 'success' | 'error' | 'warning';
  message: string;
  details?: any;
}

export const ProcessingDiagnostics = () => {
  const { user } = useAuth();
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<DiagnosticResult[]>([]);

  const runDiagnostics = async () => {
    setIsRunning(true);
    setResults([]);
    
    const newResults: DiagnosticResult[] = [];

    try {
      // Test 1: Database Connection
      try {
        const { data, error } = await supabase
          .from('customers')
          .select('id')
          .limit(1);
        
        if (error) {
          newResults.push({
            test: 'Database Connection',
            status: 'error',
            message: 'Failed to connect to database',
            details: error
          });
        } else {
          newResults.push({
            test: 'Database Connection',
            status: 'success',
            message: 'Database connection successful'
          });
        }
      } catch (error: any) {
        newResults.push({
          test: 'Database Connection',
          status: 'error',
          message: 'Database connection failed',
          details: error.message
        });
      }

      // Test 2: YouTube API Key
      try {
        const { data: youtubeKeys, error: keyError } = await supabase
          .from('youtube_api_keys')
          .select('api_key, status')
          .eq('user_id', user?.id)
          .eq('status', 'active')
          .limit(1);

        if (keyError) {
          newResults.push({
            test: 'YouTube API Key',
            status: 'error',
            message: 'Failed to fetch YouTube API key',
            details: keyError
          });
        } else if (!youtubeKeys || youtubeKeys.length === 0) {
          newResults.push({
            test: 'YouTube API Key',
            status: 'warning',
            message: 'No active YouTube API key found for user'
          });
        } else {
          // Test the API key
          const testResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&maxResults=1&key=${youtubeKeys[0].api_key}`
          );
          
          if (testResponse.ok) {
            newResults.push({
              test: 'YouTube API Key',
              status: 'success',
              message: 'YouTube API key is valid and working'
            });
          } else {
            newResults.push({
              test: 'YouTube API Key',
              status: 'error',
              message: 'YouTube API key is invalid or has quota issues',
              details: `Status: ${testResponse.status}`
            });
          }
        }
      } catch (error: any) {
        newResults.push({
          test: 'YouTube API Key',
          status: 'error',
          message: 'YouTube API key test failed',
          details: error.message
        });
      }

      // Test 3: OpenAI API Key
      try {
        const { data: openaiKeys, error: keyError } = await supabase
          .from('openai_api_keys')
          .select('api_key, status')
          .eq('user_id', user?.id)
          .eq('status', 'active')
          .limit(1);

        if (keyError) {
          newResults.push({
            test: 'OpenAI API Key',
            status: 'error',
            message: 'Failed to fetch OpenAI API key',
            details: keyError
          });
        } else if (!openaiKeys || openaiKeys.length === 0) {
          newResults.push({
            test: 'OpenAI API Key',
            status: 'warning',
            message: 'No active OpenAI API key found for user'
          });
        } else {
          newResults.push({
            test: 'OpenAI API Key',
            status: 'success',
            message: 'OpenAI API key found'
          });
        }
      } catch (error: any) {
        newResults.push({
          test: 'OpenAI API Key',
          status: 'error',
          message: 'OpenAI API key test failed',
          details: error.message
        });
      }

      // Test 4: User Permissions
      try {
        const { data: customers, error: customerError } = await supabase
          .from('customers')
          .select('id, company')
          .eq('user_id', user?.id);

        if (customerError) {
          newResults.push({
            test: 'User Permissions',
            status: 'error',
            message: 'Failed to verify user permissions',
            details: customerError
          });
        } else if (!customers || customers.length === 0) {
          newResults.push({
            test: 'User Permissions',
            status: 'warning',
            message: 'No customer profile found for user'
          });
        } else {
          newResults.push({
            test: 'User Permissions',
            status: 'success',
            message: `User has access to ${customers.length} customer profile(s)`
          });
        }
      } catch (error: any) {
        newResults.push({
          test: 'User Permissions',
          status: 'error',
          message: 'User permissions test failed',
          details: error.message
        });
      }

      // Test 5: Edge Function Access
      try {
        const { data, error } = await supabase.functions.invoke('process-historical-videos', {
          body: {
            channel_id: 'test',
            customer_id: 'test',
            channel_name: 'test',
            time_range_days: 1,
            batch_mode: true,
            max_videos_per_batch: 1,
            user_id: user?.id
          }
        });

        if (error) {
          newResults.push({
            test: 'Edge Function Access',
            status: 'error',
            message: 'Failed to access edge functions',
            details: error
          });
        } else {
          newResults.push({
            test: 'Edge Function Access',
            status: 'success',
            message: 'Edge functions are accessible'
          });
        }
      } catch (error: any) {
        newResults.push({
          test: 'Edge Function Access',
          status: 'error',
          message: 'Edge function access test failed',
          details: error.message
        });
      }

    } catch (error: any) {
      newResults.push({
        test: 'General Diagnostics',
        status: 'error',
        message: 'Diagnostics failed',
        details: error.message
      });
    }

    setResults(newResults);
    setIsRunning(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-500/10 border-green-500/20 text-green-300';
      case 'error':
        return 'bg-red-500/10 border-red-500/20 text-red-300';
      case 'warning':
        return 'bg-yellow-500/10 border-yellow-500/20 text-yellow-300';
      default:
        return 'bg-gray-500/10 border-gray-500/20 text-gray-300';
    }
  };

  return (
    <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Database className="w-5 h-5" />
          Video Processing Diagnostics
        </CardTitle>
        <p className="text-gray-300 text-sm">
          Run diagnostics to identify issues with video processing
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={runDiagnostics} 
          disabled={isRunning}
          className="w-full"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Running Diagnostics...
            </>
          ) : (
            <>
              <Globe className="w-4 h-4 mr-2" />
              Run Diagnostics
            </>
          )}
        </Button>

        {results.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-white">Results:</h3>
            {results.map((result, index) => (
              <Alert key={index} className={getStatusColor(result.status)}>
                <div className="flex items-start gap-3">
                  {getStatusIcon(result.status)}
                  <div className="flex-1">
                    <AlertDescription className="font-medium">
                      {result.test}
                    </AlertDescription>
                    <p className="text-sm mt-1">{result.message}</p>
                    {result.details && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs opacity-70">
                          View Details
                        </summary>
                        <pre className="text-xs mt-1 p-2 bg-black/20 rounded overflow-auto">
                          {JSON.stringify(result.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              </Alert>
            ))}
          </div>
        )}

        {results.length > 0 && (
          <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <h4 className="font-semibold text-blue-300 mb-2">Common Solutions:</h4>
            <ul className="text-sm text-blue-200 space-y-1">
              <li>• Add YouTube API key in AI Tools settings</li>
              <li>• Add OpenAI API key in AI Tools settings</li>
              <li>• Check your internet connection</li>
              <li>• Ensure you have proper permissions</li>
              <li>• Contact support if issues persist</li>
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 