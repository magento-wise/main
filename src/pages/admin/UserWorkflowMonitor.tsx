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
        <div className="admin-dark-layout min-h-screen flex w-full">
          <AppSidebar />
          <main className="flex-1">
            <header className="h-16 border-b border-[hsl(var(--admin-border))] bg-[hsl(var(--admin-surface))] flex items-center px-6">
              <SidebarTrigger />
              <div className="text-[hsl(var(--admin-text-primary))] ml-4">Loading workflow monitor...</div>
            </header>
            <div className="p-6 flex items-center justify-center">
              <div className="text-[hsl(var(--admin-text-primary))]">Loading user workflow data...</div>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  if (error || !workflowData) {
    return (
      <SidebarProvider>
        <div className="admin-dark-layout min-h-screen flex w-full">
          <AppSidebar />
          <main className="flex-1">
            <header className="h-16 border-b border-[hsl(var(--admin-border))] bg-[hsl(var(--admin-surface))] flex items-center px-6">
              <SidebarTrigger />
              <div className="text-[hsl(var(--admin-text-primary))] ml-4">Error loading workflow monitor</div>
            </header>
            <div className="p-6">
              <div className="admin-card p-6">
                <div className="admin-status-error text-center px-4 py-2 rounded">
                  Error loading workflow data: {error?.message}
                </div>
              </div>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  const systemStatus = getSystemStatus();

  return (
    <SidebarProvider>
      <div className="admin-dark-layout min-h-screen flex w-full">
        <AppSidebar />
        <main className="flex-1">
          {/* Header */}
          <header className="h-16 border-b border-[hsl(var(--admin-border))] bg-[hsl(var(--admin-surface))] flex items-center px-6">
            <SidebarTrigger />
            <div className="flex items-center space-x-4 ml-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/admin/users')}
                className="admin-button-secondary text-sm px-3 py-1.5"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Users
              </Button>
              <div className="h-6 w-px bg-[hsl(var(--admin-border))]" />
              <div className="text-[hsl(var(--admin-text-primary))]">
                <span className="text-sm text-[hsl(var(--admin-text-muted))]">Admin → Users → </span>
                <span className="font-semibold">{workflowData.user.name}</span>
                <span className="text-sm text-[hsl(var(--admin-text-muted))]"> → Workflow Monitor</span>
              </div>
            </div>
          </header>
          
          <div className="p-6 space-y-6">
            {/* Page Header */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-[hsl(var(--admin-text-primary))]">
                    User Workflow Monitor
                  </h1>
                  <p className="text-sm text-[hsl(var(--admin-text-secondary))]">
                    Real-time processing status and system health for {workflowData.user.name}
                  </p>
                </div>
                <div className="flex items-center space-x-4">
                  <Badge 
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      systemStatus.status === 'Healthy' ? 'admin-status-healthy' :
                      systemStatus.status === 'Warning' ? 'admin-status-warning' :
                      systemStatus.status === 'Critical' ? 'admin-status-error' :
                      'admin-status-inactive'
                    }`}
                  >
                    {systemStatus.status}
                  </Badge>
                  <Button
                    size="sm"
                    onClick={handleManualRefresh}
                    className="admin-button-primary text-sm px-3 py-1.5"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>
              
              {/* User Info Card */}
              <div className="admin-card p-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="flex items-center space-x-3">
                    <User className="w-4 h-4 text-[hsl(var(--admin-accent))]" />
                    <div>
                      <p className="text-xs text-[hsl(var(--admin-text-muted))]">User ID</p>
                      <p className="text-sm text-[hsl(var(--admin-text-primary))] font-mono">{workflowData.user.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Mail className="w-4 h-4 text-[hsl(var(--admin-accent))]" />
                    <div>
                      <p className="text-xs text-[hsl(var(--admin-text-muted))]">Email</p>
                      <p className="text-sm text-[hsl(var(--admin-text-primary))]">{workflowData.user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-4 h-4 text-[hsl(var(--admin-accent))]" />
                    <div>
                      <p className="text-xs text-[hsl(var(--admin-text-muted))]">Registered</p>
                      <p className="text-sm text-[hsl(var(--admin-text-primary))]">
                        {format(new Date(workflowData.user.registrationDate), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Activity className="w-4 h-4 text-[hsl(var(--admin-accent))]" />
                    <div>
                      <p className="text-xs text-[hsl(var(--admin-text-muted))]">Last Updated</p>
                      <p className="text-sm text-[hsl(var(--admin-text-primary))]">
                        {format(lastUpdated, 'HH:mm:ss')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pipeline Stages */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-[hsl(var(--admin-text-primary))]">Pipeline Overview</h2>
              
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
            <div className="flex items-center justify-between text-sm text-[hsl(var(--admin-text-muted))]">
              <p>Last updated: {format(lastUpdated, 'HH:mm:ss')}</p>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`px-3 py-1 rounded text-xs transition-all ${
                    autoRefresh ? 'admin-status-healthy' : 'admin-status-inactive'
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