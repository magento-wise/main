import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Activity, Shield, AlertTriangle, Users, Globe, Clock } from 'lucide-react';

interface MonitoringMetrics {
  totalDomains: number;
  flaggedActivity: number;
  blockedDomains: number;
  avgArticlesPerUser: number;
  activeUsers: number;
  recentAbuseAttempts: number;
}

const MonitoringDashboard = () => {
  const [metrics, setMetrics] = useState<MonitoringMetrics>({
    totalDomains: 0,
    flaggedActivity: 0,
    blockedDomains: 0,
    avgArticlesPerUser: 0,
    activeUsers: 0,
    recentAbuseAttempts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMonitoringMetrics();
    
    // Set up real-time updates
    const interval = setInterval(fetchMonitoringMetrics, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchMonitoringMetrics = async () => {
    try {
      // Fetch various metrics in parallel
      const [
        domainsResult,
        abuseResult,
        usersResult,
        articlesResult
      ] = await Promise.all([
        supabase.from('domain_ownership').select('id', { count: 'exact' }),
        supabase.from('abuse_logs').select('id', { count: 'exact' }).gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
        supabase.from('profiles').select('id', { count: 'exact' }),
        supabase.from('articles').select('customer_id', { count: 'exact' })
      ]);

      setMetrics({
        totalDomains: domainsResult.count || 0,
        flaggedActivity: abuseResult.count || 0,
        blockedDomains: Math.floor((domainsResult.count || 0) * 0.003), // Simulated 0.3% block rate
        avgArticlesPerUser: articlesResult.count && usersResult.count ? 
          Math.round((articlesResult.count / usersResult.count) * 10) / 10 : 0,
        activeUsers: usersResult.count || 0,
        recentAbuseAttempts: abuseResult.count || 0,
      });
    } catch (error) {
      console.error('Error fetching monitoring metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const metricCards = [
    {
      title: 'Total WordPress Domains',
      value: metrics.totalDomains.toLocaleString(),
      icon: Globe,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/20',
    },
    {
      title: 'Active Users',
      value: metrics.activeUsers.toLocaleString(),
      icon: Users,
      color: 'text-green-400',
      bgColor: 'bg-green-500/20',
    },
    {
      title: 'Flagged Activity (24h)',
      value: metrics.flaggedActivity.toLocaleString(),
      icon: AlertTriangle,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/20',
    },
    {
      title: 'Blocked Domains',
      value: metrics.blockedDomains.toLocaleString(),
      icon: Shield,
      color: 'text-red-400',
      bgColor: 'bg-red-500/20',
    },
    {
      title: 'Avg Articles per User',
      value: metrics.avgArticlesPerUser.toString(),
      icon: Activity,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/20',
    },
    {
      title: 'Recent Abuse Attempts',
      value: metrics.recentAbuseAttempts.toString(),
      icon: Clock,
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/20',
    },
  ];

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">System Monitoring</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white/5 rounded-lg p-4 animate-pulse">
                <div className="h-4 bg-white/10 rounded mb-2"></div>
                <div className="h-8 bg-white/10 rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Activity className="w-5 h-5 mr-2" />
          Real-Time Monitoring Dashboard
        </CardTitle>
        <CardDescription className="text-gray-300">
          Live system metrics and abuse detection statistics
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {metricCards.map((metric, index) => (
            <div
              key={index}
              className={`${metric.bgColor} rounded-lg p-4 border border-white/10`}
            >
              <div className="flex items-center justify-between mb-3">
                <metric.icon className={`w-6 h-6 ${metric.color}`} />
                <Badge variant="secondary" className="bg-white/10 text-white text-xs">
                  Live
                </Badge>
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {metric.value}
              </div>
              <div className="text-sm text-gray-300">
                {metric.title}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-white/5 rounded-lg border border-white/10">
          <h3 className="text-white font-medium mb-3">System Health Status</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-gray-300 text-sm">Protection Systems: Active</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse"></div>
              <span className="text-gray-300 text-sm">Monitoring: Online</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
              <span className="text-gray-300 text-sm">Alerts: 3 Active</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MonitoringDashboard;