
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const getTimeAgo = (date: Date) => {
  const now = new Date();
  const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
  
  if (diffInHours < 1) return 'just now';
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

export const useRecentActivity = (dashboardData: any) => {
  return useQuery({
    queryKey: ['recentActivity'],
    queryFn: async () => {
      const activities: any[] = [];

      // Get recent customer signups
      const { data: newCustomers } = await supabase
        .from('customers')
        .select('full_name, created_at, plan')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(3);

      newCustomers?.forEach(customer => {
        activities.push({
          type: 'signup',
          client: customer.full_name || 'New Customer',
          action: `New client signup - ${customer.plan || 'starter'} plan`,
          time: new Date(customer.created_at),
          status: 'success',
          icon: '👤'
        });
      });

      // Get recent articles
      const { data: recentArticles } = await supabase
        .from('articles')
        .select('title, created_at, status')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(3);

      recentArticles?.forEach(article => {
        activities.push({
          type: 'article',
          client: article.title || 'Article',
          action: `Article ${article.status || 'generated'}`,
          time: new Date(article.created_at),
          status: article.status === 'published' ? 'success' : 'warning',
          icon: '📝'
        });
      });

      // Get recent support tickets
      const { data: recentTickets } = await supabase
        .from('support_tickets')
        .select('subject, created_at, priority, status')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(2);

      recentTickets?.forEach(ticket => {
        activities.push({
          type: 'support',
          client: ticket.subject || 'Support Ticket',
          action: `${ticket.priority} priority ticket ${ticket.status}`,
          time: new Date(ticket.created_at),
          status: ticket.status === 'resolved' ? 'success' : 'warning',
          icon: '🎫'
        });
      });

      // Sort by time and return latest 5
      return activities
        .sort((a, b) => b.time.getTime() - a.time.getTime())
        .slice(0, 5)
        .map(activity => ({
          ...activity,
          time: getTimeAgo(activity.time)
        }));
    },
    enabled: !!dashboardData
  });
};
