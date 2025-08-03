
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useRevenueData = (dashboardData: any) => {
  return useQuery({
    queryKey: ['revenueData'],
    queryFn: async () => {
      const planPricing: Record<string, number> = { 'starter': 49, 'basic': 59, 'pro': 69, 'scale': 99, 'enterprise': 149 };
      
      // Get customers with their creation dates
      const { data: customers } = await supabase
        .from('customers')
        .select('created_at, plan, strategy_settings')
        .order('created_at', { ascending: true });

      if (!customers) return [];

      // Group customers by month and calculate cumulative revenue
      const monthlyData: Record<string, { revenue: number; clients: number }> = {};
      let cumulativeRevenue = 0;
      let cumulativeClients = 0;

      customers.forEach(customer => {
        const month = new Date(customer.created_at).toISOString().slice(0, 7);
        const planTier = (customer.strategy_settings as any)?.plan_tier || customer.plan || 'starter';
        const revenue = planPricing[planTier] || planPricing.starter;
        
        if (!monthlyData[month]) {
          monthlyData[month] = { revenue: 0, clients: 0 };
        }
        
        cumulativeRevenue += revenue;
        cumulativeClients += 1;
        
        monthlyData[month] = {
          revenue: cumulativeRevenue,
          clients: cumulativeClients
        };
      });

      // Get last 6 months of data
      const months = Object.keys(monthlyData).sort().slice(-6);
      return months.map(month => ({
        month: new Date(month).toLocaleDateString('en-US', { month: 'short' }),
        revenue: monthlyData[month].revenue,
        clients: monthlyData[month].clients
      }));
    },
    enabled: !!dashboardData
  });
};
