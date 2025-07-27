import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle, Loader, Youtube, RefreshCw } from 'lucide-react';
import { useYouTubeMonitoring } from '@/hooks/admin/useYouTubeMonitoring';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const YouTubeAPITester = () => {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const { runMonitoring, isRunning, lastResult } = useYouTubeMonitoring();

  const testYouTubeAPI = async () => {
    setTesting(true);
    try {
      console.log('🧪 Testing YouTube API configuration...');
      
      const { data, error } = await supabase.functions.invoke('google-cloud-quota-monitor', {
        body: { 
          test: true,
          timestamp: new Date().toISOString()
        }
      });

      if (error) {
        console.error('❌ API Test Error:', error);
        setTestResult({
          success: false,
          error: error.message || 'API test failed',
          timestamp: new Date().toISOString()
        });
        
        toast({
          title: "API Test Failed",
          description: error.message || "Failed to test YouTube API",
          variant: "destructive"
        });
      } else {
        console.log('✅ API Test Success:', data);
        setTestResult({
          success: true,
          data: data,
          timestamp: new Date().toISOString()
        });
        
        toast({
          title: "API Test Successful",
          description: `API is working correctly. Keys monitored: ${data?.summary?.keys_monitored || 0}`,
        });
      }
    } catch (error) {
      console.error('❌ Test failed:', error);
      setTestResult({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      toast({
        title: "Test Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const runFullMonitoring = async () => {
    await runMonitoring();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Youtube className="w-5 h-5 mr-2 text-red-500" />
            YouTube API Configuration Test
          </CardTitle>
          <CardDescription>
            Test your YouTube API key configuration and check for new videos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Button 
              onClick={testYouTubeAPI}
              disabled={testing}
              variant="outline"
            >
              {testing ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Testing API...
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Test API Configuration
                </>
              )}
            </Button>

            <Button 
              onClick={runFullMonitoring}
              disabled={isRunning || testing}
            >
              {isRunning ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Checking Videos...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Check for New Videos
                </>
              )}
            </Button>
          </div>

          {testResult && (
            <div className={`p-4 rounded-lg border ${
              testResult.success 
                ? 'bg-green-50 border-green-200' 
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center mb-2">
                {testResult.success ? (
                  <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 mr-2 text-red-600" />
                )}
                <h3 className="font-medium">
                  {testResult.success ? 'API Test Passed' : 'API Test Failed'}
                </h3>
              </div>
              
              {testResult.success && testResult.data && (
                <div className="space-y-1 text-sm">
                  <p>✅ YouTube API is properly configured</p>
                  <p>📊 Keys monitored: {testResult.data.summary?.keys_monitored || 0}</p>
                  <p>📈 Total quota usage: {testResult.data.summary?.usage_percentage || 0}%</p>
                </div>
              )}
              
              {testResult.error && (
                <div className="text-sm text-red-600">
                  <p>❌ Error: {testResult.error}</p>
                </div>
              )}
              
              <p className="text-xs text-gray-500 mt-2">
                {new Date(testResult.timestamp).toLocaleString()}
              </p>
            </div>
          )}

          {lastResult && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <h3 className="font-medium mb-2">Last Monitoring Results:</h3>
              <div className="space-y-1 text-sm">
                <p>Status: <span className={lastResult.success ? 'text-green-600' : 'text-red-600'}>
                  {lastResult.success ? 'Success' : 'Failed'}
                </span></p>
                {lastResult.success && (
                  <>
                    <p>Articles Created: {lastResult.articlesCreated || 0}</p>
                    <p>Videos Processed: {lastResult.processed || 0}</p>
                  </>
                )}
                {lastResult.error && (
                  <p className="text-red-600">Error: {lastResult.error}</p>
                )}
                <p className="text-xs text-gray-400">
                  Duration: {lastResult.duration} | {new Date(lastResult.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default YouTubeAPITester;