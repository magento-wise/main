import React from 'react';
import { ArticlePipelineDebugTable } from '@/components/debug/ArticlePipelineDebugTable';

const ArticlePipelineDebug = () => {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-2">
          Article Pipeline Debug
        </h1>
        <p className="text-slate-400">
          Comprehensive debugging tools for the article generation pipeline
        </p>
      </div>
      
      <ArticlePipelineDebugTable />
    </div>
  );
};

export default ArticlePipelineDebug; 