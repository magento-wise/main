import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

export const YouTubeApiKeyCard = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Component Disabled
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-300">
          This component has been temporarily disabled due to database schema updates.
          Please contact support if you need to access this functionality.
        </p>
      </CardContent>
    </Card>
  );
};

export default YouTubeApiKeyCard;