import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  FileText, 
  Youtube, 
  Calendar,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Crown,
  Zap,
  BarChart3,
  Bell,
  Clock,
  Users,
  Settings,
  Eye
} from 'lucide-react';

interface UsageData {
  articlesUsed: number;
  articlesLimit: number;
  channelsUsed: number;
  channelsLimit: number;
  plan: string;
  daysRemaining: number;
  estimatedMonthlyUsage: number;
  onTrackForLimit: boolean;
}

const UsageProgressBar: React.FC = () => {
  const [usageData, setUsageData] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsageData();
  }, []);

  const loadUsageData = async () => {
    try {
      setLoading(true);
      console.log('🔍 UsageProgressBar: Starting to load usage data...');
      
      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error('❌ UsageProgressBar: User error:', userError);
        throw userError;
      }
      console.log('✅ UsageProgressBar: User loaded:', userData.user?.email);

      // Get customer data
      let customerData;
      try {
        const { data: customerResult, error: customerError } = await supabase
          .from('customers')
          .select(`id, plan, plan_id`)
          .eq('user_id', userData.user.id)
          .single();
        
        if (customerError) {
          console.error('❌ UsageProgressBar: Customer error:', customerError);
          // Use fallback customer data
          customerData = {
            id: userData.user.id,
            plan: 'free',
            plan_id: null
          };
        } else {
          customerData = customerResult;
        }
      } catch (error) {
        console.error('❌ UsageProgressBar: Customer query failed:', error);
        customerData = {
          id: userData.user.id,
          plan: 'free',
          plan_id: null
        };
      }

      console.log('✅ UsageProgressBar: Customer data:', customerData);

      // Get user effective limits with fallback
      let limits;
      try {
        console.log('🔍 UsageProgressBar: Calling get_user_effective_limits...');
        const { data: limitsData, error: limitsError } = await supabase
          .rpc('get_user_effective_limits', { p_user_id: userData.user.id });
        
        if (limitsError) {
          console.error('❌ UsageProgressBar: Limits RPC error:', limitsError);
          throw limitsError;
        }
        
        if (limitsData && limitsData.length > 0 && limitsData[0]) {
          limits = limitsData[0];
          console.log('✅ UsageProgressBar: Using RPC limits:', limits);
        } else {
          throw new Error('No limits data returned from RPC');
        }
      } catch (rpcError) {
        console.error('❌ UsageProgressBar: RPC failed, using fallback limits:', rpcError);
        // Fallback to default limits
        const plan = customerData.plan || 'free';
        limits = getDefaultLimits(plan);
        console.log('🔄 UsageProgressBar: Using fallback limits:', limits);
      }

      // Count articles this month
      let articlesCount = 0;
      try {
        const currentMonth = new Date().toISOString().slice(0, 7);
        console.log('🔍 UsageProgressBar: Counting articles for month:', currentMonth);
        
        const { count: articlesResult, error: articlesError } = await supabase
          .from('articles')
          .select('*', { count: 'exact', head: true })
          .eq('customer_id', customerData.id)
          .gte('created_at', `${currentMonth}-01`)
          .lt('created_at', `${currentMonth}-32`);

        if (articlesError) {
          console.error('❌ UsageProgressBar: Articles count error:', articlesError);
        } else {
          articlesCount = articlesResult || 0;
        }
      } catch (error) {
        console.error('❌ UsageProgressBar: Articles query failed:', error);
      }

      // Count YouTube channels
      let channelsCount = 0;
      try {
        console.log('🔍 UsageProgressBar: Counting YouTube channels...');
        
        const { count: channelsResult, error: channelsError } = await supabase
          .from('youtube_channels')
          .select('*', { count: 'exact', head: true })
          .eq('customer_id', customerData.id)
          .eq('active_status', true);

        if (channelsError) {
          console.error('❌ UsageProgressBar: Channels count error:', channelsError);
        } else {
          channelsCount = channelsResult || 0;
        }
      } catch (error) {
        console.error('❌ UsageProgressBar: Channels query failed:', error);
      }

      // Calculate billing period and usage projections
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const daysRemaining = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
      const daysInMonth = periodEnd.getDate();
      const daysElapsed = now.getDate();
      const estimatedMonthlyUsage = daysElapsed > 0 ? Math.round((articlesCount / daysElapsed) * daysInMonth) : 0;
      const onTrackForLimit = estimatedMonthlyUsage <= limits.max_articles_per_month;

      console.log('📊 UsageProgressBar: Final usage stats:', {
        articlesUsed: articlesCount,
        articlesLimit: limits.max_articles_per_month,
        channelsUsed: channelsCount,
        channelsLimit: limits.max_channels,
        plan: customerData.plan,
        daysRemaining,
        estimatedMonthlyUsage,
        onTrackForLimit
      });

      setUsageData({
        articlesUsed: articlesCount,
        articlesLimit: limits.max_articles_per_month,
        channelsUsed: channelsCount,
        channelsLimit: limits.max_channels,
        plan: customerData.plan || 'free',
        daysRemaining,
        estimatedMonthlyUsage,
        onTrackForLimit
      });

      console.log('✅ UsageProgressBar: Data loaded successfully');

    } catch (error) {
      console.error('❌ UsageProgressBar: Error loading usage data:', error);
      toast.error('Failed to load usage information');
      
      // Set fallback data to prevent "Unable to load" message
      setUsageData({
        articlesUsed: 0,
        articlesLimit: 10,
        channelsUsed: 0,
        channelsLimit: 2,
        plan: 'free',
        daysRemaining: 30,
        estimatedMonthlyUsage: 0,
        onTrackForLimit: true
      });
    } finally {
      setLoading(false);
    }
  };

  const getDefaultLimits = (plan: string) => {
    const planLimits = {
      free: { max_articles_per_month: 10, max_channels: 2 },
      professional: { max_articles_per_month: 50, max_channels: 10 },
      premium: { max_articles_per_month: 50, max_channels: 10 },
      agency: { max_articles_per_month: 200, max_channels: 50 },
      enterprise: { max_articles_per_month: 500, max_channels: 200 }
    };
    return planLimits[plan as keyof typeof planLimits] || planLimits.free;
  };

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

  const getPlanBadgeColor = (plan: string) => {
    switch (plan) {
      case 'free': return 'secondary';
      case 'professional': return 'default';
      case 'agency': return 'destructive';
      case 'enterprise': return 'outline';
      default: return 'secondary';
    }
  };

  const getPlanIcon = (plan: string) => {
    switch (plan) {
      case 'enterprise': return <Crown className="h-4 w-4" />;
      case 'agency': return <Zap className="h-4 w-4" />;
      case 'professional': return <TrendingUp className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading Usage Information...</CardTitle>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!usageData) {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Unable to load usage information. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }

  const articlesPercentage = Math.min(100, (usageData.articlesUsed / usageData.articlesLimit) * 100);
  const channelsPercentage = Math.min(100, (usageData.channelsUsed / usageData.channelsLimit) * 100);

  return (
    <div className="space-y-4">
      {/* Usage Summary Section - Similar to "New Videos Detected" */}
      <div className="bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/30 rounded-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
              <FileText className="w-4 h-4 text-yellow-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Usage Summary</h3>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="bg-red-500/20 text-red-300 border-red-500/30">
              {usageData.articlesUsed} Articles
            </Badge>
            <Badge variant="secondary" className="bg-white/10 text-white border-white/20">
              {usageData.channelsUsed} Channels
            </Badge>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <FileText className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-gray-300">Articles This Month</span>
            </div>
            <div className="text-2xl font-bold text-blue-400">{usageData.articlesUsed}</div>
            <div className="text-xs text-gray-400">of {usageData.articlesLimit} limit</div>
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <Youtube className="w-4 h-4 text-red-400" />
              <span className="text-sm text-gray-300">YouTube Channels</span>
            </div>
            <div className="text-2xl font-bold text-red-400">{usageData.channelsUsed}</div>
            <div className="text-xs text-gray-400">of {usageData.channelsLimit} limit</div>
          </div>
        </div>

        {/* Usage Information */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
            <span className="text-sm text-gray-300">
              {usageData.articlesUsed} articles generated this month
            </span>
          </div>
          <div className="text-xs text-gray-400 mb-2">
            Usage resets on {new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <div className="flex items-center gap-1">
              <Zap className="w-3 h-3" />
              <span>Automatic tracking</span>
            </div>
            <div className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              <span>View details below</span>
            </div>
          </div>
        </div>
      </div>

      {/* Plan Overview */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                {getPlanIcon(usageData.plan)}
                Usage Dashboard
              </CardTitle>
              <CardDescription>
                Track your monthly usage and remaining limits
              </CardDescription>
            </div>
            <Badge variant={getPlanBadgeColor(usageData.plan)}>
              {usageData.plan.charAt(0).toUpperCase() + usageData.plan.slice(1)} Plan
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Usage Alerts */}
      {articlesPercentage >= 90 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Warning:</strong> You've used {articlesPercentage.toFixed(1)}% of your monthly article limit. Consider upgrading your plan to avoid service interruption.
          </AlertDescription>
        </Alert>
      )}
      {!usageData.onTrackForLimit && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Usage Projection:</strong> Based on current usage, you're projected to use {usageData.estimatedMonthlyUsage} articles this month, which exceeds your limit of {usageData.articlesLimit}.
          </AlertDescription>
        </Alert>
      )}

      {/* Compact Usage Bars */}
      <Card>
        <CardContent className="p-4">
          <div className="space-y-4">
            {/* Articles Usage Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="font-medium">Articles This Month</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {usageData.articlesUsed} of {usageData.articlesLimit}
                  </span>
                  <span className={`text-sm font-medium ${getUsageColor(articlesPercentage)}`}>
                    {articlesPercentage.toFixed(1)}%
                  </span>
                </div>
              </div>
              <Progress value={articlesPercentage} className="w-full h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{usageData.articlesLimit - usageData.articlesUsed} remaining</span>
                <span>{usageData.daysRemaining} days left</span>
              </div>
            </div>

            {/* YouTube Channels Usage Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Youtube className="h-4 w-4" />
                  <span className="font-medium">YouTube Channels</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {usageData.channelsUsed} of {usageData.channelsLimit}
                  </span>
                  <span className={`text-sm font-medium ${getUsageColor(channelsPercentage)}`}>
                    {channelsPercentage.toFixed(1)}%
                  </span>
                </div>
              </div>
              <Progress value={channelsPercentage} className="w-full h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{usageData.channelsLimit - usageData.channelsUsed} available</span>
                <span>
                  {channelsPercentage >= 100 ? (
                    <Badge variant="destructive" className="text-xs">Limit Reached</Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs">Within Limit</Badge>
                  )}
                </span>
              </div>
            </div>

            {/* Current Billing Period - Compact */}
            <div className="pt-2 border-t border-gray-200/20">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Current Billing Period:</span>
                <span>
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Upgrade Suggestion */}
      {(articlesPercentage >= 75 || channelsPercentage >= 90) && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-orange-800 text-sm">
              <Crown className="h-4 w-4" />
              Consider Upgrading
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              <p className="text-orange-700 text-sm">
                You're approaching your plan limits. Upgrade to get:
              </p>
              <ul className="text-xs text-orange-600 space-y-1">
                <li>• More articles per month</li>
                <li>• Additional YouTube channel connections</li>
                <li>• Priority processing</li>
                <li>• Advanced features</li>
              </ul>
              <Button size="sm" className="mt-2">
                View Upgrade Options
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default UsageProgressBar; 