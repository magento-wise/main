
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DashboardOverview from '@/components/admin/DashboardOverview';
import ClientManagement from '@/components/admin/ClientManagement';
import ActivepiecesManagement from '@/components/admin/ActivepiecesManagement';
import RevenueManagement from '@/components/admin/RevenueManagement';
import SystemAnalytics from '@/components/admin/SystemAnalytics';
import SystemConfiguration from '@/components/admin/SystemConfiguration';
import NotificationCenter from '@/components/admin/NotificationCenter';
import SystemControls from '@/components/admin/SystemControls';
import AuthButton from '@/components/AuthButton';
import SecurityGuard from '@/components/security/SecurityGuard';

const Admin = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notifications] = useState(3); // Mock notification count

  const handleEmergencyStop = () => {
    console.log('Emergency stop triggered');
  };

  return (
    <SecurityGuard requireOwner={true} redirectTo="/">
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        {/* Enhanced Header with System Status */}
        <div className="border-b border-white/10 bg-black/20 backdrop-blur-md">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div>
                  <h1 className="text-2xl font-bold text-white">🔐 Owner Dashboard</h1>
                  <p className="text-slate-300">Complete system control and management</p>
                </div>
                
                {/* System Status Indicators */}
                <div className="hidden md:flex items-center space-x-2">
                  <Badge className="bg-green-500/20 text-green-400">
                    <div className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></div>
                    All Systems Operational
                  </Badge>
                  <Badge className="bg-blue-500/20 text-blue-400">
                    47 Active Clients
                  </Badge>
                </div>
              </div>
              
              {/* Enhanced Quick Actions Toolbar */}
              <div className="flex items-center space-x-4">
                {/* Emergency Controls */}
                <Button
                  onClick={handleEmergencyStop}
                  className="bg-red-600 hover:bg-red-700 text-white"
                  size="sm"
                >
                  🔴 EMERGENCY STOP
                </Button>
                
                {/* System Controls */}
                <Button variant="outline" size="sm" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400">
                  ⚙️ Maintenance
                </Button>
                
                {/* Notifications */}
                <Button variant="outline" size="sm" className="relative">
                  🔔
                  {notifications > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {notifications}
                    </span>
                  )}
                </Button>
                
                {/* Auth Button - Shows user email and logout option */}
                <AuthButton />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-8 bg-white/10 backdrop-blur-md">
              <TabsTrigger value="dashboard" className="data-[state=active]:bg-white/20">
                🏠 Overview
              </TabsTrigger>
              <TabsTrigger value="clients" className="data-[state=active]:bg-white/20">
                👥 Clients
              </TabsTrigger>
              <TabsTrigger value="flows" className="data-[state=active]:bg-white/20">
                🔧 Flows
              </TabsTrigger>
              <TabsTrigger value="revenue" className="data-[state=active]:bg-white/20">
                💰 Revenue
              </TabsTrigger>
              <TabsTrigger value="analytics" className="data-[state=active]:bg-white/20">
                📊 Analytics
              </TabsTrigger>
              <TabsTrigger value="controls" className="data-[state=active]:bg-white/20">
                🔴 Controls
              </TabsTrigger>
              <TabsTrigger value="settings" className="data-[state=active]:bg-white/20">
                ⚙️ Settings
              </TabsTrigger>
              <TabsTrigger value="notifications" className="data-[state=active]:bg-white/20">
                🔔 Alerts
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard" className="space-y-6">
              <DashboardOverview />
            </TabsContent>

            <TabsContent value="clients" className="space-y-6">
              <ClientManagement />
            </TabsContent>

            <TabsContent value="flows" className="space-y-6">
              <ActivepiecesManagement />
            </TabsContent>

            <TabsContent value="revenue" className="space-y-6">
              <RevenueManagement />
            </TabsContent>

            <TabsContent value="analytics" className="space-y-6">
              <SystemAnalytics />
            </TabsContent>

            <TabsContent value="controls" className="space-y-6">
              <SystemControls />
            </TabsContent>

            <TabsContent value="settings" className="space-y-6">
              <SystemConfiguration />
            </TabsContent>

            <TabsContent value="notifications" className="space-y-6">
              <NotificationCenter />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </SecurityGuard>
  );
};

export default Admin;
