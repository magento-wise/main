import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SecurityGuard from '@/components/security/SecurityGuard';
import UserManagement from '@/components/admin/UserManagement';
import SettingsManagement from '@/components/admin/SettingsManagement';
import SupportTicketsManager from '@/components/admin/SupportTicketsManager';
import YouTubeSystem from '@/components/admin/YouTubeSystem';
import { YouTubeApiKeyManager } from '@/components/admin/youtube/YouTubeApiKeyManager';
import ClientManagement from '@/components/admin/ClientManagement';
import DeveloperManagement from '@/components/admin/DeveloperManagement';
import CronPanel from '@/components/admin/CronPanel';
import SystemConfiguration from '@/components/admin/SystemConfiguration';
import SmartQueueDashboard from '@/components/admin/queue/SmartQueueDashboard';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';

const Admin = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <SecurityGuard requireOwner={true}>
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          
          <div className="flex-1 flex flex-col">
            <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="text-white hover:bg-white/10" />
                <div>
                  <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
                  <p className="text-sm text-gray-300">Manage your platform, clients, and system configuration</p>
                </div>
              </div>
              <div>
                <button
                  onClick={() => navigate('/system-monitor')}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  System Monitor
                </button>
              </div>
            </header>

            <main className="flex-1 p-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-10 bg-white/10">
                  <TabsTrigger value="overview" className="text-white data-[state=active]:bg-purple-600">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="smart-queue" className="text-white data-[state=active]:bg-purple-600">
                    Smart Queue
                  </TabsTrigger>
                  <TabsTrigger value="clients" className="text-white data-[state=active]:bg-purple-600">
                    Clients
                  </TabsTrigger>
                  <TabsTrigger value="users" className="text-white data-[state=active]:bg-purple-600">
                    Users
                  </TabsTrigger>
                  <TabsTrigger value="youtube" className="text-white data-[state=active]:bg-purple-600">
                    YouTube
                  </TabsTrigger>
                  <TabsTrigger value="cron" className="text-white data-[state=active]:bg-purple-600">
                    Cron Jobs
                  </TabsTrigger>
                  <TabsTrigger value="api-keys" className="text-white data-[state=active]:bg-purple-600">
                    API Keys
                  </TabsTrigger>
                  <TabsTrigger value="support" className="text-white data-[state=active]:bg-purple-600">
                    Support
                  </TabsTrigger>
                  <TabsTrigger value="developers" className="text-white data-[state=active]:bg-purple-600">
                    Developers
                  </TabsTrigger>
                  <TabsTrigger value="settings" className="text-white data-[state=active]:bg-purple-600">
                    Settings
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="mt-6">
                  <div className="space-y-8">
                    <UserManagement />
                  </div>
                </TabsContent>

                <TabsContent value="smart-queue" className="mt-6">
                  <SmartQueueDashboard />
                </TabsContent>

                <TabsContent value="clients" className="mt-6">
                  <ClientManagement />
                </TabsContent>

                <TabsContent value="users" className="mt-6">
                  <UserManagement />
                </TabsContent>

                <TabsContent value="youtube" className="mt-6">
                  <YouTubeSystem />
                </TabsContent>

                <TabsContent value="cron" className="mt-6">
                  <CronPanel />
                </TabsContent>

                <TabsContent value="api-keys" className="mt-6">
                  <div className="space-y-6">
                    <YouTubeApiKeyManager />
                    <SystemConfiguration />
                  </div>
                </TabsContent>

                <TabsContent value="support" className="mt-6">
                  <SupportTicketsManager />
                </TabsContent>

                <TabsContent value="developers" className="mt-6">
                  <DeveloperManagement />
                </TabsContent>

                <TabsContent value="settings" className="mt-6">
                  <SettingsManagement />
                </TabsContent>
              </Tabs>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </SecurityGuard>
  );
};

export default Admin;
