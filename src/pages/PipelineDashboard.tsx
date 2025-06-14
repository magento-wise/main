
import React from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import SecurityGuard from '@/components/security/SecurityGuard';
import PipelineDashboard from '@/components/pipeline/PipelineDashboard';

const PipelineDashboardPage = () => {
  return (
    <SecurityGuard requireOwner={true} redirectTo="/dashboard">
      <SidebarProvider>
        <div className="min-h-screen flex w-full">
          <AppSidebar />
          <SidebarInset>
            <PipelineDashboard />
          </SidebarInset>
        </div>
      </SidebarProvider>
    </SecurityGuard>
  );
};

export default PipelineDashboardPage;
