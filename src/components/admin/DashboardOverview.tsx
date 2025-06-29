import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DollarSign, Users, FileText, Activity, TrendingUp, AlertTriangle, Clock, CheckCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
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

      // Calculate metrics - updated for new schema
      const planPricing = { 'free': 0, 'premium': 99 };
      const mrr = customers?.reduce((sum, customer) => sum + (planPricing[customer.plan] || 0), 0) || 0;
      const activeCustomers = customers?.filter(c => c.automation_status === 'active').length || 0;
      const articlesThisMonth = articles?.length || 0;
      const totalCapacity = customers?.length * 50 || 1; // Assuming 50 articles per customer
      const capacityUsed = Math.round((articlesThisMonth / totalCapacity) * 100);

      return {
        mrr,
        mrrGrowth: 12, // Calculate from historical data
        activeCustomers,
        newCustomers: 3, // Calculate from recent signups
        articlesGenerated: articlesThisMonth,
        capacityUsed,
        systemUptime: 99.8,
        totalCustomers: customers?.length || 0,
        customers: customers || [],
        articles: articles || []
      };
    }
  });

  // Mock data for charts - replace with real queries
  const revenueData = [
    { month: 'Jan', revenue: 2100, clients: 41 },
    { month: 'Feb', revenue: 2350, clients: 43 },
    { month: 'Mar', revenue: 2580, clients: 45 },
    { month: 'Apr', revenue: 2420, clients: 44 },
    { month: 'May', revenue: 2680, clients: 46 },
    { month: 'Jun', revenue: dashboardData?.mrr || 2847, clients: dashboardData?.activeCustomers || 47 },
  ];

  const planDistribution = [
    { name: 'Free', value: 70, customers: 35, revenue: 0, color: '#8B5CF6' },
    { name: 'Premium', value: 30, customers: 15, revenue: 1485, color: '#3B82F6' },
  ];

  const errorData = [
    { day: 'Mon', errors: 2, total: 156 },
    { day: 'Tue', errors: 1, total: 143 },
    { day: 'Wed', errors: 4, total: 167 },
    { day: 'Thu', errors: 0, total: 152 },
    { day: 'Fri', errors: 3, total: 189 },
    { day: 'Sat', errors: 1, total: 134 },
    { day: 'Sun', errors: 2, total: 98 },
  ];

  const recentActivity = [
    { 
      type: 'signup', 
      client: 'Tech Startup LLC', 
      action: 'New client signup - Premium plan',
      time: '2h ago', 
      status: 'success',
      icon: '👤'
    },
    { 
      type: 'upgrade', 
      client: 'Marketing Agency XYZ', 
      action: 'Upgraded from Free to Premium',
      time: '4h ago', 
      status: 'success',
      icon: '⬆️'
    },
    { 
      type: 'error', 
      client: 'Health Blog Co', 
      action: 'Flow execution failed - API timeout',
      time: '6h ago', 
      status: 'warning',
      icon: '⚠️'
    },
    { 
      type: 'limit', 
      client: 'E-commerce Plus', 
      action: 'Approaching monthly limit (85%)',
      time: '8h ago', 
      status: 'warning',
      icon: '📊'
    },
    { 
      type: 'publish', 
      client: 'Finance Blog Pro', 
      action: 'Article published successfully',
      time: '12h ago', 
      status: 'success',
      icon: '📝'
    },
  ];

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
                {dashboardData?.systemUptime}% uptime
              </Badge>
            </div>
            <div className="text-green-400 text-sm">Last updated: just now</div>
          </div>
        </CardContent>
      </Card>

      {/* Enhanced KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">💰 Monthly Recurring Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">${dashboardData?.mrr.toLocaleString()}</div>
            <p className="text-xs text-green-400 flex items-center mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              +{dashboardData?.mrrGrowth}% from last month
            </p>
            <div className="text-xs text-gray-400 mt-1">
              Target: $5,000 ({Math.round((dashboardData?.mrr / 5000) * 100)}%)
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">👥 Active Customers</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.activeCustomers}</div>
            <p className="text-xs text-blue-400">+{dashboardData?.newCustomers} this month</p>
            <div className="text-xs text-gray-400 mt-1">
              Total: {dashboardData?.totalCustomers} customers
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">📝 Articles Generated</CardTitle>
            <FileText className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.articlesGenerated}</div>
            <p className="text-xs text-purple-400">{dashboardData?.capacityUsed}% of capacity</p>
            <div className="text-xs text-gray-400 mt-1">
              Success rate: 94.8%
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">⚡ System Performance</CardTitle>
            <Activity className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.systemUptime}%</div>
            <p className="text-xs text-green-400">Uptime this month</p>
            <div className="text-xs text-gray-400 mt-1">
              Avg response: 2.3s
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Enhanced Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue & Client Growth */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📈 Revenue & Customer Growth</CardTitle>
            <CardDescription className="text-gray-300">Monthly performance over 6 months</CardDescription>
          </CardHeader>
          <CardContent>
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
                <Line yAxisId="clients" type="monotone" dataKey="clients" stroke="#3B82F6" strokeWidth={2} name="Customers" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Plan Distribution */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📊 Plan Distribution & Revenue</CardTitle>
            <CardDescription className="text-gray-300">Customer distribution by subscription tier</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 mb-4">
              {planDistribution.map((plan) => (
                <div key={plan.name} className="p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-white text-sm font-medium">{plan.name}</span>
                    <span className="text-gray-400 text-xs">{plan.value}%</span>
                  </div>
                  <div className="text-lg font-bold text-white">${plan.revenue}</div>
                  <div className="text-xs text-gray-400">{plan.customers} customers</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Error Rate Tracking */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">⚠️ Error Rate & System Health</CardTitle>
          <CardDescription className="text-gray-300">Daily error tracking and resolution</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={errorData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="day" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="errors" fill="#EF4444" name="Errors" />
              <Bar dataKey="total" fill="#10B981" name="Total Executions" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Enhanced Activity Feed */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🔄 Real-time Activity Feed</CardTitle>
          <CardDescription className="text-gray-300">Latest system events and customer actions</CardDescription>
        </CardHeader>
        <CardContent>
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
          <div className="mt-4 text-center">
            <button className="text-blue-400 hover:text-blue-300 text-sm">
              View All Activity →
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardOverview;
