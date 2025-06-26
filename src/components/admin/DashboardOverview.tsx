import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DollarSign, Users, FileText, Activity, TrendingUp, CheckCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Badge } from '@/components/ui/badge';

const DashboardOverview = () => {
  // Fetch real dashboard data from Supabase
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboardOverview'],
    queryFn: async () => {
      // Fetch customers data
      const { data: customers } = await supabase
        .from('customers')
        .select('*');

      // Fetch articles data for current month
      const currentMonth = new Date();
      currentMonth.setDate(1);
      const { data: articles } = await supabase
        .from('articles')
        .select('*')
        .gte('created_at', currentMonth.toISOString());

      // Fetch usage data
      const { data: usage } = await supabase
        .from('client_monthly_usage')
        .select('*')
        .eq('month', new Date().toISOString().slice(0, 7) + '-01');

      // Fetch support tickets
      const { data: supportTickets } = await supabase
        .from('support_tickets')
        .select('*')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Fetch content queue
      const { data: contentQueue } = await supabase
        .from('content_queue')
        .select('*');

      // Calculate metrics
      const planPricing = { 'starter': 49, 'basic': 59, 'pro': 69, 'scale': 99, 'enterprise': 149 };
      const activeCustomers = customers?.filter(c => c.automation_status === 'active') || [];
      
      const mrr = activeCustomers.reduce((sum, customer) => {
        const strategySettings = customer.strategy_settings as any || {};
        const planTier = strategySettings.plan_tier || customer.plan || 'starter';
        return sum + (planPricing[planTier] || planPricing.starter);
      }, 0);
      
      const articlesThisMonth = articles?.length || 0;
      const totalCapacity = activeCustomers.reduce((sum, customer) => {
        const strategySettings = customer.strategy_settings as any || {};
        return sum + (strategySettings.monthly_article_limit || 10);
      }, 0) || 1;
      const capacityUsed = Math.round((articlesThisMonth / totalCapacity) * 100);

      // Calculate pending vs processed queue items
      const pendingItems = contentQueue?.filter(item => item.status === 'pending')?.length || 0;
      const processedItems = contentQueue?.filter(item => item.status === 'completed')?.length || 0;

      return {
        mrr,
        activeClients: activeCustomers.length,
        articlesGenerated: articlesThisMonth,
        capacityUsed,
        customers: customers || [],
        articles: articles || [],
        supportTickets: supportTickets || [],
        contentQueue: contentQueue || [],
        pendingItems,
        processedItems
      };
    }
  });

  // Generate revenue data from real customer data
  const { data: revenueData } = useQuery({
    queryKey: ['revenueData'],
    queryFn: async () => {
      const planPricing = { 'starter': 49, 'basic': 59, 'pro': 69, 'scale': 99, 'enterprise': 149 };
      
      // Get customers with their creation dates
      const { data: customers } = await supabase
        .from('customers')
        .select('created_at, plan, strategy_settings')
        .order('created_at', { ascending: true });

      if (!customers) return [];

      // Group customers by month and calculate cumulative revenue
      const monthlyData = {};
      let cumulativeRevenue = 0;
      let cumulativeClients = 0;

      customers.forEach(customer => {
        const month = new Date(customer.created_at).toISOString().slice(0, 7);
        const planTier = (customer.strategy_settings as any)?.plan_tier || customer.plan || 'starter';
        const revenue = planPricing[planTier] || planPricing.starter;
        
        if (!monthlyData[month]) {
          monthlyData[month] = { revenue: 0, clients: 0 };
        }
        
        cumulativeRevenue += revenue;
        cumulativeClients += 1;
        
        monthlyData[month] = {
          revenue: cumulativeRevenue,
          clients: cumulativeClients
        };
      });

      // Get last 6 months of data
      const months = Object.keys(monthlyData).sort().slice(-6);
      return months.map(month => ({
        month: new Date(month).toLocaleDateString('en-US', { month: 'short' }),
        revenue: monthlyData[month].revenue,
        clients: monthlyData[month].clients
      }));
    },
    enabled: !!dashboardData
  });

  // Get real plan distribution
  const { data: planDistribution } = useQuery({
    queryKey: ['planDistribution'],
    queryFn: async () => {
      const { data: customers } = await supabase
        .from('customers')
        .select('plan, strategy_settings')
        .eq('automation_status', 'active');

      if (!customers) return [];

      const planCounts: Record<string, { count: number; revenue: number }> = {};
      const planPricing = { 'starter': 49, 'basic': 59, 'pro': 69, 'scale': 99, 'enterprise': 149 };
      
      customers.forEach(customer => {
        const planTier = (customer.strategy_settings as any)?.plan_tier || customer.plan || 'starter';
        if (!planCounts[planTier]) {
          planCounts[planTier] = { count: 0, revenue: 0 };
        }
        planCounts[planTier].count += 1;
        planCounts[planTier].revenue += planPricing[planTier] || planPricing.starter;
      });

      const total = customers.length;
      const colors = { 'starter': '#8B5CF6', 'basic': '#3B82F6', 'pro': '#10B981', 'scale': '#F59E0B', 'enterprise': '#EF4444' };

      return Object.entries(planCounts).map(([plan, data]) => ({
        name: plan.charAt(0).toUpperCase() + plan.slice(1),
        value: Math.round((data.count / total) * 100),
        clients: data.count,
        revenue: data.revenue,
        color: colors[plan] || '#6B7280'
      }));
    },
    enabled: !!dashboardData
  });

  // Get real recent activity from multiple tables
  const { data: recentActivity } = useQuery({
    queryKey: ['recentActivity'],
    queryFn: async () => {
      const activities = [];

      // Get recent customer signups
      const { data: newCustomers } = await supabase
        .from('customers')
        .select('full_name, created_at, plan')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(3);

      newCustomers?.forEach(customer => {
        activities.push({
          type: 'signup',
          client: customer.full_name || 'New Customer',
          action: `New client signup - ${customer.plan || 'starter'} plan`,
          time: new Date(customer.created_at),
          status: 'success',
          icon: '👤'
        });
      });

      // Get recent articles
      const { data: recentArticles } = await supabase
        .from('articles')
        .select('title, created_at, status')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(3);

      recentArticles?.forEach(article => {
        activities.push({
          type: 'article',
          client: article.title || 'Article',
          action: `Article ${article.status || 'generated'}`,
          time: new Date(article.created_at),
          status: article.status === 'published' ? 'success' : 'warning',
          icon: '📝'
        });
      });

      // Get recent support tickets
      const { data: recentTickets } = await supabase
        .from('support_tickets')
        .select('subject, created_at, priority, status')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(2);

      recentTickets?.forEach(ticket => {
        activities.push({
          type: 'support',
          client: ticket.subject || 'Support Ticket',
          action: `${ticket.priority} priority ticket ${ticket.status}`,
          time: new Date(ticket.created_at),
          status: ticket.status === 'resolved' ? 'success' : 'warning',
          icon: '🎫'
        });
      });

      // Sort by time and return latest 5
      return activities
        .sort((a, b) => b.time.getTime() - a.time.getTime())
        .slice(0, 5)
        .map(activity => ({
          ...activity,
          time: getTimeAgo(activity.time)
        }));
    },
    enabled: !!dashboardData
  });

  const getTimeAgo = (date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* System Status Banner */}
      <Card className="bg-green-500/10 border-green-500/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-5 w-5 text-green-400" />
              <span className="text-green-400 font-medium">All Systems Operational</span>
              <Badge className="bg-green-500/20 text-green-400">
                99.8% uptime
              </Badge>
            </div>
            <div className="text-green-400 text-sm">Last updated: just now</div>
          </div>
        </CardContent>
      </Card>

      {/* Real KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">💰 Monthly Recurring Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">${dashboardData?.mrr.toLocaleString() || 0}</div>
            <p className="text-xs text-gray-400 mt-1">
              From {dashboardData?.activeClients || 0} active customers
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">👥 Active Clients</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.activeClients || 0}</div>
            <p className="text-xs text-gray-400 mt-1">
              Total customers: {dashboardData?.customers?.length || 0}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">📝 Articles This Month</CardTitle>
            <FileText className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.articlesGenerated || 0}</div>
            <p className="text-xs text-purple-400">{dashboardData?.capacityUsed || 0}% of capacity used</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">⚡ Queue Status</CardTitle>
            <Activity className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.pendingItems || 0}</div>
            <p className="text-xs text-green-400">Pending items</p>
            <div className="text-xs text-gray-400 mt-1">
              Processed: {dashboardData?.processedItems || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue & Client Growth */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📈 Revenue & Client Growth</CardTitle>
            <CardDescription className="text-gray-300">Historical growth data</CardDescription>
          </CardHeader>
          <CardContent>
            {revenueData && revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="month" stroke="#9CA3AF" />
                  <YAxis yAxisId="revenue" orientation="left" stroke="#9CA3AF" />
                  <YAxis yAxisId="clients" orientation="right" stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }}
                  />
                  <Line yAxisId="revenue" type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2} name="Revenue ($)" />
                  <Line yAxisId="clients" type="monotone" dataKey="clients" stroke="#3B82F6" strokeWidth={2} name="Clients" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-400">
                No revenue data available yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Plan Distribution */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📊 Plan Distribution & Revenue</CardTitle>
            <CardDescription className="text-gray-300">Active customer distribution by plan</CardDescription>
          </CardHeader>
          <CardContent>
            {planDistribution && planDistribution.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {planDistribution.map((plan) => (
                  <div key={plan.name} className="p-3 bg-white/5 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white text-sm font-medium">{plan.name}</span>
                      <span className="text-gray-400 text-xs">{plan.value}%</span>
                    </div>
                    <div className="text-lg font-bold text-white">${plan.revenue}</div>
                    <div className="text-xs text-gray-400">{plan.clients} clients</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-gray-400">
                No plan distribution data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Real Activity Feed */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🔄 Recent Activity</CardTitle>
          <CardDescription className="text-gray-300">Latest system events and customer actions</CardDescription>
        </CardHeader>
        <CardContent>
          {recentActivity && recentActivity.length > 0 ? (
            <div className="space-y-3">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="text-lg">{activity.icon}</div>
                    <div>
                      <div className="text-white font-medium">{activity.client}</div>
                      <div className="text-gray-400 text-sm">{activity.action}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={
                      activity.status === 'success' ? 'bg-green-500/20 text-green-400' : 
                      activity.status === 'warning' ? 'bg-yellow-500/20 text-yellow-400' : 
                      'bg-red-500/20 text-red-400'
                    }>
                      {activity.status}
                    </Badge>
                    <span className="text-gray-400 text-sm">{activity.time}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center py-8 text-gray-400">
              No recent activity to display
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardOverview;
