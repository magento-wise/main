import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import SecurityGuard from '@/components/security/SecurityGuard';
import ContentWorkflowDashboard from '@/components/content-dashboard/ContentWorkflowDashboard';
import AccessDebugger from '@/components/debug/AccessDebugger';
import { SystemHealthIndicator } from '@/components/dashboard/SystemHealthIndicator';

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
    <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900">
      <div className="flex-1 flex flex-col">
        {/* Header with glass effect */}
        <header className="h-16 border-b border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-between px-6">
          <div>
            <h1 className="text-2xl font-bold text-white">📊 Content Dashboard</h1>
            <p className="text-sm text-white/80">Real-time view of all pipeline stages</p>
          </div>
          <SystemHealthIndicator />
        </header>

        {/* Main content area */}
        <main className="flex-1 overflow-auto p-6">
          <AccessDebugger />
          <ContentWorkflowDashboard />
        </main>
      </div>
    </div>
  );
};

export default ContentPipelineDashboard;