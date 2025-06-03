import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Loader2, Settings, FileText, Youtube, Target, BarChart3 } from 'lucide-react';
import ChannelManager from '@/components/ChannelManager';
import ArticleManager from '@/components/ArticleManager';
import PublishingSettings from '@/components/PublishingSettings';
import ContentStrategy from '@/components/ContentStrategy';
import { Tables } from '@/integrations/supabase/types';
import { Customer } from '@/types/customer';

const CustomerDashboard = () => {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [stats, setStats] = useState({
    activeChannels: 0,
    articlesThisMonth: 0,
    pendingArticles: 0,
    publishedArticles: 0
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      loadCustomerData();
    }
  }, [user]);

  const loadCustomerData = async () => {
    try {
      // Get customer record
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (customerError) throw customerError;
      
      // Convert database row to our Customer interface
      const convertedCustomer: Customer = {
        id: customerData.id,
        email: customerData.email,
        full_name: customerData.full_name,
        company: customerData.company || undefined,
        wordpress_url: customerData.wordpress_url || undefined,
        publishing_mode: (customerData.publishing_mode as Customer['publishing_mode']) || 'manual',
        automation_status: (customerData.automation_status as Customer['automation_status']) || 'setup',
        brand_settings: customerData.brand_settings || {},
        wordpress_username: customerData.wordpress_username || undefined,
        wordpress_password: customerData.wordpress_password || undefined,
        wordpress_default_category: customerData.wordpress_default_category || undefined,
        airtable_table_id: customerData.airtable_table_id || undefined,
        activepieces_workflow_id: customerData.activepieces_workflow_id || undefined,
        strategy_settings: customerData.strategy_settings ? {
          contentGoal: (customerData.strategy_settings as any)?.contentGoal || 'brandBuilding',
          messageStyle: Array.isArray((customerData.strategy_settings as any)?.messageStyle) ? (customerData.strategy_settings as any).messageStyle : ['authoritative'],
          targetMarket: (customerData.strategy_settings as any)?.targetMarket || 'israel',
          secondaryMarkets: Array.isArray((customerData.strategy_settings as any)?.secondaryMarkets) ? (customerData.strategy_settings as any).secondaryMarkets : [],
          contentDepth: (customerData.strategy_settings as any)?.contentDepth || 'overview',
          communicationStyle: (customerData.strategy_settings as any)?.communicationStyle || 'semiformal',
          campaignStrategy: (customerData.strategy_settings as any)?.campaignStrategy || 'standalone',
          marketAdaptations: typeof (customerData.strategy_settings as any)?.marketAdaptations === 'object' ? (customerData.strategy_settings as any).marketAdaptations : {}
        } : undefined,
      };
      
      setCustomer(convertedCustomer);

      // Get dashboard stats
      const [channelsResult, articlesResult, pendingResult] = await Promise.all([
        supabase
          .from('youtube_channels')
          .select('*', { count: 'exact' })
          .eq('customer_id', convertedCustomer.id)
          .eq('active_status', true),
        
        supabase
          .from('articles')
          .select('*', { count: 'exact' })
          .eq('customer_id', convertedCustomer.id)
          .eq('status', 'published')
          .gte('created_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
        
        supabase
          .from('articles')
          .select('*', { count: 'exact' })
          .eq('customer_id', convertedCustomer.id)
          .eq('status', 'pending')
      ]);

      setStats({
        activeChannels: channelsResult.count || 0,
        articlesThisMonth: articlesResult.count || 0,
        pendingArticles: pendingResult.count || 0,
        publishedArticles: 0
      });

    } catch (error: any) {
      console.error('Error loading customer data:', error);
      toast({
        title: "Error loading dashboard",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Card className="bg-white/5 backdrop-blur-md border-white/10 p-6">
          <CardContent className="text-center text-white">
            <p>Unable to load customer data. Please try again.</p>
            <Button onClick={() => window.location.reload()} className="mt-4">
              Refresh
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Welcome back, {customer.full_name}
            </h1>
            <p className="text-gray-300">Manage your content automation</p>
          </div>
          <Button onClick={handleSignOut} variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
            Sign Out
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Active Channels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.activeChannels}</div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Articles This Month</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.articlesThisMonth}</div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Pending Review</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.pendingArticles}</div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Publishing Mode</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm font-medium text-white capitalize">{customer.publishing_mode}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white/10 border-white/20">
            <TabsTrigger value="overview" className="text-white">
              <BarChart3 className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="channels" className="text-white">
              <Youtube className="w-4 h-4 mr-2" />
              Channels
            </TabsTrigger>
            <TabsTrigger value="articles" className="text-white">
              <FileText className="w-4 h-4 mr-2" />
              Articles
            </TabsTrigger>
            <TabsTrigger value="strategy" className="text-white">
              <Target className="w-4 h-4 mr-2" />
              Content Strategy
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-white">
              <Settings className="w-4 h-4 mr-2" />
              Publishing
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Recent Activity</CardTitle>
                <CardDescription className="text-gray-300">
                  Your content automation activity
                </CardDescription>
              </CardHeader>
              <CardContent className="text-white">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span>System Status</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      customer.automation_status === 'active' 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {customer.automation_status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span>WordPress Connection</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      customer.wordpress_url 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {customer.wordpress_url ? 'Connected' : 'Not Connected'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span>Content Strategy</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      customer.strategy_settings 
                        ? 'bg-blue-500/20 text-blue-400' 
                        : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {customer.strategy_settings ? 'Configured' : 'Default'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="channels">
            <ChannelManager customerId={customer.id} onStatsUpdate={loadCustomerData} />
          </TabsContent>

          <TabsContent value="articles">
            <ArticleManager customerId={customer.id} publishingMode={customer.publishing_mode} />
          </TabsContent>

          <TabsContent value="strategy">
            <ContentStrategy customer={customer} onUpdate={loadCustomerData} />
          </TabsContent>

          <TabsContent value="settings">
            <PublishingSettings customer={customer} onUpdate={loadCustomerData} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default CustomerDashboard;
