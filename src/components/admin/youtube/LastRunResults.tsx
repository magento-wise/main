
import React from 'react';
import { Badge } from '@/components/ui/badge';

interface LastRunResultsProps {
  lastResult: any;
}

const LastRunResults = ({ lastResult }: LastRunResultsProps) => {
  if (!lastResult) return null;

  return (
    <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-white font-medium">Last Run Results</h4>
        <Badge className="bg-green-500/20 text-green-400">
          {lastResult.success ? 'Success' : 'Failed'}
        </Badge>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Articles Created:</span>
          <span className="text-white">{lastResult.articlesCreated || 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Channels Processed:</span>
          <span className="text-white">{lastResult.results?.length || 0}</span>
        </div>
        {lastResult.message && (
          <p className="text-xs text-gray-400 mt-2">{lastResult.message}</p>
        )}
      </div>
    </div>
  );
};

export default LastRunResults;
