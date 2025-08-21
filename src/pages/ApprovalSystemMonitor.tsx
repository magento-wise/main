import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';
import { 
  Activity, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Users, 
  FileText, 
  TrendingUp,
  Loader2,
  RefreshCw
} from 'lucide-react';

interface ApprovalStats {
  total_pending: number;
  total_approved: number;
  total_rejected: number;
  avg_approval_time: number;
  active_reviewers: number;
}

interface PendingApproval {
  id: string;
  title: string;
  workflow_stage: string;
  created_at: string;
  user_name: string;
  priority: string;
}

const ApprovalSystemMonitor = () => {
  const { user } = useAuth();
  const { isOwner } = useOwnerAccess();
  const [refreshing, setRefreshing] = useState(false);

  // Fetch approval statistics
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ['approvalStats'],
    queryFn: async () => {
      // Get pending approvals count
      const { data: pending } = await supabase
        .from('articles')
        .select('id')
        .in('workflow_stage', ['awaiting_final_approval', 'awaiting_banner_approval']);

      // Get approved count (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: approved } = await supabase
        .from('articles')
        .select('id')
        .eq('workflow_stage', 'approved')
        .gte('updated_at', thirtyDaysAgo.toISOString());

      // Get rejected count (last 30 days)
      const { data: rejected } = await supabase
        .from('articles')
        .select('id')
        .eq('workflow_stage', 'rejected')
        .gte('updated_at', thirtyDaysAgo.toISOString());

      // Get active users count
      const { data: activeUsers } = await supabase
        .from('customers')
        .select('id')
        .eq('automation_status', 'active');

      return {
        total_pending: pending?.length || 0,
        total_approved: approved?.length || 0,
        total_rejected: rejected?.length || 0,
        avg_approval_time: 2.5, // Mock data - would calculate from actual approval times
        active_reviewers: activeUsers?.length || 0,
      } as ApprovalStats;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch pending approvals
  const { data: pendingApprovals, isLoading: pendingLoading, refetch: refetchPending } = useQuery({
    queryKey: ['pendingApprovals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select(`
          id,
          title,
          workflow_stage,
          created_at,
          user_id,
          customers!inner(full_name)
        `)
        .in('workflow_stage', ['awaiting_final_approval', 'awaiting_banner_approval'])
        .order('created_at', { ascending: true })
        .limit(20);

      if (error) throw error;

      return (data || []).map(article => ({
        id: article.id,
        title: article.title || 'Untitled Article',
        workflow_stage: article.workflow_stage,
        created_at: article.created_at,
        user_name: (article.customers as any)?.full_name || 'Unknown User',
        priority: 'normal' // Mock priority - would come from actual data
      })) as PendingApproval[];
    },
    refetchInterval: 15000, // Refresh every 15 seconds
  });

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchStats(), refetchPending()]);
    } finally {
      setRefreshing(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'awaiting_final_approval':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'awaiting_banner_approval':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'approved':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'rejected':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStageName = (stage: string) => {
    switch (stage) {
      case 'awaiting_final_approval':
        return 'Final Approval';
      case 'awaiting_banner_approval':
        return 'Banner Approval';
      default:
        return stage.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
            <p className="text-gray-300">Admin access required to view the approval system monitor.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="bg-white/5 backdrop-blur-md border-b border-white/10 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center">
              <Activity className="w-6 h-6 mr-3 text-purple-400" />
              Approval System Monitor
            </h1>
            <p className="text-gray-300 mt-1">Real-time monitoring of the unified approval system</p>
          </div>
          <Button
            onClick={handleRefreshAll}
            disabled={refreshing}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh
          </Button>
        </div>
      </div>

      <main className="p-6">
        <div className="space-y-6">
          {/* Statistics Overview */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-4 text-center">
                <Clock className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">
                  {statsLoading ? '...' : stats?.total_pending || 0}
                </div>
                <div className="text-sm text-gray-400">Pending Approval</div>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-4 text-center">
                <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">
                  {statsLoading ? '...' : stats?.total_approved || 0}
                </div>
                <div className="text-sm text-gray-400">Approved (30d)</div>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-4 text-center">
                <XCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">
                  {statsLoading ? '...' : stats?.total_rejected || 0}
                </div>
                <div className="text-sm text-gray-400">Rejected (30d)</div>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-4 text-center">
                <TrendingUp className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">
                  {statsLoading ? '...' : stats?.avg_approval_time || 0}h
                </div>
                <div className="text-sm text-gray-400">Avg. Approval Time</div>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-4 text-center">
                <Users className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">
                  {statsLoading ? '...' : stats?.active_reviewers || 0}
                </div>
                <div className="text-sm text-gray-400">Active Users</div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <Tabs defaultValue="pending" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-white/10">
              <TabsTrigger value="pending" className="text-white data-[state=active]:bg-purple-600">
                Pending Approvals ({pendingApprovals?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="analytics" className="text-white data-[state=active]:bg-purple-600">
                Analytics
              </TabsTrigger>
              <TabsTrigger value="settings" className="text-white data-[state=active]:bg-purple-600">
                Settings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Pending Approvals</CardTitle>
                </CardHeader>
                <CardContent>
                  {pendingLoading ? (
                    <div className="flex items-center justify-center p-8">
                      <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
                      <span className="ml-2 text-white">Loading pending approvals...</span>
                    </div>
                  ) : !pendingApprovals?.length ? (
                    <div className="text-center p-8 text-gray-400">
                      <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No pending approvals at this time</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingApprovals.map((approval) => (
                        <div
                          key={approval.id}
                          className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                        >
                          <div className="flex-1">
                            <h3 className="text-white font-medium truncate max-w-md">
                              {approval.title}
                            </h3>
                            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-400">
                              <span>By {approval.user_name}</span>
                              <span>•</span>
                              <span>{formatDate(approval.created_at)}</span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge className={getStageColor(approval.workflow_stage)}>
                              {getStageName(approval.workflow_stage)}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-white border-white/20 hover:bg-white/10"
                              onClick={() => window.open(`/dashboard?article=${approval.id}`, '_blank')}
                            >
                              Review
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="analytics">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Approval Analytics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center p-8 text-gray-400">
                    <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Analytics dashboard coming soon...</p>
                    <p className="text-sm mt-2">Will include approval trends, performance metrics, and insights</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="settings">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Approval System Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center p-8 text-gray-400">
                    <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Settings panel coming soon...</p>
                    <p className="text-sm mt-2">Configure approval workflows, notifications, and system behavior</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default ApprovalSystemMonitor;