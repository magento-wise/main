
import React from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import ArticlePipelineContent from '@/components/pipeline/ArticlePipelineContent';

const ArticlePipeline = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 p-4 border-b border-white/10">
            <SidebarTrigger className="text-white hover:bg-white/10" />
            <h1 className="text-2xl font-bold text-white">Article Pipeline</h1>
          </div>
          
          <div className="flex-1 overflow-auto p-6">
            <ArticlePipelineContent />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default ArticlePipeline;
