import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useYouTubeProxy } from '@/hooks/useYouTubeProxy';
import { youtubeProxy } from '@/lib/youtube-proxy';
import { CheckCircle, AlertTriangle, Loader2, Youtube, Globe, Database } from 'lucide-react';
import CustomAlert from '@/components/ui/custom-alert';

export const ProxyTest: React.FC = () => {
  const [channelInput, setChannelInput] = useState('');
  const [testResults, setTestResults] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);
  
  // Custom alert state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'info' as const
  });
  
  const { validateChannel, isLoading, error } = useYouTubeProxy();

  const testYouTubeProxy = async () => {
    setIsTesting(true);
    setTestResults(null);

    try {
      // Test 1: Direct API call through proxy
      console.log('Testing YouTube API proxy...');
      const searchResult = await youtubeProxy.searchChannels('thecalumjohnsonshow', 'test-key');
      
      if (!searchResult.success) {
        throw new Error(searchResult.error || 'Proxy test failed');
      }
      
      setTestResults({
        success: true,
        proxy: 'YouTube API',
        data: searchResult.data,
        message: 'Proxy test successful'
      });

    } catch (error) {
      console.error('Proxy test failed:', error);
      setTestResults({
        success: false,
        proxy: 'YouTube API',
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Proxy test failed'
      });
    } finally {
      setIsTesting(false);
    }
  };

  const showAlert = (title: string, message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    setAlertConfig({ title, message, type });
    setAlertOpen(true);
  };

  const testChannelValidation = async () => {
    if (!channelInput.trim()) {
      showAlert('Input Required', 'Please enter a channel input', 'warning');
      return;
    }

    setIsTesting(true);
    setTestResults(null);

    try {
      const result = await validateChannel(channelInput.trim());
      
      setTestResults({
        success: result.success,
        proxy: 'Channel Validation',
        data: result,
        message: result.message
      });

    } catch (error) {
      console.error('Channel validation test failed:', error);
      setTestResults({
        success: false,
        proxy: 'Channel Validation',
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Channel validation test failed'
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white mb-2">API Proxy Test</h1>
          <p className="text-gray-400">Test the proxy functionality for YouTube API calls</p>
        </div>

        {/* Proxy Status */}
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              YouTube Proxy Status
            </CardTitle>
            <CardDescription className="text-gray-400">
              The proxy automatically uses API keys from the database
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-green-400 text-sm">Proxy Ready</span>
            </div>
            <p className="text-gray-400 text-sm">
              All YouTube API calls will go through the proxy with automatic fallback to direct calls.
            </p>
          </CardContent>
        </Card>

        {/* Test Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Youtube className="w-5 h-5 mr-2" />
                YouTube API Proxy Test
              </CardTitle>
              <CardDescription className="text-gray-400">
                Test direct API calls through the proxy
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={testYouTubeProxy}
                disabled={isTesting}
                className="w-full"
              >
                {isTesting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <Youtube className="w-4 h-4 mr-2" />
                    Test YouTube API
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Database className="w-5 h-5 mr-2" />
                Channel Validation Test
              </CardTitle>
              <CardDescription className="text-gray-400">
                Test channel validation through proxy
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="channel-input" className="text-white">Channel URL or ID</Label>
                <Input
                  id="channel-input"
                  placeholder="https://www.youtube.com/@thecalumjohnsonshow"
                  value={channelInput}
                  onChange={(e) => setChannelInput(e.target.value)}
                  className="bg-gray-700 border-gray-600 text-white"
                />
              </div>
              <Button 
                onClick={testChannelValidation}
                disabled={isTesting || !apiKey.trim() || !channelInput.trim()}
                className="w-full"
              >
                {isTesting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Validating...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Validate Channel
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Results */}
        {testResults && (
          <Card className={`${testResults.success ? 'bg-green-900/20 border-green-500/30' : 'bg-red-900/20 border-red-500/30'}`}>
            <CardHeader>
              <CardTitle className={`flex items-center ${testResults.success ? 'text-green-400' : 'text-red-400'}`}>
                {testResults.success ? (
                  <CheckCircle className="w-5 h-5 mr-2" />
                ) : (
                  <AlertTriangle className="w-5 h-5 mr-2" />
                )}
                {testResults.proxy} Test Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Badge variant={testResults.success ? "default" : "destructive"}>
                  {testResults.success ? "SUCCESS" : "FAILED"}
                </Badge>
                <span className="text-gray-300">{testResults.message}</span>
              </div>
              
              {testResults.error && (
                <Alert className="border-red-500/30 bg-red-500/10">
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                  <AlertDescription className="text-red-300">
                    {testResults.error}
                  </AlertDescription>
                </Alert>
              )}
              
              {testResults.data && (
                <div className="bg-gray-800 p-4 rounded-lg">
                  <h4 className="text-white font-semibold mb-2">Response Data:</h4>
                  <pre className="text-sm text-gray-300 overflow-auto">
                    {JSON.stringify(testResults.data, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Error Display */}
        {error && (
          <Alert className="border-red-500/30 bg-red-500/10">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <AlertDescription className="text-red-300">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Instructions */}
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">How to Test</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-gray-300">
            <p>1. Enter your YouTube Data API v3 key</p>
            <p>2. Test the direct API proxy to verify connectivity</p>
            <p>3. Test channel validation with a YouTube URL or channel ID</p>
            <p>4. Check the results to see if the proxy is working correctly</p>
          </CardContent>
        </Card>

        {/* Custom Alert */}
        <CustomAlert
          open={alertOpen}
          onOpenChange={setAlertOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.type}
          confirmText="OK"
        />
      </div>
    </div>
  );
}; 