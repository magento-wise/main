import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useUserWorkflowData } from '@/hooks/useUserWorkflowData';
import { ArrowLeft, RefreshCw, Clock, User, Mail, Calendar, Activity } from 'lucide-react';
import { format } from 'date-fns';

// Stage components
import AccountSetupStage from '@/components/admin/workflow/AccountSetupStage';
import ChannelDiscoveryStage from '@/components/admin/workflow/ChannelDiscoveryStage';
import ContentMonitoringStage from '@/components/admin/workflow/ContentMonitoringStage';
import ContentGenerationStage from '@/components/admin/workflow/ContentGenerationStage';
import UserReviewStage from '@/components/admin/workflow/UserReviewStage';
import PublishingStage from '@/components/admin/workflow/PublishingStage';
import PerformanceMetricsStage from '@/components/admin/workflow/PerformanceMetricsStage';

const UserWorkflowMonitor = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  
  const { data: workflowData, isLoading, error, refetch } = useUserWorkflowData(userId!);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      refetch();
      setLastUpdated(new Date());
    }, 30000);
    
    return () => clearInterval(interval);
  }, [autoRefresh, refetch]);

  const handleManualRefresh = () => {
    refetch();
    setLastUpdated(new Date());
  };

  const getSystemStatus = () => {
    if (!workflowData) return { status: 'unknown', color: 'bg-gray-500' };
    
    const { stages } = workflowData;
    const hasErrors = stages.some(stage => stage.status === 'error');
    const hasWarnings = stages.some(stage => stage.status === 'warning');
    
    if (hasErrors) return { status: 'Critical', color: 'bg-red-500' };
    if (hasWarnings) return { status: 'Warning', color: 'bg-yellow-500' };
    return { status: 'Healthy', color: 'bg-green-500' };
  };

  if (isLoading) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          <main className="flex-1">
            <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
              <SidebarTrigger />
              <div className="text-white ml-4">Loading workflow monitor...</div>
            </header>
            <div className="p-6 flex items-center justify-center">
              <div className="text-white">Loading user workflow data...</div>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  if (error || !workflowData) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          <main className="flex-1">
            <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
              <SidebarTrigger />
              <div className="text-white ml-4">Error loading workflow monitor</div>
            </header>
            <div className="p-6">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-6">
                  <div className="text-red-400">Error loading workflow data: {error?.message}</div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  const systemStatus = getSystemStatus();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        <main className="flex-1">
          <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
            <SidebarTrigger />
            <div className="flex items-center space-x-4 ml-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/admin/users')}
                className="text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Users
              </Button>
              <Separator orientation="vertical" className="h-8 bg-white/20" />
              <div className="text-white">
                <span className="text-sm text-gray-300">Admin → Users → </span>
                <span className="font-semibold">{workflowData.user.full_name}</span>
                <span className="text-sm text-gray-300"> → Workflow Monitor</span>
              </div>
            </div>
          </header>
          
          <div className="p-6 space-y-6">
            {/* Page Header */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-white">
                    User Workflow Monitor - {workflowData.user.full_name}
                  </h1>
                  <p className="text-gray-300">
                    Real-time processing status and system health for this user
                  </p>
                </div>
                <div className="flex items-center space-x-4">
                  <Badge variant="outline" className={`${systemStatus.color} text-white border-white/20`}>
                    {systemStatus.status}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleManualRefresh}
                    className="text-white border-white/20 hover:bg-white/10"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>
              
              {/* User Info Card */}
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-blue-400" />
                      <div>
                        <p className="text-xs text-gray-400">User ID</p>
                        <p className="text-sm text-white font-mono">{workflowData.user.id}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-green-400" />
                      <div>
                        <p className="text-xs text-gray-400">Email</p>
                        <p className="text-sm text-white">{workflowData.user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-purple-400" />
                      <div>
                        <p className="text-xs text-gray-400">Registered</p>
                        <p className="text-sm text-white">
                          {format(new Date(workflowData.user.created_at), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Activity className="w-4 h-4 text-orange-400" />
                      <div>
                        <p className="text-xs text-gray-400">Last Updated</p>
                        <p className="text-sm text-white">
                          {format(lastUpdated, 'HH:mm:ss')}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Pipeline Stages */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-white">Pipeline Overview</h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                <AccountSetupStage data={workflowData.stages[0]} />
                <ChannelDiscoveryStage data={workflowData.stages[1]} />
                <ContentMonitoringStage data={workflowData.stages[2]} />
                <ContentGenerationStage data={workflowData.stages[3]} />
                <UserReviewStage data={workflowData.stages[4]} />
                <PublishingStage data={workflowData.stages[5]} />
                <PerformanceMetricsStage data={workflowData.stages[6]} />
              </div>
            </div>

            {/* Auto-refresh Toggle */}
            <div className="flex items-center justify-between text-sm text-gray-400">
              <p>Last updated: {format(lastUpdated, 'HH:mm:ss')}</p>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`px-3 py-1 rounded text-xs ${
                    autoRefresh ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                  }`}
                >
                  Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default UserWorkflowMonitor;