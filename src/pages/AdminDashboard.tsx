import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Settings, 
  Users, 
  CreditCard, 
  Key, 
  BarChart3, 
  Shield,
  Database,
  Webhook,
  Bell,
  Globe,
  FileText
} from 'lucide-react';
import { APIKeysManager } from '@/components/admin/APIKeysManager';
import { CustomerManagement } from '@/components/admin/CustomerManagement';
import { SubscriptionManagement } from '@/components/admin/SubscriptionManagement';
import { SystemSettings } from '@/components/admin/SystemSettings';
import { WebhookSettings } from '@/components/admin/WebhookSettings';
import { SystemMetrics } from '@/components/admin/SystemMetrics';
import DataIsolationDebugger from '@/components/admin/DataIsolationDebugger';
import DataRelationshipValidator from '@/components/admin/DataRelationshipValidator';
import ArticleGenerationDebugger from '@/components/admin/ArticleGenerationDebugger';
import ArticlePipelineDebugger from '@/components/admin/ArticlePipelineDebugger';
import PipelineTestManager from '@/components/admin/PipelineTestManager';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            לוח בקרה מנהל
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            ניהול מערכת, לקוחות ומנויים
          </p>
        </div>
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300">
            מערכת פעילה
          </Badge>
          <Button variant="outline" size="sm">
            <Bell className="h-4 w-4 mr-1" />
            התראות
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-8 lg:w-auto lg:grid-cols-none lg:flex">
          <TabsTrigger value="overview" className="flex items-center space-x-2 rtl:space-x-reverse">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">סקירה</span>
          </TabsTrigger>
          <TabsTrigger value="api-keys" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Key className="h-4 w-4" />
            <span className="hidden sm:inline">API Keys</span>
          </TabsTrigger>
          <TabsTrigger value="customers" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">לקוחות</span>
          </TabsTrigger>
          <TabsTrigger value="subscriptions" className="flex items-center space-x-2 rtl:space-x-reverse">
            <CreditCard className="h-4 w-4" />
            <span className="hidden sm:inline">מנויים</span>
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Webhook className="h-4 w-4" />
            <span className="hidden sm:inline">Webhooks</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">Security</span>
          </TabsTrigger>
          <TabsTrigger value="articles" className="flex items-center space-x-2 rtl:space-x-reverse">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Articles</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Settings</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <SystemMetrics />
        </TabsContent>

        <TabsContent value="api-keys" className="space-y-6">
          <APIKeysManager />
        </TabsContent>

        <TabsContent value="customers" className="space-y-6">
          <CustomerManagement />
        </TabsContent>

        <TabsContent value="subscriptions" className="space-y-6">
          <SubscriptionManagement />
        </TabsContent>

        <TabsContent value="webhooks" className="space-y-6">
          <WebhookSettings />
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <DataIsolationDebugger />
          <DataRelationshipValidator />
        </TabsContent>

        <TabsContent value="articles" className="space-y-6">
          <ArticleGenerationDebugger />
          <ArticlePipelineDebugger />
          <PipelineTestManager />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <SystemSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
};