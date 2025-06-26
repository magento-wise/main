
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const usePlanDistribution = (dashboardData: any) => {
  return useQuery({
    queryKey: ['planDistribution'],
    queryFn: async () => {
      const { data: customers } = await supabase
        .from('customers')
        .select('plan, strategy_settings')
        .eq('automation_status', 'active');

      if (!customers) return [];

      const planCounts: Record<string, { count: number; revenue: number }> = {};
      const planPricing: Record<string, number> = { 'starter': 49, 'basic': 59, 'pro': 69, 'scale': 99, 'enterprise': 149 };
      
      customers.forEach(customer => {
        const planTier = (customer.strategy_settings as any)?.plan_tier || customer.plan || 'starter';
        if (!planCounts[planTier]) {
          planCounts[planTier] = { count: 0, revenue: 0 };
        }
        planCounts[planTier].count += 1;
        planCounts[planTier].revenue += planPricing[planTier] || planPricing.starter;
      });

      const total = customers.length;
      const colors: Record<string, string> = { 'starter': '#8B5CF6', 'basic': '#3B82F6', 'pro': '#10B981', 'scale': '#F59E0B', 'enterprise': '#EF4444' };

      return Object.entries(planCounts).map(([plan, data]) => ({
        name: plan.charAt(0).toUpperCase() + plan.slice(1),
        value: Math.round((data.count / total) * 100),
        clients: data.count,
        revenue: data.revenue,
        color: colors[plan] || '#6B7280'
      }));
    },
    enabled: !!dashboardData
  });
};
