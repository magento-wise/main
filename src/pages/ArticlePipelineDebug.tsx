import React from 'react';
import { ArticlePipelineDebugTable } from '@/components/debug/ArticlePipelineDebugTable';
import { ComprehensiveDebugTable } from '@/components/debug/ComprehensiveDebugTable';
import { YouTubeChannelMonitoringTable } from '@/components/debug/YouTubeChannelMonitoringTable';
import { ArticlePipelineDiagnostic } from '@/components/debug/ArticlePipelineDiagnostic';
import { ManualArticleGenerator } from '@/components/debug/ManualArticleGenerator';
import { NewSuggestionsDiagnostic } from '@/components/debug/NewSuggestionsDiagnostic';
import { ArticleStatusDebugger } from '@/components/debug/ArticleStatusDebugger';
import { BannerGenerationDebug } from '@/components/debug/BannerGenerationDebug';
import { LiveProcessingIndicator } from '@/components/debug/ProcessingIndicator';
import { BackgroundJobIndicator } from '@/components/debug/BackgroundJobIndicator';
import { FixStuckArticles } from '@/components/debug/FixStuckArticles';
import { ManualStuckArticleFix } from '@/components/debug/ManualStuckArticleFix';
import { DirectOwnerAccessFix } from '@/components/debug/DirectOwnerAccessFix';
import { YouTubeKeyAccessDebugger } from '@/components/debug/YouTubeKeyAccessDebugger';
import { YouTubeKeyManager } from '@/components/debug/YouTubeKeyManager';
import DebugInfo from '@/components/debug/DebugInfo';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PipelineProcessDebugger } from '@/components/debug/PipelineProcessDebugger';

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
      
      <div className="px-6 pb-6">
        <Tabs defaultValue="pipeline" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="diagnostics">Diagnostics</TabsTrigger>
            <TabsTrigger value="generation">Generation</TabsTrigger>
            <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
            <TabsTrigger value="fixes">Fixes</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>

          <TabsContent value="pipeline" className="space-y-6">
            <ComprehensiveDebugTable />
            <ArticlePipelineDebugTable />
            <PipelineProcessDebugger />
            <ArticlePipelineDiagnostic />
          </TabsContent>

          <TabsContent value="diagnostics" className="space-y-6">
            <NewSuggestionsDiagnostic />
            <ArticleStatusDebugger />
            <BannerGenerationDebug />
          </TabsContent>

          <TabsContent value="generation" className="space-y-6">
            <ManualArticleGenerator />
            <LiveProcessingIndicator />
            <BackgroundJobIndicator />
          </TabsContent>

          <TabsContent value="monitoring" className="space-y-6">
            <YouTubeChannelMonitoringTable />
            <YouTubeKeyAccessDebugger />
            <YouTubeKeyManager />
          </TabsContent>

          <TabsContent value="fixes" className="space-y-6">
            <FixStuckArticles />
            <ManualStuckArticleFix />
            <DirectOwnerAccessFix />
          </TabsContent>

          <TabsContent value="system" className="space-y-6">
            <DebugInfo />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ArticlePipelineDebug; 