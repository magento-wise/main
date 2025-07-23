import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BarChart3, TrendingUp, Eye, Share, Calendar } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface AnalyticsTabProps {
  customerId: string;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ customerId }) => {
  const { user } = useAuth();
  const [publishingData, setPublishingData] = useState<any[]>([]);
  const [topArticles, setTopArticles] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalPublished: 0,
    publishedThisWeek: 0,
    publishedThisMonth: 0,
    avgPerWeek: 0
  });

  useEffect(() => {
    if (customerId) {
      fetchAnalyticsData();
    }
  }, [customerId]);

  const fetchAnalyticsData = async () => {
    try {
      // Get customer data first
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customerError) throw customerError;

      // Get published articles for the last 30 days  
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: publishedArticles, error } = await supabase
        .from('articles_with_video_info')
        .select('*')
        .eq('customer_id', customerData.id)
        .eq('workflow_stage', 'published')
        .gte('published_at', thirtyDaysAgo.toISOString())
        .order('published_at', { ascending: true });

      if (error) throw error;

      // Process data for chart
      const chartData = processPublishingData(publishedArticles || []);
      setPublishingData(chartData);

      // Calculate stats
      const now = new Date();
      const weekAgo = new Date();
      weekAgo.setDate(now.getDate() - 7);
      const monthAgo = new Date();
      monthAgo.setDate(now.getDate() - 30);

      const thisWeek = (publishedArticles || []).filter(a => new Date(a.published_at) >= weekAgo).length;
      const thisMonth = (publishedArticles || []).filter(a => new Date(a.published_at) >= monthAgo).length;

      setStats({
        totalPublished: publishedArticles?.length || 0,
        publishedThisWeek: thisWeek,
        publishedThisMonth: thisMonth,
        avgPerWeek: Math.round(thisMonth / 4.3) // Average weeks in a month
      });

      // Set top articles (for now, just show recent ones)
      setTopArticles((publishedArticles || []).slice(0, 5));

    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const processPublishingData = (articles: any[]) => {
    const dailyCount: { [key: string]: number } = {};
    
    articles.forEach(article => {
      const date = new Date(article.published_at).toISOString().split('T')[0];
      dailyCount[date] = (dailyCount[date] || 0) + 1;
    });

    return Object.entries(dailyCount)
      .map(([date, count]) => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        articles: count
      }))
      .slice(-14); // Last 14 days
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60">Total Published</p>
                <p className="text-2xl font-bold text-white">{stats.totalPublished}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60">This Week</p>
                <p className="text-2xl font-bold text-white">{stats.publishedThisWeek}</p>
              </div>
              <Calendar className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60">This Month</p>
                <p className="text-2xl font-bold text-white">{stats.publishedThisMonth}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60">Avg/Week</p>
                <p className="text-2xl font-bold text-white">{stats.avgPerWeek}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Publishing Activity (Last 14 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={publishingData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#F9FAFB'
                    }} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="articles" 
                    stroke="#3B82F6" 
                    strokeWidth={2}
                    dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Recent Published Articles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topArticles.length === 0 ? (
                <div className="text-center py-8">
                  <BarChart3 className="mx-auto h-12 w-12 text-white/20 mb-4" />
                  <p className="text-white/40">No published articles yet</p>
                </div>
              ) : (
                topArticles.map((article, index) => (
                  <div key={article.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex-1">
                      <h4 className="text-white font-medium text-sm truncate">{article.title}</h4>
                      <p className="text-white/60 text-xs">
                        Published: {new Date(article.published_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        #{index + 1}
                      </Badge>
                      <div className="flex items-center gap-1 text-white/40 text-xs">
                        <Eye className="w-3 h-3" />
                        <span>-</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};