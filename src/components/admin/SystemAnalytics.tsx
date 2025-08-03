
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Clock, DollarSign, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const SystemAnalytics = () => {
  // Mock performance data
  const apiPerformance = [
    { name: 'Claude API', responseTime: 2.3, successRate: 97.8, color: '#8B5CF6' },
    { name: 'OpenAI DALL-E', responseTime: 8.7, successRate: 94.2, color: '#3B82F6' },
    { name: 'WordPress API', responseTime: 1.8, successRate: 99.1, color: '#10B981' },
    { name: 'Supabase', responseTime: 0.4, successRate: 99.9, color: '#F59E0B' },
  ];

  const errorTrends = [
    { date: '2024-01-01', claudeErrors: 2, wordpressErrors: 1, imageErrors: 3 },
    { date: '2024-01-02', claudeErrors: 1, wordpressErrors: 2, imageErrors: 2 },
    { date: '2024-01-03', claudeErrors: 3, wordpressErrors: 0, imageErrors: 1 },
    { date: '2024-01-04', claudeErrors: 0, wordpressErrors: 1, imageErrors: 2 },
    { date: '2024-01-05', claudeErrors: 2, wordpressErrors: 3, imageErrors: 1 },
    { date: '2024-01-06', claudeErrors: 1, wordpressErrors: 1, imageErrors: 0 },
  ];

  const costBreakdown = [
    { service: 'Claude API', cost: 234.56, percentage: 55.4 },
    { service: 'OpenAI', cost: 189.23, percentage: 44.6 },
  ];

  const systemHealth = [
    { metric: 'Content Generation', value: 97.8, status: 'good' },
    { metric: 'WordPress Publishing', value: 99.1, status: 'excellent' },
    { metric: 'Image Generation', value: 94.2, status: 'good' },
    { metric: 'End-to-End Success', value: 94.8, status: 'good' },
  ];

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-400';
      case 'good': return 'text-blue-400';
      case 'warning': return 'text-yellow-400';
      case 'critical': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getHealthIcon = (status: string) => {
    switch (status) {
      case 'excellent':
      case 'good':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      default:
        return <Activity className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">📊 System Analytics & Performance</h2>
        <p className="text-gray-300">Comprehensive technical performance and cost monitoring</p>
      </div>

      {/* Performance KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">⚡ Avg Response Time</CardTitle>
            <Clock className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">2.8s</div>
            <p className="text-xs text-blue-400">Across all APIs</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">✅ Success Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">97.8%</div>
            <p className="text-xs text-green-400">End-to-end success</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">💸 API Costs</CardTitle>
            <DollarSign className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">$423.79</div>
            <p className="text-xs text-purple-400">This month</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-white">📈 Profit Margin</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">86.2%</div>
            <p className="text-xs text-orange-400">After AI costs</p>
          </CardContent>
        </Card>
      </div>

      {/* API Performance Breakdown */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">⚡ API Performance Breakdown</CardTitle>
          <CardDescription className="text-gray-300">
            Response times and success rates for each service
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {apiPerformance.map((api) => (
              <div key={api.name} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: api.color }} />
                  <span className="text-white font-medium">{api.name}</span>
                </div>
                <div className="flex items-center space-x-6">
                  <div className="text-center">
                    <div className="text-white font-medium">{api.responseTime}s</div>
                    <div className="text-gray-400 text-xs">Response Time</div>
                  </div>
                  <div className="text-center">
                    <div className="text-white font-medium">{api.successRate}%</div>
                    <div className="text-gray-400 text-xs">Success Rate</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Error Trends */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">🚨 Error Trends (Last 7 Days)</CardTitle>
            <CardDescription className="text-gray-300">Track error patterns across services</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={errorTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
                <Line type="monotone" dataKey="claudeErrors" stroke="#8B5CF6" strokeWidth={2} name="Claude Errors" />
                <Line type="monotone" dataKey="wordpressErrors" stroke="#10B981" strokeWidth={2} name="WordPress Errors" />
                <Line type="monotone" dataKey="imageErrors" stroke="#F59E0B" strokeWidth={2} name="Image Errors" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Cost Breakdown */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">💸 Cost Breakdown</CardTitle>
            <CardDescription className="text-gray-300">API costs distribution this month</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={costBreakdown}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="cost"
                  label={({ service, percentage }) => `${service}: ${percentage}%`}
                >
                  <Cell fill="#8B5CF6" />
                  <Cell fill="#3B82F6" />
                </Pie>
                <Tooltip 
                  formatter={(value) => [`$${value}`, 'Cost']}
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {costBreakdown.map((item) => (
                <div key={item.service} className="flex justify-between text-sm">
                  <span className="text-gray-300">{item.service}</span>
                  <span className="text-white">${item.cost}</span>
                </div>
              ))}
              <div className="border-t border-white/10 pt-2 flex justify-between font-medium">
                <span className="text-white">Total</span>
                <span className="text-white">${costBreakdown.reduce((sum, item) => sum + item.cost, 0).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Health */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🏥 System Health Overview</CardTitle>
          <CardDescription className="text-gray-300">
            Real-time health metrics for all system components
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {systemHealth.map((metric) => (
              <div key={metric.metric} className="p-4 bg-white/5 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white text-sm font-medium">{metric.metric}</span>
                  {getHealthIcon(metric.status)}
                </div>
                <div className={`text-2xl font-bold ${getHealthColor(metric.status)}`}>
                  {metric.value}%
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                  <div 
                    className={`h-2 rounded-full ${
                      metric.status === 'excellent' ? 'bg-green-400' : 
                      metric.status === 'good' ? 'bg-blue-400' : 
                      metric.status === 'warning' ? 'bg-yellow-400' : 'bg-red-400'
                    }`}
                    style={{ width: `${metric.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Common Errors */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🔧 Common Errors Analysis</CardTitle>
          <CardDescription className="text-gray-300">
            Most frequent errors and their resolution status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <div>
                <span className="text-white font-medium">WordPress API timeouts</span>
                <p className="text-gray-400 text-sm">Connection issues with slow WordPress sites</p>
              </div>
              <div className="text-red-400 font-medium">23 occurrences</div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <div>
                <span className="text-white font-medium">Claude rate limit exceeded</span>
                <p className="text-gray-400 text-sm">API rate limiting during peak hours</p>
              </div>
              <div className="text-yellow-400 font-medium">12 occurrences</div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div>
                <span className="text-white font-medium">Invalid image generation</span>
                <p className="text-gray-400 text-sm">DALL-E content policy violations</p>
              </div>
              <div className="text-blue-400 font-medium">8 occurrences</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SystemAnalytics;
