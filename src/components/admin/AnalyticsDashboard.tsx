
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, FileText, DollarSign } from 'lucide-react';

const AnalyticsDashboard = () => {
  // Fetch analytics data
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: async () => {
      const [customersRes, articlesRes, usageRes] = await Promise.all([
        supabase.from('customers').select('plan, created_at, automation_status'),
        supabase.from('articles').select('published_at, content'),
        supabase.from('client_monthly_usage').select('*')
      ]);

      // Calculate monthly revenue
      const planPricing = { 'free': 0, 'premium': 99 };
      const activeCustomers = customersRes.data?.filter(c => c.automation_status === 'active') || [];
      const monthlyRevenue = activeCustomers.reduce((sum, customer) => 
        sum + (planPricing[customer.plan] || 0), 0);

      // Articles by month
      const articlesByMonth = articlesRes.data?.reduce((acc, article) => {
        const month = article.published_at?.slice(0, 7);
        if (month) {
          acc[month] = (acc[month] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>) || {};

      // Plan distribution
      const planDistribution = activeCustomers.reduce((acc, customer) => {
        acc[customer.plan] = (acc[customer.plan] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Calculate average word count
      const totalWords = articlesRes.data?.reduce((sum, article) => {
        const wordCount = article.content ? article.content.split(' ').length : 0;
        return sum + wordCount;
      }, 0) || 0;

      return {
        totalCustomers: customersRes.data?.length || 0,
        activeCustomers: activeCustomers.length,
        monthlyRevenue,
        totalArticles: articlesRes.data?.length || 0,
        avgWordCount: Math.round(totalWords / (articlesRes.data?.length || 1)),
        articlesByMonth: Object.entries(articlesByMonth).map(([month, count]) => ({ month, articles: count })),
        planDistribution: Object.entries(planDistribution).map(([plan, count]) => ({ plan, count, value: count }))
      };
    }
  });

  const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B'];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Analytics Dashboard</h2>
        <p className="text-gray-300">Business insights and performance metrics</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">${analytics?.monthlyRevenue || 0}</div>
            <p className="text-xs text-gray-400">Monthly recurring revenue</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Active Customers</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{analytics?.activeCustomers || 0}</div>
            <p className="text-xs text-gray-400">of {analytics?.totalCustomers || 0} total</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Total Articles</CardTitle>
            <FileText className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{analytics?.totalArticles || 0}</div>
            <p className="text-xs text-gray-400">Published to date</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Avg Word Count</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{analytics?.avgWordCount || 0}</div>
            <p className="text-xs text-gray-400">Words per article</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Articles by Month */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Articles Published by Month</CardTitle>
            <CardDescription className="text-gray-300">
              Monthly content publication trends
            </CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.articlesByMonth || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="month" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F9FAFB'
                  }} 
                />
                <Bar dataKey="articles" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Plan Distribution */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Customer Plan Distribution</CardTitle>
            <CardDescription className="text-gray-300">
              Breakdown of customers by subscription tier
            </CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.planDistribution || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ plan, count }) => `${plan}: ${count}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {(analytics?.planDistribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F9FAFB'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">System Performance</CardTitle>
            <CardDescription className="text-gray-300">
              Key operational metrics
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Content Success Rate</span>
              <span className="text-green-400 font-semibold">98.5%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Avg Processing Time</span>
              <span className="text-blue-400 font-semibold">8.3 min</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">System Uptime</span>
              <span className="text-green-400 font-semibold">99.9%</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Financial Metrics</CardTitle>
            <CardDescription className="text-gray-300">
              Revenue and growth indicators
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">ARPU</span>
              <span className="text-green-400 font-semibold">
                ${Math.round((analytics?.monthlyRevenue || 0) / (analytics?.activeCustomers || 1))}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Growth Rate</span>
              <span className="text-green-400 font-semibold">+12.5%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Churn Rate</span>
              <span className="text-yellow-400 font-semibold">2.1%</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Content Quality</CardTitle>
            <CardDescription className="text-gray-300">
              Content generation metrics
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Avg Article Length</span>
              <span className="text-blue-400 font-semibold">{analytics?.avgWordCount || 0} words</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">AI Detection Rate</span>
              <span className="text-green-400 font-semibold">2.1%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Customer Satisfaction</span>
              <span className="text-green-400 font-semibold">4.8/5</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
