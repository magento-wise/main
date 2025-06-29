
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { RefreshCw } from 'lucide-react';

const ClaudePromptLoader = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardContent className="p-6">
        <div className="flex items-center justify-center">
          <RefreshCw className="w-4 h-4 mr-2 animate-spin text-gray-400" />
          <span className="text-gray-400">Loading prompt...</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default ClaudePromptLoader;
