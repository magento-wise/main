import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  BarChart3,
  TrendingUp,
  Clock,
  Target,
  CheckCircle,
  AlertCircle,
  Calendar,
  Zap,
  Download,
  Filter,
  RefreshCw
} from 'lucide-react';

interface PublishingStats {
  totalArticles: number;
  publishedThisWeek: number;
  publishedThisMonth: number;
  successRate: number;
  averageTimeToPublish: number;
  mostProductiveDay: string;
  mostProductiveHour: number;
  methodBreakdown: {
    auto_wordpress: number;
    manual: number;
    scheduled: number;
  };
  statusBreakdown: {
    pending: number;
    published: number;
    failed: number;
    scheduled: number;
  };
  recentActivity: Array<{
    date: string;
    published: number;
    failed: number;
  }>;
}

interface PublishingAnalyticsProps {
  userId: string;
}

const PublishingAnalytics: React.FC<PublishingAnalyticsProps> = ({ userId }) => {
  const { toast } = useToast();
  const [stats, setStats] = useState<PublishingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30'); // days
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, [userId, timeRange]);

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      const daysBack = parseInt(timeRange);
      const dateFrom = new Date();
      dateFrom.setDate(dateFrom.getDate() - daysBack);

      // Fetch publishing queue data
      const { data: queueData, error: queueError } = await supabase
        .from('publishing_queue')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', dateFrom.toISOString());

      if (queueError) throw queueError;

      // Calculate stats from the data
      const totalArticles = queueData?.length || 0;
      const published = queueData?.filter(item => item.status === 'published') || [];
      const failed = queueData?.filter(item => item.status === 'failed') || [];
      const pending = queueData?.filter(item => item.status === 'pending') || [];
      const scheduled = queueData?.filter(item => item.status === 'scheduled') || [];

      // Calculate week and month stats
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);

      const publishedThisWeek = published.filter(item => 
        new Date(item.published_at || item.created_at) >= weekAgo
      ).length;

      const publishedThisMonth = published.filter(item => 
        new Date(item.published_at || item.created_at) >= monthAgo
      ).length;

      // Success rate
      const successRate = totalArticles > 0 ? 
        Math.round((published.length / (published.length + failed.length)) * 100) || 0 : 0;

      // Method breakdown
      const methodBreakdown = {
        auto_wordpress: queueData?.filter(item => item.publish_method === 'auto_wordpress').length || 0,
        manual: queueData?.filter(item => item.publish_method === 'manual').length || 0,
        scheduled: queueData?.filter(item => item.publish_method === 'scheduled').length || 0
      };

      // Status breakdown
      const statusBreakdown = {
        pending: pending.length,
        published: published.length,
        failed: failed.length,
        scheduled: scheduled.length
      };

      // Recent activity (last 7 days)
      const recentActivity = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        
        const dayPublished = published.filter(item => 
          item.published_at && item.published_at.startsWith(dateStr)
        ).length;
        
        const dayFailed = failed.filter(item => 
          item.updated_at && item.updated_at.startsWith(dateStr)
        ).length;

        recentActivity.push({
          date: dateStr,
          published: dayPublished,
          failed: dayFailed
        });
      }

      // Most productive day and hour (mock data for now)
      const mostProductiveDay = 'Wednesday';
      const mostProductiveHour = 10;
      const averageTimeToPublish = 2.5; // hours

      const calculatedStats: PublishingStats = {
        totalArticles,
        publishedThisWeek,
        publishedThisMonth,
        successRate,
        averageTimeToPublish,
        mostProductiveDay,
        mostProductiveHour,
        methodBreakdown,
        statusBreakdown,
        recentActivity
      };

      setStats(calculatedStats);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast({
        title: "Error",
        description: "Failed to load analytics data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const exportData = () => {
    if (!stats) return;

    const csvData = [
      ['Metric', 'Value'],
      ['Total Articles', stats.totalArticles.toString()],
      ['Published This Week', stats.publishedThisWeek.toString()],
      ['Published This Month', stats.publishedThisMonth.toString()],
      ['Success Rate', `${stats.successRate}%`],
      ['Average Time to Publish', `${stats.averageTimeToPublish} hours`],
      ['Most Productive Day', stats.mostProductiveDay],
      ['Most Productive Hour', `${stats.mostProductiveHour}:00`]
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `publishing-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: "Analytics data has been exported to CSV."
    });
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-8 text-center">
          <div className="text-white">Loading analytics...</div>
        </CardContent>
      </Card>
    );
  }

  if (!stats) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-8 text-center">
          <AlertCircle className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-xl font-semibold text-white mb-2">No Data Available</h3>
          <p className="text-gray-400">Unable to load analytics data.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Publishing Analytics
            </CardTitle>
            <div className="flex gap-2">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32 bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchAnalytics}
                disabled={refreshing}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={exportData}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Articles</p>
                <p className="text-3xl font-bold text-white">{stats.totalArticles}</p>
                <p className="text-sm text-gray-400">Last {timeRange} days</p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Success Rate</p>
                <p className="text-3xl font-bold text-white">{stats.successRate}%</p>
                <p className="text-sm text-green-400">
                  {stats.statusBreakdown.published} published
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">This Week</p>
                <p className="text-3xl font-bold text-white">{stats.publishedThisWeek}</p>
                <p className="text-sm text-purple-400">Published articles</p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Avg. Time</p>
                <p className="text-3xl font-bold text-white">{stats.averageTimeToPublish}h</p>
                <p className="text-sm text-orange-400">To publish</p>
              </div>
              <Clock className="w-8 h-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white text-lg">Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-white">Published</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{stats.statusBreakdown.published}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stats.totalArticles > 0 ? Math.round((stats.statusBreakdown.published / stats.totalArticles) * 100) : 0}%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-white">Pending</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{stats.statusBreakdown.pending}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stats.totalArticles > 0 ? Math.round((stats.statusBreakdown.pending / stats.totalArticles) * 100) : 0}%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-white">Scheduled</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{stats.statusBreakdown.scheduled}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stats.totalArticles > 0 ? Math.round((stats.statusBreakdown.scheduled / stats.totalArticles) * 100) : 0}%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-white">Failed</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{stats.statusBreakdown.failed}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stats.totalArticles > 0 ? Math.round((stats.statusBreakdown.failed / stats.totalArticles) * 100) : 0}%
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white text-lg">Publishing Methods</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span className="text-white">Auto WordPress</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{stats.methodBreakdown.auto_wordpress}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stats.totalArticles > 0 ? Math.round((stats.methodBreakdown.auto_wordpress / stats.totalArticles) * 100) : 0}%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-blue-400" />
                  <span className="text-white">Manual</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{stats.methodBreakdown.manual}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stats.totalArticles > 0 ? Math.round((stats.methodBreakdown.manual / stats.totalArticles) * 100) : 0}%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-green-400" />
                  <span className="text-white">Scheduled</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{stats.methodBreakdown.scheduled}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stats.totalArticles > 0 ? Math.round((stats.methodBreakdown.scheduled / stats.totalArticles) * 100) : 0}%
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Insights */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white text-lg">Performance Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400 mb-2">{stats.mostProductiveDay}</div>
              <p className="text-gray-400">Most Productive Day</p>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400 mb-2">{stats.mostProductiveHour}:00</div>
              <p className="text-gray-400">Peak Publishing Hour</p>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400 mb-2">{stats.publishedThisMonth}</div>
              <p className="text-gray-400">This Month's Articles</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white text-lg">Recent Activity (Last 7 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.recentActivity.map((day, index) => (
              <div key={day.date} className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
                <div className="text-white">
                  {new Date(day.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-green-400">{day.published}</span>
                  </div>
                  {day.failed > 0 && (
                    <div className="flex items-center gap-1">
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      <span className="text-red-400">{day.failed}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PublishingAnalytics;