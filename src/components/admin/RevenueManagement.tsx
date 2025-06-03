
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { DollarSign, TrendingUp, Users, Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

const RevenueManagement = () => {
  // Mock revenue data
  const revenueData = {
    mrr: 3059,
    breakdown: {
      starter: { clients: 24, revenue: 1176, price: 49 },
      basic: { clients: 10, revenue: 590, price: 59 },
      pro: { clients: 13, revenue: 897, price: 69 },
      scale: { clients: 4, revenue: 396, price: 99 }
    },
    growth: {
      newMrr: 423,
      churnedMrr: 138,
      netGrowth: 285,
      growthPercentage: 10.3
    },
    arpu: 65.19
  };

  const monthlyGrowth = [
    { month: 'Jan', newMrr: 240, churnedMrr: 80, netGrowth: 160 },
    { month: 'Feb', newMrr: 320, churnedMrr: 120, netGrowth: 200 },
    { month: 'Mar', newMrr: 380, churnedMrr: 95, netGrowth: 285 },
    { month: 'Apr', newMrr: 290, churnedMrr: 150, netGrowth: 140 },
    { month: 'May', newMrr: 410, churnedMrr: 110, netGrowth: 300 },
    { month: 'Jun', newMrr: 423, churnedMrr: 138, netGrowth: 285 },
  ];

  const planPerformance = [
    { plan: 'Starter', clients: 24, revenue: 1176, satisfaction: 85, color: '#8B5CF6' },
    { plan: 'Basic', clients: 10, revenue: 590, satisfaction: 88, color: '#3B82F6' },
    { plan: 'Pro', clients: 13, revenue: 897, satisfaction: 95, color: '#10B981' },
    { plan: 'Scale', clients: 4, revenue: 396, satisfaction: 92, color: '#F59E0B' },
  ];

  const usageAnalytics = [
    { plan: 'Starter', used: 156, total: 384, percentage: 41 },
    { plan: 'Basic', used: 89, total: 300, percentage: 30 },
    { plan: 'Pro', used: 267, total: 780, percentage: 34 },
    { plan: 'Scale', used: 187, total: 480, percentage: 39 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">💰 Revenue Management</h2>
        <p className="text-gray-300">Comprehensive revenue analytics and billing insights</p>
      </div>

      {/* Revenue KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">Total MRR</CardTitle>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">${revenueData.mrr.toLocaleString()}</div>
            <p className="text-xs text-green-400">+{revenueData.growth.growthPercentage}% growth</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">New MRR</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">+${revenueData.growth.newMrr}</div>
            <p className="text-xs text-blue-400">This month</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">ARPU</CardTitle>
            <Users className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">${revenueData.arpu}</div>
            <p className="text-xs text-purple-400">Average revenue per user</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">Net Growth</CardTitle>
            <Target className="h-4 w-4 text-orange-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">+${revenueData.growth.netGrowth}</div>
            <p className="text-xs text-orange-400">After churn</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Breakdown */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">📊 Revenue Breakdown by Plan</CardTitle>
          <CardDescription className="text-gray-300">
            Detailed analysis of revenue per subscription plan
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {Object.entries(revenueData.breakdown).map(([plan, data]) => (
              <div key={plan} className="p-4 bg-white/5 rounded-lg">
                <h3 className="text-white font-medium capitalize">{plan} Plan</h3>
                <div className="mt-2">
                  <div className="text-2xl font-bold text-white">${data.revenue}</div>
                  <div className="text-sm text-gray-400">{data.clients} clients × ${data.price}/mo</div>
                </div>
              </div>
            ))}
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={planPerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="plan" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="revenue" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Growth Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📈 Growth Metrics</CardTitle>
            <CardDescription className="text-gray-300">Monthly revenue growth and churn</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyGrowth}>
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
                <Line type="monotone" dataKey="newMrr" stroke="#10B981" strokeWidth={2} name="New MRR" />
                <Line type="monotone" dataKey="churnedMrr" stroke="#EF4444" strokeWidth={2} name="Churned MRR" />
                <Line type="monotone" dataKey="netGrowth" stroke="#3B82F6" strokeWidth={2} name="Net Growth" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">🎯 Usage Analytics</CardTitle>
            <CardDescription className="text-gray-300">Plan utilization and capacity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {usageAnalytics.map((plan) => (
                <div key={plan.plan} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-white">{plan.plan}</span>
                    <span className="text-gray-400">{plan.used}/{plan.total} articles ({plan.percentage}%)</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full" 
                      style={{ width: `${plan.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Optimization Insights */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">💡 Optimization Insights</CardTitle>
          <CardDescription className="text-gray-300">
            AI-powered recommendations to increase revenue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <h3 className="text-blue-400 font-medium mb-2">Upgrade Opportunities</h3>
              <p className="text-gray-300 text-sm">12 Starter clients could upgrade to Basic</p>
              <p className="text-blue-400 text-xs mt-1">Potential: +$120/month</p>
            </div>
            
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <h3 className="text-yellow-400 font-medium mb-2">High Usage Alert</h3>
              <p className="text-gray-300 text-sm">3 Basic clients are at 90%+ usage</p>
              <p className="text-yellow-400 text-xs mt-1">Risk of churn if not upgraded</p>
            </div>
            
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
              <h3 className="text-green-400 font-medium mb-2">High Satisfaction</h3>
              <p className="text-gray-300 text-sm">Pro plan has highest satisfaction rate</p>
              <p className="text-green-400 text-xs mt-1">95% satisfaction score</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RevenueManagement;
