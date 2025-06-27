
import React from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import SecurityGuard from '@/components/security/SecurityGuard';
import ContentPipelineDashboard from '@/components/pipeline/ContentPipelineDashboard';

const ContentPipelinePage = () => {
  return (
    <SecurityGuard requireOwner={true} redirectTo="/dashboard">
      <SidebarProvider>
        <div className="min-h-screen flex w-full">
          <AppSidebar />
          <SidebarInset>
            <ContentPipelineDashboard />
          </SidebarInset>
        </div>
      </SidebarProvider>
    </SecurityGuard>
  );
};

export default ContentPipelinePage;
