import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UserManagement from '@/components/admin/UserManagement';
import DashboardOverview from '@/components/admin/DashboardOverview';
import YouTubeSystem from '@/components/admin/YouTubeSystem';
import ContentQueueManager from '@/components/admin/ContentQueueManager';
import SystemAnalytics from '@/components/admin/SystemAnalytics';
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard';
import NotificationCenter from '@/components/admin/NotificationCenter';
import SystemConfiguration from '@/components/admin/SystemConfiguration';
import TestArticleGeneration from '@/components/admin/TestArticleGeneration';
import PlatformDefaultsManager from '@/components/prompt-center/PlatformDefaultsManager';
import { useAuth } from '@/hooks/useAuth';
import { Shield, Users, BarChart3, Settings, Youtube, Calendar, Bell, Cog, TestTube } from 'lucide-react';

const Admin = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Simple admin check - in production, you'd want proper role-based auth
  const isAdmin = user?.email === 'bdfd4d15-4326-49ff-b4d8-9364847fb71d@gmail.com';

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Shield className="w-5 h-5 mr-2 text-red-400" />
              Access Denied
            </CardTitle>
            <CardDescription className="text-gray-300">
              You don't have permission to access the admin panel.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
          <p className="text-gray-300">Manage users, content, and system configuration</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-10 bg-white/10 backdrop-blur-md">
            <TabsTrigger value="overview" className="data-[state=active]:bg-white/20">
              <BarChart3 className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="users" className="data-[state=active]:bg-white/20">
              <Users className="w-4 h-4 mr-2" />
              Users
            </TabsTrigger>
            <TabsTrigger value="youtube" className="data-[state=active]:bg-white/20">
              <Youtube className="w-4 h-4 mr-2" />
              YouTube
            </TabsTrigger>
            <TabsTrigger value="queue" className="data-[state=active]:bg-white/20">
              <Calendar className="w-4 h-4 mr-2" />
              Queue
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white/20">
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-white/20">
              <BarChart3 className="w-4 h-4 mr-2" />
              Reports
            </TabsTrigger>
            <TabsTrigger value="notifications" className="data-[state=active]:bg-white/20">
              <Bell className="w-4 h-4 mr-2" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-white/20">
              <Cog className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
            <TabsTrigger value="prompts" className="data-[state=active]:bg-white/20">
              <Settings className="w-4 h-4 mr-2" />
              Prompts
            </TabsTrigger>
            <TabsTrigger value="test" className="data-[state=active]:bg-white/20">
              <TestTube className="w-4 h-4 mr-2" />
              Test
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <DashboardOverview />
          </TabsContent>

          <TabsContent value="users">
            <UserManagement />
          </TabsContent>

          <TabsContent value="youtube">
            <YouTubeSystem />
          </TabsContent>

          <TabsContent value="queue">
            <ContentQueueManager />
          </TabsContent>

          <TabsContent value="analytics">
            <SystemAnalytics />
          </TabsContent>

          <TabsContent value="reports">
            <AnalyticsDashboard />
          </TabsContent>

          <TabsContent value="notifications">
            <NotificationCenter />
          </TabsContent>

          <TabsContent value="settings">
            <SystemConfiguration />
          </TabsContent>

          <TabsContent value="prompts">
            <PlatformDefaultsManager />
          </TabsContent>

          <TabsContent value="test">
            <TestArticleGeneration />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
