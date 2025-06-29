
import React from 'react';
import { CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';

const ClaudePromptHeader = () => {
  return (
    <CardHeader>
      <CardTitle className="text-white flex items-center gap-2">
        <Zap className="w-5 h-5 text-purple-400" />
        Claude AI Enhancement Prompt
      </CardTitle>
      <CardDescription className="text-gray-300">
        Configure the system prompt used for Claude AI article enhancement. This applies to all users.
      </CardDescription>
      <div className="flex items-center gap-2">
        <Badge className="bg-purple-500/20 text-purple-400">
          Global Configuration
        </Badge>
        <Badge className="bg-blue-500/20 text-blue-400">
          Template Variables Supported
        </Badge>
      </div>
    </CardHeader>
  );
};

export default ClaudePromptHeader;
