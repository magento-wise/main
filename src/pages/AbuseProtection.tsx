import React, { useState } from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProtectionRulesTable from '@/components/abuse-protection/ProtectionRulesTable';
import MonitoringDashboard from '@/components/abuse-protection/MonitoringDashboard';
import SuspiciousActivityTable from '@/components/abuse-protection/SuspiciousActivityTable';
import AlertsPanel from '@/components/abuse-protection/AlertsPanel';
import AnalyticsCharts from '@/components/abuse-protection/AnalyticsCharts';
import QuickActionsPanel from '@/components/abuse-protection/QuickActionsPanel';
import { useAuth } from '@/hooks/useAuth';
import { Shield, AlertTriangle } from 'lucide-react';

const AbuseProtection = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Check if current user is the owner
  const isOwner = user?.email === 'yacov@ygl.co.il';

  if (!isOwner) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          <main className="flex-1">
            <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
              <SidebarTrigger />
              <h1 className="text-xl font-semibold text-white ml-4">Access Denied</h1>
            </header>
            <div className="p-6 flex items-center justify-center min-h-[80vh]">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Shield className="w-5 h-5 mr-2 text-red-400" />
                    Access Denied
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    You don't have permission to access the abuse protection dashboard.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        <main className="flex-1">
          <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
            <SidebarTrigger />
            <div className="flex items-center ml-4">
              <Shield className="w-6 h-6 text-blue-400 mr-3" />
              <div>
                <h1 className="text-xl font-semibold text-white">System Protection & Usage Rules</h1>
                <p className="text-sm text-gray-400">Monitor and manage abuse protection</p>
              </div>
            </div>
          </header>
          
          <div className="p-6">
            <div className="mb-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-2 px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  System Protection Active
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-sm">
                  <AlertTriangle className="w-3 h-3" />
                  3 Active Alerts
                </div>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-6 bg-white/10 backdrop-blur-md">
                <TabsTrigger value="overview" className="data-[state=active]:bg-white/20">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="rules" className="data-[state=active]:bg-white/20">
                  Protection Rules
                </TabsTrigger>
                <TabsTrigger value="monitoring" className="data-[state=active]:bg-white/20">
                  Monitoring
                </TabsTrigger>
                <TabsTrigger value="activity" className="data-[state=active]:bg-white/20">
                  Suspicious Activity
                </TabsTrigger>
                <TabsTrigger value="analytics" className="data-[state=active]:bg-white/20">
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="alerts" className="data-[state=active]:bg-white/20">
                  Alerts & Actions
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <MonitoringDashboard />
                  <QuickActionsPanel />
                </div>
              </TabsContent>

              <TabsContent value="rules">
                <ProtectionRulesTable />
              </TabsContent>

              <TabsContent value="monitoring">
                <MonitoringDashboard />
              </TabsContent>

              <TabsContent value="activity">
                <SuspiciousActivityTable />
              </TabsContent>

              <TabsContent value="analytics">
                <AnalyticsCharts />
              </TabsContent>

              <TabsContent value="alerts">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <AlertsPanel />
                  <QuickActionsPanel />
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default AbuseProtection;