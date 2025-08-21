import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Play, 
  Pause, 
  Settings, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  RefreshCw,
  Bot,
  Calendar,
  Activity,
  Zap
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import AgentHooksPanel from './AgentHooksPanel';
import JobScheduler from './JobScheduler';
import JobHistory from './JobHistory';
import AutomationSettings from './AutomationSettings';

const AutomationDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState({
    activeJobs: 0,
    completedToday: 0,
    failedJobs: 0,
    scheduledJobs: 0,
    recurringJobs: 0,
    lastActivity: null as string | null
  });

  useEffect(() => {
    if (user) {
      loadDashboardStats();
      setupDefaultHooks();
    }
  }, [user]);

  const loadDashboardStats = async () => {
    try {
      setLoading(true);

      const today = new Date().toISOString().split('T')[0];
      
      // Get various job statistics
      const [
        scheduledJobsRes,
        recurringJobsRes,
        jobHistoryRes
      ] = await Promise.all([
        supabase
          .from('scheduled_jobs')
          .select('status')
          .eq('user_id', user?.id),
        supabase
          .from('recurring_jobs')
          .select('is_active')
          .eq('user_id', user?.id),
        supabase
          .from('job_history')
          .select('status, created_at')
          .eq('user_id', user?.id)
          .gte('created_at', today)
          .order('created_at', { ascending: false })
      ]);

      const scheduledJobs = scheduledJobsRes.data || [];
      const recurringJobs = recurringJobsRes.data || [];
      const todayHistory = jobHistoryRes.data || [];

      setDashboardStats({
        activeJobs: scheduledJobs.filter(j => ['pending', 'running'].includes(j.status)).length,
        completedToday: todayHistory.filter(j => j.status === 'completed').length,
        failedJobs: scheduledJobs.filter(j => j.status === 'failed').length,
        scheduledJobs: scheduledJobs.filter(j => j.status === 'scheduled').length,
        recurringJobs: recurringJobs.filter(j => j.is_active).length,
        lastActivity: todayHistory[0]?.created_at || null
      });

    } catch (error) {
      console.error('Error loading dashboard stats:', error);
      toast({
        title: "Error",
        description: "Failed to load automation statistics",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const setupDefaultHooks = async () => {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customer) {
        await supabase.functions.invoke('agent-hooks', {
          body: {
            userId: user?.id,
            customerId: customer.id
          }
        });
      }
    } catch (error) {
      console.error('Error setting up default hooks:', error);
    }
  };

  const triggerManualSync = async () => {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (!customer) {
        toast({
          title: "Error",
          description: "Customer profile not found",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Sync Started",
        description: "Manual sync has been triggered. This may take a few minutes.",
      });

      await supabase.functions.invoke('agent-hooks', {
        body: {
          hookName: 'sync_channels',
          userId: user?.id,
          customerId: customer.id
        }
      });

      await loadDashboardStats();
    } catch (error) {
      console.error('Error triggering sync:', error);
      toast({
        title: "Sync Failed",
        description: "Failed to trigger manual sync",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="w-6 h-6 animate-spin mr-2" />
        <span>Loading automation dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Automation Dashboard</h1>
          <p className="text-gray-300">Manage your content automation and monitoring</p>
        </div>
        <Button onClick={triggerManualSync} className="bg-blue-600 hover:bg-blue-700">
          <RefreshCw className="w-4 h-4 mr-2" />
          Manual Sync
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Active Jobs</p>
                <p className="text-2xl font-bold text-white">{dashboardStats.activeJobs}</p>
              </div>
              <Activity className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Completed Today</p>
                <p className="text-2xl font-bold text-green-400">{dashboardStats.completedToday}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Failed Jobs</p>
                <p className="text-2xl font-bold text-red-400">{dashboardStats.failedJobs}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Scheduled</p>
                <p className="text-2xl font-bold text-yellow-400">{dashboardStats.scheduledJobs}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Recurring</p>
                <p className="text-2xl font-bold text-purple-400">{dashboardStats.recurringJobs}</p>
              </div>
              <RefreshCw className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-400 text-sm">Last Activity</p>
                <p className="text-sm text-gray-300">
                  {dashboardStats.lastActivity 
                    ? new Date(dashboardStats.lastActivity).toLocaleTimeString()
                    : 'No activity'
                  }
                </p>
              </div>
              <Calendar className="w-8 h-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Automation Tabs */}
      <Tabs defaultValue="hooks" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 bg-gray-800/50">
          <TabsTrigger value="hooks" className="flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Agent Hooks
          </TabsTrigger>
          <TabsTrigger value="scheduler" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Scheduler
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Job History
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hooks">
          <AgentHooksPanel onStatsUpdate={loadDashboardStats} />
        </TabsContent>

        <TabsContent value="scheduler">
          <JobScheduler onStatsUpdate={loadDashboardStats} />
        </TabsContent>

        <TabsContent value="history">
          <JobHistory />
        </TabsContent>

        <TabsContent value="settings">
          <AutomationSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AutomationDashboard;