
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ChevronDown, ChevronUp, Download, ExternalLink, Info } from 'lucide-react';

const SetupInstructionsPanel = () => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 mb-6">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <Info className="w-5 h-5 mr-2" />
            Enable Basic Authentication
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-white hover:bg-white/10"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </CardTitle>
        <CardDescription className="text-gray-300">
          Setup instructions for WordPress Basic Authentication plugin
        </CardDescription>
      </CardHeader>
      
      {isExpanded && (
        <CardContent className="space-y-4">
          <Alert className="bg-blue-500/10 border-blue-500/20">
            <Info className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-blue-300">
              <div className="font-semibold">WordPress Basic Authentication Required</div>
              <div className="text-sm mt-1">
                To enable secure API access, you need to install the Basic Authentication plugin on your WordPress site.
              </div>
            </AlertDescription>
          </Alert>

          <div className="space-y-6">
            {/* Step 1: Download Plugin */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-3 flex items-center">
                <span className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm mr-3">1</span>
                Download Basic Auth Plugin
              </h4>
              <div className="space-y-2 ml-9">
                <p className="text-gray-300 text-sm">
                  Download the official WordPress Basic Authentication plugin from GitHub:
                </p>
                <Button
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                  asChild
                >
                  <a href="https://github.com/WP-API/Basic-Auth" target="_blank" rel="noopener noreferrer">
                    <Download className="w-4 h-4 mr-2" />
                    Download from GitHub
                    <ExternalLink className="w-3 h-3 ml-2" />
                  </a>
                </Button>
                <p className="text-xs text-gray-400">
                  Click "Code" → "Download ZIP" to get the plugin files
                </p>
              </div>
            </div>

            {/* Step 2: Install Plugin */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-3 flex items-center">
                <span className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm mr-3">2</span>
                Install Plugin in WordPress
              </h4>
              <div className="space-y-2 ml-9">
                <ol className="text-gray-300 text-sm space-y-1 list-decimal list-inside">
                  <li>Login to your WordPress admin dashboard</li>
                  <li>Navigate to <strong>Plugins → Add New</strong></li>
                  <li>Click <strong>"Upload Plugin"</strong> at the top</li>
                  <li>Choose the downloaded ZIP file</li>
                  <li>Click <strong>"Install Now"</strong></li>
                  <li>Click <strong>"Activate Plugin"</strong> after installation</li>
                </ol>
              </div>
            </div>

            {/* Step 3: Verify Installation */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-3 flex items-center">
                <span className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm mr-3">3</span>
                Verify Installation
              </h4>
              <div className="space-y-2 ml-9">
                <p className="text-gray-300 text-sm">
                  Test that the plugin is working by visiting:
                </p>
                <code className="bg-black/20 text-green-400 px-2 py-1 rounded text-xs block">
                  https://yoursite.com/wp-json/wp/v2/posts
                </code>
                <p className="text-xs text-gray-400">
                  You should see a JSON response with your site's posts
                </p>
              </div>
            </div>

            {/* Troubleshooting */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-3 flex items-center">
                <span className="bg-yellow-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm mr-3">!</span>
                Troubleshooting Tips
              </h4>
              <div className="space-y-2 ml-9">
                <ul className="text-gray-300 text-sm space-y-1 list-disc list-inside">
                  <li><strong>404 Error:</strong> Ensure permalink structure is not set to "Plain"</li>
                  <li><strong>Plugin Not Found:</strong> Check if WordPress version is 4.4 or higher</li>
                  <li><strong>Authentication Failed:</strong> Use Application Password, not regular password</li>
                  <li><strong>Permission Denied:</strong> Ensure user has "publish_posts" capability</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default SetupInstructionsPanel;
