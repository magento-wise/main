
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { DollarSign, TrendingUp, Users, Target, Lightbulb } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

const RevenueManagement = () => {
  // No mock data - all values set to show "No data" state
  const revenueData = {
    mrr: 0,
    breakdown: {
      starter: { clients: 0, revenue: 0, price: 49 },
      basic: { clients: 0, revenue: 0, price: 59 },
      pro: { clients: 0, revenue: 0, price: 69 },
      scale: { clients: 0, revenue: 0, price: 99 }
    },
    growth: {
      newMrr: 0,
      churnedMrr: 0,
      netGrowth: 0,
      growthPercentage: 0
    },
    arpu: 0
  };

  const monthlyGrowth = [];
  const planPerformance = [];
  const usageAnalytics = [];

  const hasData = revenueData.mrr > 0 || monthlyGrowth.length > 0 || planPerformance.length > 0;

  if (!hasData) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">💰 Revenue Management</h2>
          <p className="text-gray-300">Comprehensive revenue analytics and billing insights</p>
        </div>
        <div className="text-center py-12">
          <div className="text-gray-400 text-lg">No data</div>
          <p className="text-gray-500 text-sm mt-2">No revenue data available yet</p>
        </div>
      </div>
    );
  }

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
            <CardTitle className="text-white">
              <Target className="h-4 w-4 inline mr-1" />
              Usage Analytics
            </CardTitle>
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
                      <CardTitle className="text-white">
              <Lightbulb className="h-4 w-4 inline mr-1" />
              Optimization Insights
            </CardTitle>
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
