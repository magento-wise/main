
import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import DeveloperOnlyFeature from '@/components/social/DeveloperOnlyFeature';
import PromptCenterContent from '@/components/prompt-center/PromptCenterContent';

const PromptCenter = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <DeveloperOnlyFeature>
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          
          <div className="flex-1 flex flex-col">
            <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="text-white hover:bg-white/10" />
                <div>
                  <h1 className="text-2xl font-bold text-white">Prompt Center</h1>
                  <p className="text-sm text-gray-300">Manage user-specific article writing prompts</p>
                </div>
              </div>
            </header>

            <main className="flex-1 p-6">
              <PromptCenterContent />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </DeveloperOnlyFeature>
  );
};

export default PromptCenter;
