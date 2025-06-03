
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import DashboardHeader from '@/components/admin/DashboardHeader';
import DashboardTabs from '@/components/admin/DashboardTabs';

const OwnerDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  // Check if user is owner
  const { data: ownerConfig, isLoading: ownerLoading } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      console.log('Checking owner status for user:', user.id);
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error checking owner config:', error);
        throw error;
      }
      console.log('Owner config result:', data);
      return data;
    },
    enabled: !!user
  });

  // Get dashboard metrics
  const { data: metrics } = useQuery({
    queryKey: ['dashboardMetrics'],
    queryFn: async () => {
      const [clientsRes, contentRes, postsRes, usageRes] = await Promise.all([
        supabase.from('clients').select('id, plan_tier, status').eq('status', 'active'),
        supabase.from('content_queue').select('id, status'),
        supabase.from('published_posts').select('id, published_at'),
        supabase.from('client_monthly_usage').select('articles_generated, articles_published')
      ]);

      const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
      const thisMonthPosts = postsRes.data?.filter(post => 
        post.published_at?.startsWith(new Date().toISOString().slice(0, 7))
      ).length || 0;

      return {
        totalClients: clientsRes.data?.length || 0,
        clientsByPlan: clientsRes.data?.reduce((acc, client) => {
          acc[client.plan_tier] = (acc[client.plan_tier] || 0) + 1;
          return acc;
        }, {} as Record<string, number>) || {},
        pendingContent: contentRes.data?.filter(c => c.status === 'pending').length || 0,
        processingContent: contentRes.data?.filter(c => c.status === 'processing').length || 0,
        thisMonthPosts,
        totalPosts: postsRes.data?.length || 0
      };
    },
    enabled: !!ownerConfig
  });

  if (loading || ownerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    console.log('No user, redirecting to auth');
    navigate('/auth');
    return null;
  }

  if (!ownerConfig) {
    console.log('User is not an owner, redirecting to home');
    navigate('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader />
        <DashboardTabs 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          metrics={metrics} 
        />
      </div>
    </div>
  );
};

export default OwnerDashboard;
