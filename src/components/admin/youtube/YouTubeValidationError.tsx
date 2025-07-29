import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ExternalLink, Settings } from 'lucide-react';

interface YouTubeValidationErrorProps {
  error: string;
  onRetry?: () => void;
  onConfigure?: () => void;
}

const YouTubeValidationError = ({ error, onRetry, onConfigure }: YouTubeValidationErrorProps) => {
  const isApiKeyError = error.includes('API key') || error.includes('quota');
  const isNoKeysError = error.includes('No active YouTube API keys');

  return (
    <Card className="bg-red-500/10 border-red-500/20">
      <CardHeader>
        <CardTitle className="text-red-400 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Channel Validation Failed
        </CardTitle>
        <CardDescription className="text-red-300">
          {error}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isApiKeyError && (
          <div className="space-y-3">
            <div className="text-sm text-red-300">
              <p className="font-medium mb-2">To fix this issue:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Go to the{' '}
                  <a 
                    href="https://console.cloud.google.com/apis/credentials" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 underline flex items-center gap-1 inline"
                  >
                    Google Cloud Console
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
                <li>Create a new project or select an existing one</li>
                <li>Enable the YouTube Data API v3</li>
                <li>Create credentials (API key)</li>
                <li>Add the API key in the YouTube Management section</li>
              </ol>
            </div>
            
            <div className="flex gap-2">
              {onConfigure && (
                <Button 
                  onClick={onConfigure}
                  variant="outline"
                  className="border-red-400 text-red-400 hover:bg-red-400/10"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Configure API Keys
                </Button>
              )}
              {onRetry && (
                <Button 
                  onClick={onRetry}
                  variant="outline"
                  className="border-blue-400 text-blue-400 hover:bg-blue-400/10"
                >
                  Try Again
                </Button>
              )}
            </div>
          </div>
        )}

        {isNoKeysError && (
          <div className="space-y-3">
            <div className="text-sm text-red-300">
              <p className="font-medium mb-2">No YouTube API keys are configured.</p>
              <p>You need to add at least one YouTube Data API v3 key to enable channel validation.</p>
            </div>
            
            <div className="flex gap-2">
              {onConfigure && (
                <Button 
                  onClick={onConfigure}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Add API Key
                </Button>
              )}
            </div>
          </div>
        )}

        {!isApiKeyError && !isNoKeysError && (
          <div className="space-y-3">
            <div className="text-sm text-red-300">
              <p>An unexpected error occurred during channel validation.</p>
            </div>
            
            <div className="flex gap-2">
              {onRetry && (
                <Button 
                  onClick={onRetry}
                  variant="outline"
                  className="border-blue-400 text-blue-400 hover:bg-blue-400/10"
                >
                  Try Again
                </Button>
              )}
            </div>
          </div>
        )}

        <div className="text-xs text-red-400/70 bg-red-500/5 p-3 rounded-lg">
          <p className="font-medium mb-1">💡 Quick Setup Guide:</p>
          <ul className="space-y-1">
            <li>• YouTube Data API v3 is required for channel validation</li>
            <li>• Each API key has a daily quota of 10,000 units</li>
            <li>• You can add multiple API keys for redundancy</li>
            <li>• API keys are validated before being saved</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default YouTubeValidationError; 