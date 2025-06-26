
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useDashboardData = () => {
  return useQuery({
    queryKey: ['dashboardOverview'],
    queryFn: async () => {
      // Fetch customers data
      const { data: customers } = await supabase
        .from('customers')
        .select('*');

      // Fetch articles data for current month
      const currentMonth = new Date();
      currentMonth.setDate(1);
      const { data: articles } = await supabase
        .from('articles')
        .select('*')
        .gte('created_at', currentMonth.toISOString());

      // Fetch usage data
      const { data: usage } = await supabase
        .from('client_monthly_usage')
        .select('*')
        .eq('month', new Date().toISOString().slice(0, 7) + '-01');

      // Fetch support tickets
      const { data: supportTickets } = await supabase
        .from('support_tickets')
        .select('*')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Fetch content queue
      const { data: contentQueue } = await supabase
        .from('content_queue')
        .select('*');

      // Calculate metrics
      const planPricing: Record<string, number> = { 'starter': 49, 'basic': 59, 'pro': 69, 'scale': 99, 'enterprise': 149 };
      const activeCustomers = customers?.filter(c => c.automation_status === 'active') || [];
      
      const mrr = activeCustomers.reduce((sum, customer) => {
        const strategySettings = customer.strategy_settings as any || {};
        const planTier = strategySettings.plan_tier || customer.plan || 'starter';
        return sum + (planPricing[planTier] || planPricing.starter);
      }, 0);
      
      const articlesThisMonth = articles?.length || 0;
      const totalCapacity = activeCustomers.reduce((sum, customer) => {
        const strategySettings = customer.strategy_settings as any || {};
        return sum + (strategySettings.monthly_article_limit || 10);
      }, 0) || 1;
      const capacityUsed = Math.round((articlesThisMonth / totalCapacity) * 100);

      // Calculate pending vs processed queue items
      const pendingItems = contentQueue?.filter(item => item.status === 'pending')?.length || 0;
      const processedItems = contentQueue?.filter(item => item.status === 'completed')?.length || 0;

      return {
        mrr,
        activeClients: activeCustomers.length,
        articlesGenerated: articlesThisMonth,
        capacityUsed,
        customers: customers || [],
        articles: articles || [],
        supportTickets: supportTickets || [],
        contentQueue: contentQueue || [],
        pendingItems,
        processedItems
      };
    }
  });
};
