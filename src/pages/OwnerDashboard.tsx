import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  Users, 
  DollarSign, 
  FileText, 
  Settings, 
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp
} from 'lucide-react';
import ClientManagement from '@/components/admin/ClientManagement';
import ContentQueueManager from '@/components/admin/ContentQueueManager';
import SystemConfiguration from '@/components/admin/SystemConfiguration';
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard';
import ActivepiecesIntegration from '@/components/admin/ActivepiecesIntegration';

const OwnerDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  // Check if user is owner
  const { data: ownerConfig, isLoading: ownerLoading } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      console.log('Checking owner status for user:', user.id);
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error checking owner config:', error);
        throw error;
      }
      console.log('Owner config result:', data);
      return data;
    },
    enabled: !!user
  });

  // Get dashboard metrics
  const { data: metrics } = useQuery({
    queryKey: ['dashboardMetrics'],
    queryFn: async () => {
      const [clientsRes, contentRes, postsRes, usageRes] = await Promise.all([
        supabase.from('clients').select('id, plan_tier, status').eq('status', 'active'),
        supabase.from('content_queue').select('id, status'),
        supabase.from('published_posts').select('id, published_at'),
        supabase.from('client_monthly_usage').select('articles_generated, articles_published')
      ]);

      const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
      const thisMonthPosts = postsRes.data?.filter(post => 
        post.published_at?.startsWith(new Date().toISOString().slice(0, 7))
      ).length || 0;

      return {
        totalClients: clientsRes.data?.length || 0,
        clientsByPlan: clientsRes.data?.reduce((acc, client) => {
          acc[client.plan_tier] = (acc[client.plan_tier] || 0) + 1;
          return acc;
        }, {} as Record<string, number>) || {},
        pendingContent: contentRes.data?.filter(c => c.status === 'pending').length || 0,
        processingContent: contentRes.data?.filter(c => c.status === 'processing').length || 0,
        thisMonthPosts,
        totalPosts: postsRes.data?.length || 0
      };
    },
    enabled: !!ownerConfig
  });

  if (loading || ownerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    console.log('No user, redirecting to auth');
    navigate('/auth');
    return null;
  }

  if (!ownerConfig) {
    console.log('User is not an owner, redirecting to home');
    navigate('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Owner <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Dashboard</span>
            </h1>
            <p className="text-gray-300">Manage your automated content system</p>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant="secondary" className="bg-green-500/20 text-green-400">
              System Active
            </Badge>
            <Button
              onClick={() => supabase.auth.signOut()}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Sign Out
            </Button>
          </div>
        </div>

        {/* Overview Cards */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Total Clients</CardTitle>
                <Users className="h-4 w-4 text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{metrics?.totalClients || 0}</div>
                <p className="text-xs text-gray-400">
                  Active subscriptions
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Content Queue</CardTitle>
                <Clock className="h-4 w-4 text-orange-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{metrics?.pendingContent || 0}</div>
                <p className="text-xs text-gray-400">
                  {metrics?.processingContent || 0} processing
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">This Month</CardTitle>
                <FileText className="h-4 w-4 text-green-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{metrics?.thisMonthPosts || 0}</div>
                <p className="text-xs text-gray-400">
                  Articles published
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Total Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-purple-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">$2,840</div>
                <p className="text-xs text-gray-400">
                  Monthly recurring
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Tabs */}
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Plan Distribution</CardTitle>
                  <CardDescription className="text-gray-300">
                    Client breakdown by subscription tier
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(metrics?.clientsByPlan || {}).map(([plan, count]) => (
                    <div key={plan} className="flex justify-between items-center">
                      <span className="text-gray-300">{plan}</span>
                      <Badge variant="secondary" className="bg-blue-500/20 text-blue-400">
                        {count}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">System Status</CardTitle>
                  <CardDescription className="text-gray-300">
                    Current system health and activity
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">Automation Engine</span>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      <span className="text-green-400">Active</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">Content Processing</span>
                    <div className="flex items-center space-x-2">
                      <Activity className="h-4 w-4 text-blue-400" />
                      <span className="text-blue-400">Running</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">WordPress Publishing</span>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      <span className="text-green-400">Online</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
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
      </div>
    </div>
  );
};

export default OwnerDashboard;
