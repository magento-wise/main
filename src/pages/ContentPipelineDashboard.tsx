import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import SecurityGuard from '@/components/security/SecurityGuard';
import PipelineDashboard from '@/components/pipeline/PipelineDashboard';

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

  return <PipelineDashboard />;
};

export default ContentPipelineDashboard;