
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DollarSign, Users, FileText, Activity, TrendingUp, AlertTriangle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const DashboardOverview = () => {
  // Fetch dashboard data
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboardOverview'],
    queryFn: async () => {
      // Mock data - replace with actual queries
      return {
        mrr: 2847,
        mrrGrowth: 12,
        activeClients: 47,
        newClients: 3,
        articlesGenerated: 156,
        capacityUsed: 78,
        systemUptime: 99.8
      };
    }
  });

  // Mock data for charts
  const revenueData = [
    { month: 'Jan', revenue: 2100 },
    { month: 'Feb', revenue: 2350 },
    { month: 'Mar', revenue: 2580 },
    { month: 'Apr', revenue: 2420 },
    { month: 'May', revenue: 2680 },
    { month: 'Jun', revenue: 2847 },
  ];

  const planDistribution = [
    { name: 'Starter', value: 46, clients: 22, color: '#8B5CF6' },
    { name: 'Basic', value: 20, clients: 10, color: '#3B82F6' },
    { name: 'Pro', value: 28, clients: 13, color: '#10B981' },
    { name: 'Scale', value: 8, clients: 4, color: '#F59E0B' },
  ];

  const recentActivity = [
    { type: 'signup', client: 'Tech Startup LLC', time: '2h ago', status: 'success' },
    { type: 'upgrade', client: 'Marketing Agency XYZ', time: '4h ago', status: 'success' },
    { type: 'error', client: 'Health Blog Co', time: '6h ago', status: 'warning' },
    { type: 'publish', client: 'E-commerce Plus', time: '8h ago', status: 'success' },
  ];

  if (isLoading) {
    return <div className="text-white">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">💰 MRR</CardTitle>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">${dashboardData?.mrr.toLocaleString()}</div>
            <p className="text-xs text-green-400">+{dashboardData?.mrrGrowth}% from last month</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">👥 Active Clients</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.activeClients}</div>
            <p className="text-xs text-blue-400">+{dashboardData?.newClients} this month</p>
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
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">⚡ System Uptime</CardTitle>
            <Activity className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{dashboardData?.systemUptime}%</div>
            <p className="text-xs text-green-400">All systems operational</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📈 Revenue Trend (6 Months)</CardTitle>
            <CardDescription className="text-gray-300">Monthly Recurring Revenue growth</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="month" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
                <Line type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Plan Distribution */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📊 Plan Distribution</CardTitle>
            <CardDescription className="text-gray-300">Client distribution by plan type</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={planDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}%`}
                >
                  {planDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🔄 Recent Activity</CardTitle>
          <CardDescription className="text-gray-300">Latest system events and client actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    activity.status === 'success' ? 'bg-green-400' : 
                    activity.status === 'warning' ? 'bg-yellow-400' : 'bg-red-400'
                  }`} />
                  <span className="text-white font-medium">{activity.client}</span>
                  <span className="text-gray-400 capitalize">{activity.type}</span>
                </div>
                <span className="text-gray-400 text-sm">{activity.time}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardOverview;
