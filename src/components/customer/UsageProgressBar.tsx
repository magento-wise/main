import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { FileText, Youtube, AlertTriangle } from 'lucide-react';

interface UsageData {
  articlesUsed: number;
  articlesLimit: number;
  channelsUsed: number;
  channelsLimit: number;
  plan: string;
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
      
      // TEMPORARY: Show mock data first to test the UI
      console.log('🔄 UsageProgressBar: Using mock data for testing...');
      setUsageData({
        articlesUsed: 3,
        articlesLimit: 10,
        channelsUsed: 1,
        channelsLimit: 2,
        plan: 'free'
      });
      setLoading(false);
      return;
      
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

      console.log('📊 UsageProgressBar: Final usage stats:', {
        articlesUsed: articlesCount,
        articlesLimit: limits.max_articles_per_month,
        channelsUsed: channelsCount,
        channelsLimit: limits.max_channels,
        plan: customerData.plan
      });

      setUsageData({
        articlesUsed: articlesCount,
        articlesLimit: limits.max_articles_per_month,
        channelsUsed: channelsCount,
        channelsLimit: limits.max_channels,
        plan: customerData.plan || 'free'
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
        plan: 'free'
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

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return '#EB5757'; // Red
    if (percentage >= 75) return '#F5A623'; // Orange
    return '#3AC8D7'; // Blue/Cyan
  };

  const getProgressState = (percentage: number) => {
    if (percentage >= 90) return 'limit-reached';
    if (percentage >= 75) return 'warning';
    return 'normal';
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-2 bg-gray-200 rounded-full animate-pulse"></div>
        <div className="h-2 bg-gray-200 rounded-full animate-pulse w-3/4"></div>
      </div>
    );
  }

  if (!usageData) {
    return (
      <div className="text-sm text-gray-500 text-center py-2">
        Unable to load usage information
      </div>
    );
  }

  const articlesPercentage = Math.min(100, (usageData.articlesUsed / usageData.articlesLimit) * 100);
  const channelsPercentage = Math.min(100, (usageData.channelsUsed / usageData.channelsLimit) * 100);

  return (
    <div className="space-y-4">
      {/* Articles Progress Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Articles Used</span>
          </div>
          <span className="text-xs text-gray-500">
            {usageData.articlesUsed} of {usageData.articlesLimit} used ({articlesPercentage.toFixed(0)}%)
          </span>
        </div>
        
        <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-400 ease-in-out"
            style={{
              width: `${articlesPercentage}%`,
              backgroundColor: getProgressColor(articlesPercentage)
            }}
          />
        </div>
        
        {getProgressState(articlesPercentage) === 'limit-reached' && (
          <div className="flex items-center gap-1 text-xs text-red-600">
            <AlertTriangle className="w-3 h-3" />
            <span>Limit reached</span>
          </div>
        )}
      </div>

      {/* YouTube Channels Progress Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Youtube className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">YouTube Channels</span>
          </div>
          <span className="text-xs text-gray-500">
            {usageData.channelsUsed} of {usageData.channelsLimit} connected ({channelsPercentage.toFixed(0)}%)
          </span>
        </div>
        
        <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-400 ease-in-out"
            style={{
              width: `${channelsPercentage}%`,
              backgroundColor: getProgressColor(channelsPercentage)
            }}
          />
        </div>
        
        {getProgressState(channelsPercentage) === 'limit-reached' && (
          <div className="flex items-center gap-1 text-xs text-red-600">
            <AlertTriangle className="w-3 h-3" />
            <span>Limit reached</span>
          </div>
        )}
      </div>

      {/* Plan Badge */}
      <div className="flex justify-between items-center pt-2 border-t border-gray-100">
        <span className="text-xs text-gray-500">Current Plan</span>
        <span className="text-xs font-medium text-gray-700 capitalize">
          {usageData.plan} Plan
        </span>
      </div>
    </div>
  );
};

export default UsageProgressBar; 