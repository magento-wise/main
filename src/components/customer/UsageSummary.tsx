import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { FileText, Youtube, Zap, TrendingUp, Crown, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface UsageSummaryProps {
  userId: string;
}

interface UsageData {
  articlesUsed: number;
  articlesLimit: number;
  channelsUsed: number;
  channelsLimit: number;
  plan: string;
  daysRemaining: number;
}

const UsageSummary: React.FC<UsageSummaryProps> = ({ userId }) => {
  const [usageData, setUsageData] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const loadUsageData = async () => {
    try {
      setLoading(true);
      
      // Get customer data
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('plan_id')
        .eq('user_id', userId)
        .single();

      if (customerError) throw customerError;

      // Get billing plan data
      let limits = { max_articles_per_month: 2, max_channels: 5221 };
      if (customer.plan_id) {
        const { data: billingPlan, error: planError } = await supabase
          .from('billing_plans')
          .select('max_articles_per_month, max_channels')
          .eq('id', customer.plan_id)
          .single();
        
        if (!planError && billingPlan) {
          limits = billingPlan;
        }
      }

      // Get current month articles count
      const currentMonth = new Date().toISOString().slice(0, 7);
      const { count: articlesUsed, error: articlesError } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', `${currentMonth}-01`)
        .lt('created_at', `${currentMonth}-32`);

      if (articlesError) throw articlesError;

      // Get channels count
      const { count: channelsUsed, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('active_status', true);

      if (channelsError) throw channelsError;

      // Calculate days remaining
      const now = new Date();
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const daysRemaining = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      setUsageData({
        articlesUsed: articlesUsed || 0,
        articlesLimit: limits.max_articles_per_month,
        channelsUsed: channelsUsed || 0,
        channelsLimit: limits.max_channels,
        plan: 'current',
        daysRemaining
      });

      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error loading usage data:', error);
      toast.error('Failed to load usage data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      loadUsageData();
    }
  }, [userId]);

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-400';
    if (percentage >= 75) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-purple-900/20 to-blue-900/20 border-purple-500/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-4 h-4 animate-spin text-purple-400 mr-2" />
            <span className="text-sm text-gray-300">Loading usage...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!usageData) {
    return null;
  }

  const articlesPercentage = Math.min(100, (usageData.articlesUsed / usageData.articlesLimit) * 100);
  const channelsPercentage = Math.min(100, (usageData.channelsUsed / usageData.channelsLimit) * 100);

  return (
    <Card className="bg-gradient-to-r from-purple-900/20 to-blue-900/20 border-purple-500/30">
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-yellow-400" />
            <h3 className="text-sm font-semibold text-white">Usage Summary</h3>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-400">
              {lastUpdated.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </span>
            <button 
              onClick={loadUsageData}
              className="ml-1 p-1 hover:bg-white/10 rounded transition-colors"
            >
              <RefreshCw className="w-3 h-3 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Compact Usage Bars */}
        <div className="space-y-3">
          {/* Articles */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <FileText className="w-3 h-3 text-blue-400 flex-shrink-0" />
              <span className="text-xs text-gray-300 truncate">Articles</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-blue-400">
                {usageData.articlesUsed}/{usageData.articlesLimit}
              </span>
              <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${getProgressColor(articlesPercentage)} transition-all duration-300`}
                  style={{ width: `${articlesPercentage}%` }}
                />
              </div>
              <span className={`text-xs ${getUsageColor(articlesPercentage)}`}>
                {articlesPercentage.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Channels */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Youtube className="w-3 h-3 text-red-400 flex-shrink-0" />
              <span className="text-xs text-gray-300 truncate">Channels</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-red-400">
                {usageData.channelsUsed}/{usageData.channelsLimit}
              </span>
              <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${getProgressColor(channelsPercentage)} transition-all duration-300`}
                  style={{ width: `${channelsPercentage}%` }}
                />
              </div>
              <span className={`text-xs ${getUsageColor(channelsPercentage)}`}>
                {channelsPercentage.toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="space-y-2 mt-3 pt-3 border-t border-white/10">
          {/* Articles Generated This Month */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Generated this month</span>
              <Badge variant="outline" className="text-xs bg-blue-500/20 border-blue-500/30 text-blue-300">
                {usageData.articlesUsed} articles
              </Badge>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-400">Available</span>
              <Badge variant="outline" className="text-xs bg-green-500/20 border-green-500/30 text-green-300">
                {usageData.articlesLimit - usageData.articlesUsed} articles
              </Badge>
            </div>
          </div>

          {/* Reset Info */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Usage resets on</span>
              <Badge variant="outline" className="text-xs bg-purple-500/20 border-purple-500/30 text-purple-300">
                {new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString('en-US', { 
                  month: 'long', 
                  day: 'numeric', 
                  year: 'numeric' 
                })}
              </Badge>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-400">Reset in</span>
              <Badge variant="outline" className="text-xs bg-white/5 border-white/20">
                {usageData.daysRemaining}d
              </Badge>
            </div>
          </div>

          {/* Tracking Info */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Automatic tracking</span>
              <Badge variant="outline" className="text-xs bg-green-500/20 border-green-500/30 text-green-300">
                Active
              </Badge>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-400">View details</span>
              <Badge variant="outline" className="text-xs bg-blue-500/20 border-blue-500/30 text-blue-300">
                Below
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default UsageSummary; 