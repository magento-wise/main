import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

// Temporarily disabled Universal API Key Manager
const UniversalAPIKeyManager = () => {
  return (
    <div 
      className="min-h-screen p-6 space-y-6" 
      style={{ background: 'linear-gradient(to bottom, #2B2B2B, #1A1A1A)' }}
    >
      <Card className="bg-white/95 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <AlertTriangle className="h-6 w-6 text-orange-500" />
            Universal API Key Manager - Temporarily Disabled
          </CardTitle>
          <CardDescription>
            This feature is temporarily disabled while we update the database schema to use the youtube_api_keys table.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              The Universal API Key Manager is being updated to work with the new youtube_api_keys table structure. 
              Please use the YouTube API Keys page for now to manage your YouTube API keys.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
};

export default UniversalAPIKeyManager;