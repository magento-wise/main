import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  FileText, 
  Youtube, 
  Calendar, 
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

interface UsageData {
  articlesUsed: number;
  articlesLimit: number;
  articlesRemaining: number;
  articlesPercentage: number;
  channelsUsed: number;
  channelsLimit: number;
  channelsRemaining: number;
  channelsPercentage: number;
  dailyAverage: number;
  peakDay: number;
  totalThisPeriod: number;
  periodStart: string;
  periodEnd: string;
  daysRemaining: number;
}

const UsageDashboardWidget = () => {
  const { user } = useAuth();
  const [usageData, setUsageData] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsageData();
  }, [user]);

  const loadUsageData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get customer data (use only existing columns)
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id, plan, user_id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      // Get current usage
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      // Count articles this month
      const { count: articlesCount } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', customerData.user_id)
        .gte('created_at', `${currentMonth}-01`)
        .lt('created_at', `${currentMonth}-32`);

      // Count YouTube channels
      const { count: channelsCount } = await supabase
        .from('youtube_channels')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', customerData.user_id)
        .eq('active_status', true);

      // Calculate billing period
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const daysRemaining = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      // Get user's effective limits from billing plan system
      const { data: userLimits, error: limitsError } = await supabase
        .rpc('get_user_effective_limits', { p_user_id: user?.id });

      if (limitsError) {
        console.error('Error fetching user limits:', limitsError);
      }

      // Calculate usage statistics
      const articlesUsed = articlesCount || 0;
      const articlesLimit = userLimits?.[0]?.max_articles_per_month || 10;
      const articlesRemaining = Math.max(0, articlesLimit - articlesUsed);
      const articlesPercentage = articlesLimit > 0 ? (articlesUsed / articlesLimit) * 100 : 0;

      const channelsUsed = channelsCount || 0;
      const channelsLimit = userLimits?.[0]?.max_channels || 2;
      const channelsRemaining = Math.max(0, channelsLimit - channelsUsed);
      const channelsPercentage = channelsLimit > 0 ? (channelsUsed / channelsLimit) * 100 : 0;

      // Calculate timeline data (simplified for now)
      const daysInMonth = periodEnd.getDate();
      const daysElapsed = now.getDate();
      const dailyAverage = daysElapsed > 0 ? Math.round((articlesUsed / daysElapsed) * 10) / 10 : 0;
      const peakDay = Math.max(1, Math.ceil(articlesUsed / Math.max(1, daysElapsed)));
      const totalThisPeriod = articlesUsed;

      setUsageData({
        articlesUsed,
        articlesLimit,
        articlesRemaining,
        articlesPercentage,
        channelsUsed,
        channelsLimit,
        channelsRemaining,
        channelsPercentage,
        dailyAverage,
        peakDay,
        totalThisPeriod,
        periodStart: periodStart.toISOString().split('T')[0],
        periodEnd: periodEnd.toISOString().split('T')[0],
        daysRemaining
      });

    } catch (error) {
      console.error('Error loading usage data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="w-[500px] h-[350px] bg-white border-gray-200 shadow-sm">
        <CardContent className="p-4 h-full flex items-center justify-center">
          <div className="flex items-center gap-2 text-gray-500">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
            <span className="text-sm">Loading usage data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!usageData) {
    return (
      <Card className="w-[500px] h-[350px] bg-white border-gray-200 shadow-sm">
        <CardContent className="p-4 h-full flex items-center justify-center">
          <div className="text-center text-gray-500">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm">Unable to load usage data</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <Card className="w-[500px] h-[350px] bg-white border-gray-200 shadow-sm">
      <CardContent className="p-4 h-full">
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Usage Dashboard</h3>
            <Badge variant="outline" className="text-xs">
              {usageData.daysRemaining} days left
            </Badge>
          </div>

          {/* Main Content - 2 Column Layout */}
          <div className="flex-1 grid grid-cols-2 gap-4">
            {/* Left Column */}
            <div className="space-y-4">
              {/* Articles Section */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="h-4 w-4 text-gray-600" />
                  <span className="text-sm font-medium text-gray-900">Articles This Month</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">
                      {usageData.articlesUsed} of {usageData.articlesLimit} used
                    </span>
                    <span className={`text-xs font-medium ${getUsageColor(usageData.articlesPercentage)}`}>
                      {usageData.articlesPercentage.toFixed(1)}%
                    </span>
                  </div>
                  <Progress 
                    value={usageData.articlesPercentage} 
                    className="h-1.5"
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">{usageData.articlesRemaining} remaining</span>
                    <span className="text-xs text-gray-500">30 days left</span>
                  </div>
                </div>
              </div>

              {/* YouTube Channels Section */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Youtube className="h-4 w-4 text-gray-600" />
                  <span className="text-sm font-medium text-gray-900">YouTube Channels</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">
                      {usageData.channelsUsed} of {usageData.channelsLimit} connected
                    </span>
                    <span className={`text-xs font-medium ${getUsageColor(usageData.channelsPercentage)}`}>
                      {usageData.channelsPercentage.toFixed(1)}%
                    </span>
                  </div>
                  <Progress 
                    value={usageData.channelsPercentage} 
                    className="h-1.5"
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">{usageData.channelsRemaining} available</span>
                    <span className="text-xs text-green-600 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Within Limit
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Usage Timeline */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="h-4 w-4 text-gray-600" />
                  <span className="text-sm font-medium text-gray-900">Usage Timeline</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-600">Daily Average:</span>
                    <span className="text-xs font-medium text-gray-900">{usageData.dailyAverage}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-600">Peak Day:</span>
                    <span className="text-xs font-medium text-gray-900">{usageData.peakDay}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-600">Total This Period:</span>
                    <span className="text-xs font-medium text-gray-900">{usageData.totalThisPeriod}</span>
                  </div>
                </div>
              </div>

              {/* Billing Period */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-4 w-4 text-gray-600" />
                  <span className="text-sm font-medium text-gray-900">Billing Period</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-600">Start:</span>
                    <span className="text-xs font-medium text-gray-900">{usageData.periodStart}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-600">End:</span>
                    <span className="text-xs font-medium text-gray-900">{usageData.periodEnd}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-600">Next Reset:</span>
                    <span className="text-xs font-medium text-gray-900">{usageData.periodEnd}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default UsageDashboardWidget; 