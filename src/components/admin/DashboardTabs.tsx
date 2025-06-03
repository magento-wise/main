
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ClientManagement from '@/components/admin/ClientManagement';
import ContentQueueManager from '@/components/admin/ContentQueueManager';
import SystemConfiguration from '@/components/admin/SystemConfiguration';
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard';
import ActivepiecesIntegration from '@/components/admin/ActivepiecesIntegration';
import OverviewCards from '@/components/admin/OverviewCards';
import PlanDistribution from '@/components/admin/PlanDistribution';
import SystemStatus from '@/components/admin/SystemStatus';

interface DashboardTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  metrics?: any;
}

const DashboardTabs: React.FC<DashboardTabsProps> = ({ activeTab, setActiveTab, metrics }) => {
  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
      <TabsList className="grid w-full grid-cols-6 bg-white/5 backdrop-blur-md border-white/10">
        <TabsTrigger value="overview" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
          Overview
        </TabsTrigger>
        <TabsTrigger value="clients" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
          Clients
        </TabsTrigger>
        <TabsTrigger value="content" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
          Content Queue
        </TabsTrigger>
        <TabsTrigger value="activepieces" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
          Activepieces
        </TabsTrigger>
        <TabsTrigger value="analytics" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
          Analytics
        </TabsTrigger>
        <TabsTrigger value="settings" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
          Settings
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-6">
        <OverviewCards metrics={metrics} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PlanDistribution clientsByPlan={metrics?.clientsByPlan} />
          <SystemStatus />
        </div>
      </TabsContent>

      <TabsContent value="clients">
        <ClientManagement />
      </TabsContent>

      <TabsContent value="content">
        <ContentQueueManager />
      </TabsContent>

      <TabsContent value="activepieces">
        <ActivepiecesIntegration />
      </TabsContent>

      <TabsContent value="analytics">
        <AnalyticsDashboard />
      </TabsContent>

      <TabsContent value="settings">
        <SystemConfiguration />
      </TabsContent>
    </Tabs>
  );
};

export default DashboardTabs;
