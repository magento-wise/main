import React from 'react';
import { ArticlePipelineDebugTable } from '@/components/debug/ArticlePipelineDebugTable';
import { YouTubeChannelMonitoringTable } from '@/components/debug/YouTubeChannelMonitoringTable';

const ArticlePipelineDebug = () => {
  return (
    <div className="w-full">
      <div className="px-6 py-4">
        <h1 className="text-2xl font-bold text-white mb-2">
          Article Pipeline Debug
        </h1>
        <p className="text-slate-400">
          Comprehensive debugging tools for the article generation pipeline
        </p>
      </div>
      
      <div className="space-y-8">
        <ArticlePipelineDebugTable />
        <YouTubeChannelMonitoringTable />
      </div>
    </div>
  );
};

export default ArticlePipelineDebug; 