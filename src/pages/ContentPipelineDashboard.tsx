import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import SecurityGuard from '@/components/security/SecurityGuard';
import ContentPipelineOverview from '@/components/pipeline/ContentPipelineOverview';

const ContentPipelineDashboard = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to access the pipeline dashboard.</div>
      </div>
    );
  }

  return (
    <SecurityGuard requireOwner={true} redirectTo="/dashboard">
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-blue-800 to-blue-900">
          <AppSidebar />
          
          <div className="flex-1 flex flex-col">
            {/* Header with glass effect */}
            <header className="h-16 border-b border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-between px-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="text-white hover:bg-white/10" />
                <div>
                  <h1 className="text-2xl font-bold text-white">📊 Master Content Pipeline</h1>
                  <p className="text-sm text-white/80">Complete visibility from YouTube to WordPress</p>
                </div>
              </div>
            </header>

            {/* Main content area */}
            <main className="flex-1 overflow-auto p-6">
              <ContentPipelineOverview />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </SecurityGuard>
  );
};

export default ContentPipelineDashboard;