
import React from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import DeveloperOnlyFeature from '@/components/social/DeveloperOnlyFeature';
import PromptCenterContent from '@/components/prompt-center/PromptCenterContent';

const PromptCenter = () => {
  return (
    <DeveloperOnlyFeature>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <SidebarProvider>
          <div className="min-h-screen flex w-full">
            <AppSidebar />
            <SidebarInset className="flex-1 flex flex-col">
              <main className="flex-1 overflow-auto p-6">
                <div className="max-w-7xl mx-auto">
                  <PromptCenterContent />
                </div>
              </main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </div>
    </DeveloperOnlyFeature>
  );
};

export default PromptCenter;
