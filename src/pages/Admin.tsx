
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UserManagement from '@/components/admin/UserManagement';
import DashboardOverview from '@/components/admin/DashboardOverview';
import YouTubeSystem from '@/components/admin/YouTubeSystem';
import ContentQueueManager from '@/components/admin/ContentQueueManager';
import CronPanel from '@/components/admin/CronPanel';
import SystemAnalytics from '@/components/admin/SystemAnalytics';
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard';
import NotificationCenter from '@/components/admin/NotificationCenter';
import ValidationAudit from '@/components/admin/ValidationAudit';
import PromptSystemMonitor from '@/components/admin/PromptSystemMonitor';
import GlobalScriptManager from '@/components/admin/GlobalScriptManager';

import TestArticleGeneration from '@/components/admin/TestArticleGeneration';
import ArticlePipelineDebugger from '@/components/admin/ArticlePipelineDebugger';
import PlatformDefaultsManager from '@/components/prompt-center/PlatformDefaultsManager';
import { YacovAccessManager } from '@/components/admin/YacovAccessManager';
import { AddYouTubeAPIKeys } from '@/components/admin/AddYouTubeAPIKeys';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import PrivilegeManagement from '@/components/admin/PrivilegeManagement';
import { HealthMonitorToggle } from '@/components/admin/HealthMonitorToggle';
import { Shield, Users, BarChart3, Settings, Youtube, Calendar, Bell, Cog, TestTube, CheckCircle, Code2, Play } from 'lucide-react';
import { FixOwnerAccess } from '@/components/debug/FixOwnerAccess';
import { DirectOwnerAccessFix } from '@/components/debug/DirectOwnerAccessFix';
import { PipelineTriggerManager } from '@/components/admin/PipelineTriggerManager';

const Admin = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Check if current user is the owner using owner_config table
  const { data: ownerConfig, isLoading: ownerLoading } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  const isOwner = !!ownerConfig;

  // Show loading while checking owner status
  if (ownerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  if (!isOwner) {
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
          <h1 className="text-2xl font-bold text-white mb-2">Admin Dashboard</h1>
          <p className="text-gray-300">Manage users, content, and system configuration</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-12 bg-white/10 backdrop-blur-md">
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
            <TabsTrigger value="cron" className="data-[state=active]:bg-white/20">
              <Cog className="w-4 h-4 mr-2" />
              Cron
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
            <TabsTrigger value="validation" className="data-[state=active]:bg-white/20">
              <CheckCircle className="w-4 h-4 mr-2" />
              Validation
            </TabsTrigger>
            <TabsTrigger value="prompts" className="data-[state=active]:bg-white/20">
              <Settings className="w-4 h-4 mr-2" />
              Prompts
            </TabsTrigger>
            <TabsTrigger value="scripts" className="data-[state=active]:bg-white/20">
              <Code2 className="w-4 h-4 mr-2" />
              Scripts
            </TabsTrigger>
            <TabsTrigger value="test" className="data-[state=active]:bg-white/20">
              <TestTube className="w-4 h-4 mr-2" />
              Test
            </TabsTrigger>
            <TabsTrigger value="privileges" className="data-[state=active]:bg-white/20">
              <Shield className="w-4 h-4 mr-2" />
              Privileges
            </TabsTrigger>
            <TabsTrigger value="pipeline" className="data-[state=active]:bg-white/20">
              <Play className="w-4 h-4 mr-2" />
              Pipeline
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <DashboardOverview />
            {/* Pipeline Trigger Manager - Manual control of all pipeline stages */}
            <PipelineTriggerManager />
            {/* Direct Owner Access Fix - for resolving RLS issues */}
            <DirectOwnerAccessFix />
            {/* Fix Owner Access - for resolving RLS issues */}
            <FixOwnerAccess />
            {/* Health Monitor Toggle - Control system monitoring */}
            <HealthMonitorToggle />
            {/* Prompt System Monitor - only visible to yacov@ygl.co.il */}
            <PromptSystemMonitor userEmail={user?.email || ''} />
            {/* Yacov Access Manager - only visible to yacov@ygl.co.il */}
            <YacovAccessManager />
            {/* Add YouTube API Keys - for resolving API key issues */}
            <AddYouTubeAPIKeys />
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

          <TabsContent value="cron">
            <CronPanel />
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

          <TabsContent value="validation">
            <ValidationAudit />
          </TabsContent>

          <TabsContent value="prompts">
            <PlatformDefaultsManager />
          </TabsContent>

          <TabsContent value="scripts">
            <GlobalScriptManager />
          </TabsContent>

          <TabsContent value="test">
            <TestArticleGeneration />
          </TabsContent>
          
          <TabsContent value="privileges">
            <PrivilegeManagement />
          </TabsContent>
          
          <TabsContent value="pipeline">
            <PipelineTriggerManager />
            <ArticlePipelineDebugger />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
