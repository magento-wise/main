import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

const EnhancedAIToolsPage = () => {
  return (
    <div className="min-h-screen bg-zinc-900 text-white">
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <Card className="bg-zinc-800 border-zinc-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Component Temporarily Disabled
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300">
              The Enhanced AI Tools page has been temporarily disabled due to database schema updates.
              This component was referencing tables that don't exist in the current schema.
              Please contact support if you need to access this functionality.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EnhancedAIToolsPage;