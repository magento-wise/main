
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info, ExternalLink, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CorsHelpTabProps {
  wordpressUrl: string;
}

export const CorsHelpTab: React.FC<CorsHelpTabProps> = ({ wordpressUrl }) => {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const corsCode = `function enable_cors_for_api() {
    header("Access-Control-Allow-Origin: *");
    header("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE");
    header("Access-Control-Allow-Headers: Content-Type, Authorization");
}
add_action('rest_api_init', 'enable_cors_for_api');`;

  const testUrl = `${wordpressUrl.replace(/\/$/, '')}/wp-json/wp/v2/users/me`;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">CORS Issue Help</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className="bg-blue-500/10 border-blue-500/20">
          <Info className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-blue-300">
            <div className="font-semibold mb-2">What is CORS?</div>
            <p className="text-sm">
              CORS (Cross-Origin Resource Sharing) is a browser security feature that blocks requests 
              between different domains. The "Failed to fetch" error means your WordPress API is likely 
              working, but the browser is blocking the request for security reasons.
            </p>
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div>
            <h4 className="text-white font-medium mb-2">Quick Browser Test</h4>
            <p className="text-gray-300 text-sm mb-2">
              Test if your WordPress API is working by opening this URL directly in your browser:
            </p>
            <div className="flex items-center space-x-2">
              <div className="bg-black/20 p-2 rounded text-sm font-mono flex-1 break-all text-gray-300">
                {testUrl}
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => window.open(testUrl, '_blank')}
                className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
              >
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              If you see JSON data (not an error), your WordPress API is working correctly.
            </p>
          </div>

          <div>
            <h4 className="text-white font-medium mb-2">Solution 1: Add CORS Headers to WordPress</h4>
            <p className="text-gray-300 text-sm mb-2">
              Add this code to your WordPress theme's functions.php file:
            </p>
            <div className="relative">
              <pre className="bg-black/20 p-3 rounded text-sm font-mono text-gray-300 overflow-x-auto">
                {corsCode}
              </pre>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(corsCode)}
                className="absolute top-2 right-2 border-green-500/20 text-green-400 hover:bg-green-500/10"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div>
            <h4 className="text-white font-medium mb-2">Solution 2: Use a CORS Browser Extension (Testing Only)</h4>
            <div className="space-y-2 text-sm text-gray-300">
              <p>For testing purposes only, you can temporarily disable CORS:</p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li>Install "CORS Unblock" or similar Chrome extension</li>
                <li>Enable it temporarily while testing</li>
                <li><strong>Important:</strong> Disable it after testing for security</li>
              </ul>
            </div>
          </div>

          <div>
            <h4 className="text-white font-medium mb-2">Solution 3: Install WordPress CORS Plugin</h4>
            <div className="space-y-2 text-sm text-gray-300">
              <p>Use a WordPress plugin to handle CORS:</p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li>Install "CORS Plugin" from WordPress repository</li>
                <li>Configure it to allow your application's domain</li>
                <li>This is the most secure long-term solution</li>
              </ul>
            </div>
          </div>

          <Alert className="bg-green-500/10 border-green-500/20">
            <Info className="h-4 w-4 text-green-400" />
            <AlertDescription className="text-green-300">
              <div className="font-semibold mb-1">Important Note:</div>
              <p className="text-sm">
                CORS errors don't mean your WordPress setup is broken. They're actually a sign that 
                browser security is working correctly. Your WordPress API may be functioning perfectly.
              </p>
            </AlertDescription>
          </Alert>
        </div>
      </CardContent>
    </Card>
  );
};
