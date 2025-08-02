import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Key } from 'lucide-react';

export const YouTubeApiKeyStatus = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Key className="w-5 h-5 mr-2" />
          YouTube API Key Status
        </CardTitle>
        <CardDescription className="text-gray-300">
          YouTube API key status monitoring is temporarily disabled
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-gray-400">This feature requires database schema updates to function properly.</p>
      </CardContent>
    </Card>
  );
};