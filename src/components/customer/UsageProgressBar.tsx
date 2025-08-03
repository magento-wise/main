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
  Clock
} from 'lucide-react';

interface CustomerPlan {
  plan_type: string;
  articles_per_month: number;
  youtube_channels_limit: number;
  current_period_start: string;
  current_period_end: string;
}

interface UsageStats {
  articles_used_this_month: number;
  youtube_channels_used: number;
  articles_remaining: number;
  channels_remaining: number;
  usage_percentage_articles: number;
  usage_percentage_channels: number;
  days_remaining_in_period: number;
  estimated_monthly_usage: number;
  on_track_for_limit: boolean;
}

interface DailyUsage {
  date: string;
  articles_generated: number;
  cumulative_articles: number;
}

// Helper function for default limits
const getDefaultLimits = (plan: string) => {
  const planLimits = {
    free: {
      max_articles_per_month: 10,
      max_channels: 2,
      scan_frequency_minutes: 720,
      plan_name: 'free'
    },
    professional: {
      max_articles_per_month: 50,
      max_channels: 10,
      scan_frequency_minutes: 360,
      plan_name: 'professional'
    },
    premium: {
      max_articles_per_month: 50,  // Same as professional for compatibility
      max_channels: 10,
      scan_frequency_minutes: 360,
      plan_name: 'premium'
    },
    agency: {
      max_articles_per_month: 200,
      max_channels: 50,
      scan_frequency_minutes: 180,
      plan_name: 'agency'
    },
    enterprise: {
      max_articles_per_month: 500,
      max_channels: 200,
      scan_frequency_minutes: 60,
      plan_name: 'enterprise'
    }
  };

  return planLimits[plan as keyof typeof planLimits] || planLimits.free;
};

const UsageProgressBar = () => {
  const [plan, setPlan] = useState<CustomerPlan | null>(null);
  const [usage, setUsage] = useState<UsageStats | null>(null);
  const [dailyUsage, setDailyUsage] = useState<DailyUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUserAndUsageData();
  }, []);

  const loadUserAndUsageData = async () => {
    try {
      setLoading(true);
      console.log('🔍 UsageProgressBar: Starting to load user and usage data...');

      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error('❌ UsageProgressBar: User error:', userError);
        throw userError;
      }
      console.log('✅ UsageProgressBar: User loaded:', userData.user?.email);
      setUser(userData.user);

      // Get customer data
      let { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select(`
          id,
          plan,
          plan_id
        `)
        .eq('user_id', userData.user.id)
        .single();

      if (customerError) {
        console.error('❌ UsageProgressBar: Customer error:', customerError);
        // Use fallback data instead of trying to ensure billing data
        console.log('🔄 UsageProgressBar: Using fallback customer data...');
        customerData = {
          id: userData.user.id,
          plan: 'free',
          plan_id: null
        };
      }
      console.log('✅ UsageProgressBar: Customer data loaded:', customerData);

      // Get user effective limits with fallback
      let limits;
      console.log('🔍 UsageProgressBar: Calling get_user_effective_limits...');
      
      try {
        const { data: limitsData, error: limitsError } = await supabase
          .rpc('get_user_effective_limits', {
            p_user_id: userData.user.id
          });

        if (limitsError) {
          console.error('❌ UsageProgressBar: Limits RPC error:', limitsError);
          throw limitsError;
        }

        console.log('✅ UsageProgressBar: Limits data received:', limitsData);
        
        if (limitsData && limitsData.length > 0 && limitsData[0]) {
          limits = limitsData[0];
          console.log('✅ UsageProgressBar: Using RPC limits:', limits);
        } else {
          throw new Error('No limits data returned from RPC');
        }
        
      } catch (rpcError) {
        console.error('❌ UsageProgressBar: RPC failed, using fallback limits:', rpcError);
        
        // Fallback to default limits based on plan
        const plan = customerData.plan || 'free';
        limits = getDefaultLimits(plan);
        console.log('🔄 UsageProgressBar: Using fallback limits:', limits);
      }

      // Ensure we have valid limits
      if (!limits || !limits.max_articles_per_month || !limits.max_channels) {
        console.error('❌ UsageProgressBar: Invalid limits data, applying emergency fallback');
        const plan = customerData.plan || 'free';
        limits = getDefaultLimits(plan);
      }

      // Get current usage
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
      console.log('🔍 UsageProgressBar: Counting articles for month:', currentMonth);
      
      // Count articles created this month
      let { count: articlesCount, error: articlesError } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('customer_id', customerData.id)
        .gte('created_at', `${currentMonth}-01`)
        .lt('created_at', `${currentMonth}-32`);

      if (articlesError) {
        console.error('❌ UsageProgressBar: Articles count error:', articlesError);
        // Don't throw, just use 0
        articlesCount = 0;
      }

      // Count YouTube channels
      console.log('🔍 UsageProgressBar: Counting YouTube channels...');
      let channelsCount = 0;
      const { count: channelsCountResult, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*', { count: 'exact', head: true })
        .eq('customer_id', customerData.id)
        .eq('active_status', true);

      if (channelsError) {
        console.error('❌ UsageProgressBar: Channels count error:', channelsError);
        // Don't throw, just use 0
        channelsCount = 0;
      } else {
        channelsCount = channelsCountResult || 0;
      }

      // Calculate usage statistics
      const articlesUsed = articlesCount || 0;
      const channelsUsed = channelsCount || 0;
      const articlesLimit = limits.max_articles_per_month;
      const channelsLimit = limits.max_channels;

      console.log('📊 UsageProgressBar: Usage stats:', {
        articlesUsed,
        channelsUsed,
        articlesLimit,
        channelsLimit
      });

      // Calculate billing period
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const daysRemaining = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      // Estimate monthly usage projection
      const daysInMonth = periodEnd.getDate();
      const daysElapsed = now.getDate();
      const estimatedMonthlyUsage = daysElapsed > 0 ? Math.round((articlesUsed / daysElapsed) * daysInMonth) : 0;
      const onTrackForLimit = estimatedMonthlyUsage <= articlesLimit;

      setPlan({
        plan_type: customerData.plan || 'free',
        articles_per_month: articlesLimit,
        youtube_channels_limit: channelsLimit,
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString()
      });

      setUsage({
        articles_used_this_month: articlesUsed,
        youtube_channels_used: channelsUsed,
        articles_remaining: Math.max(0, articlesLimit - articlesUsed),
        channels_remaining: Math.max(0, channelsLimit - channelsUsed),
        usage_percentage_articles: articlesLimit > 0 ? Math.min(100, (articlesUsed / articlesLimit) * 100) : 0,
        usage_percentage_channels: channelsLimit > 0 ? Math.min(100, (channelsUsed / channelsLimit) * 100) : 0,
        days_remaining_in_period: daysRemaining,
        estimated_monthly_usage: estimatedMonthlyUsage,
        on_track_for_limit: onTrackForLimit
      });

      console.log('✅ UsageProgressBar: Data loaded successfully');

      // Get daily usage for chart
      await loadDailyUsageData(customerData.id, periodStart);

    } catch (error) {
      console.error('❌ UsageProgressBar: Error loading usage data:', error);
      toast.error('Failed to load usage information');
      
      // Set minimal fallback state to prevent UI crashes
      setPlan({
        plan_type: 'free',
        articles_per_month: 10,
        youtube_channels_limit: 2,
        current_period_start: new Date().toISOString(),
        current_period_end: new Date().toISOString()
      });
      
      setUsage({
        articles_used_this_month: 0,
        youtube_channels_used: 0,
        articles_remaining: 10,
        channels_remaining: 2,
        usage_percentage_articles: 0,
        usage_percentage_channels: 0,
        days_remaining_in_period: 30,
        estimated_monthly_usage: 0,
        on_track_for_limit: true
      });
    } finally {
      setLoading(false);
    }
  };

  const loadDailyUsageData = async (customerId: string, periodStart: Date) => {
    try {
      // For now, create a simple daily usage array
      // In the future, we can implement the get_daily_article_usage function
      const days = [];
      const now = new Date();
      const startDate = new Date(periodStart);
      
      for (let d = new Date(startDate); d <= now; d.setDate(d.getDate() + 1)) {
        days.push({
          date: d.toISOString().split('T')[0],
          articles_generated: Math.floor(Math.random() * 3), // Placeholder
          cumulative_articles: Math.floor(Math.random() * 10) // Placeholder
        });
      }
      
      setDailyUsage(days);
    } catch (error) {
      console.error('Error loading daily usage:', error);
    }
  };

  const getPlanBadgeColor = (plan: string) => {
    switch (plan) {
      case 'free': return 'secondary';
      case 'premium': return 'default';
      case 'pro': return 'destructive';
      case 'agency': return 'outline';
      default: return 'secondary';
    }
  };

  const getPlanIcon = (plan: string) => {
    switch (plan) {
      case 'agency': return <Crown className="h-4 w-4" />;
      case 'pro': return <Zap className="h-4 w-4" />;
      case 'premium': return <TrendingUp className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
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

  if (!plan || !usage) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Usage Information
            </CardTitle>
            <CardDescription>
              Unable to load detailed usage information. Showing basic stats.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-medium">Articles This Month</span>
                  <Badge variant="outline">Loading...</Badge>
                </div>
                <Progress value={0} className="w-full" />
                <div className="text-sm text-muted-foreground">
                  Checking usage data...
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-medium">YouTube Channels</span>
                  <Badge variant="outline">Loading...</Badge>
                </div>
                <Progress value={0} className="w-full" />
                <div className="text-sm text-muted-foreground">
                  Checking channel data...
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Plan Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {getPlanIcon(plan.plan_type)}
                Usage Dashboard
              </CardTitle>
              <CardDescription>
                Track your monthly usage and remaining limits
              </CardDescription>
            </div>
            <Badge variant={getPlanBadgeColor(plan.plan_type)}>
              {plan.plan_type.charAt(0).toUpperCase() + plan.plan_type.slice(1)} Plan
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Main Usage Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Articles Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Articles This Month
            </CardTitle>
                          <CardDescription>
                {usage.articles_used_this_month} of {plan.articles_per_month} articles used
              </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {usage.articles_used_this_month}
                </span>
                <span className={`text-lg font-medium ${getUsageColor(usage.usage_percentage_articles)}`}>
                  {usage.usage_percentage_articles.toFixed(1)}%
                </span>
              </div>
              
              <Progress 
                value={usage.usage_percentage_articles} 
                className="w-full"
              />
              
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{usage.articles_remaining} remaining</span>
                <span>{usage.days_remaining_in_period} days left</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* YouTube Channels Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Youtube className="h-5 w-5" />
              YouTube Channels
            </CardTitle>
                          <CardDescription>
                {usage.youtube_channels_used} of {plan.youtube_channels_limit} channels connected
              </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {usage.youtube_channels_used}
                </span>
                <span className={`text-lg font-medium ${getUsageColor(usage.usage_percentage_channels)}`}>
                  {usage.usage_percentage_channels.toFixed(1)}%
                </span>
              </div>
              
              <Progress 
                value={usage.usage_percentage_channels} 
                className="w-full"
              />
              
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{usage.channels_remaining} available</span>
                <span>
                  {usage.usage_percentage_channels >= 100 ? (
                    <Badge variant="destructive">Limit Reached</Badge>
                  ) : (
                    <Badge variant="outline">Within Limit</Badge>
                  )}
                </span>
              </div>

              {/* Add Channel Button */}
              <div className="pt-2 border-t">
                <Button 
                  size="sm" 
                  className="w-full"
                  disabled={usage.channels_remaining <= 0}
                >
                  {usage.channels_remaining > 0 ? 'Add YouTube Channel' : 'Upgrade to Add More'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Usage Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Usage Timeline
          </CardTitle>
          <CardDescription>
            Daily article generation in your current billing period
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Simple Usage Chart */}
            <div className="grid grid-cols-7 gap-2 text-center">
              {dailyUsage.slice(-7).map((day, index) => (
                <div key={day.date} className="space-y-2">
                  <div className="text-xs text-muted-foreground">
                    {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div 
                    className="bg-primary/20 rounded-sm mx-auto"
                    style={{
                      height: `${Math.max(20, (day.articles_generated / Math.max(...dailyUsage.map(d => d.articles_generated), 1)) * 60)}px`,
                      width: '24px'
                    }}
                  />
                  <div className="text-xs font-medium">
                    {day.articles_generated}
                  </div>
                </div>
              ))}
            </div>

            {/* Usage Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {Math.round((usage.articles_used_this_month / Math.max(1, 30 - usage.days_remaining_in_period)) * 10) / 10}
                </div>
                <div className="text-sm text-muted-foreground">Daily Average</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {Math.max(...dailyUsage.map(d => d.articles_generated), 0)}
                </div>
                <div className="text-sm text-muted-foreground">Peak Day</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {dailyUsage.length > 0 ? dailyUsage[dailyUsage.length - 1].cumulative_articles : 0}
                </div>
                <div className="text-sm text-muted-foreground">Total This Period</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Billing Period Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Current Billing Period
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">Period Start</div>
              <div className="font-medium">
                {new Date(plan.current_period_start).toLocaleDateString()}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Period End</div>
              <div className="font-medium">
                {new Date(plan.current_period_end).toLocaleDateString()}
              </div>
            </div>
          </div>
          
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <div className="text-sm">
              <strong>Next Reset:</strong> Your usage limits will reset on{' '}
              {new Date(plan.current_period_end).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Upgrade Suggestion */}
      {(usage.usage_percentage_articles >= 75 || usage.usage_percentage_channels >= 90) && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <Crown className="h-5 w-5" />
              Consider Upgrading
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="text-orange-700">
                You're approaching your plan limits. Upgrade to get:
              </p>
              <ul className="text-sm text-orange-600 space-y-1">
                <li>• More articles per month</li>
                <li>• Additional YouTube channel connections</li>
                <li>• Priority processing</li>
                <li>• Advanced features</li>
              </ul>
              <Button className="mt-3">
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