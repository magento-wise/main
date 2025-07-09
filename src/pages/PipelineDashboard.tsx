
import React from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import PipelineDashboard from '@/components/pipeline/PipelineDashboard';

const PipelineDashboardPage = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <SidebarInset>
          <PipelineDashboard />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default PipelineDashboardPage;
