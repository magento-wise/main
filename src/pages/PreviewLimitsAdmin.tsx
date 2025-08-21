import React, { useState, useEffect } from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { 
  Shield,
  Settings,
  Users,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Play,
  Pause,
  StopCircle,
  Eye,
  Edit,
  Trash2,
  Plus,
  RefreshCw,
  Download,
  Search,
  Filter,
  Zap,
  DollarSign,
  Clock,
  Target,
  Ban,
  Unlock,
  Copy,
  Save,
  BarChart3,
  TrendingUp,
  Calendar,
  AlertOctagon
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface LimitTemplate {
  id: string;
  name: string;
  description: string;
  daily_preview_limit: number;
  hourly_preview_limit: number;
  monthly_preview_limit: number;
  cost_threshold_usd: number;
  cooldown_minutes: number;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

interface UserData {
  id: string;
  full_name: string;
  username: string;
  avatar_url?: string;
  email?: string;
  plan: string;
  override?: any;
  todayUsage: number;
  monthlyUsage: number;
  todayCost: number;
  monthlyCost: number;
  isBlocked: boolean;
}

interface SystemStats {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalTodayGenerations: number;
  totalTodayCost: number;
  totalMonthlyGenerations: number;
  totalMonthlyCost: number;
}

export default function PreviewLimitsAdmin() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [editingTemplate, setEditingTemplate] = useState<LimitTemplate | null>(null);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    daily_preview_limit: 10,
    hourly_preview_limit: 3,
    monthly_preview_limit: 50,
    cost_threshold_usd: 25,
    cooldown_minutes: 5,
    is_active: true
  });

  // Check if user is owner
  const { isOwner } = useOwnerAccess();

  // Fetch dashboard data
  const { data: dashboardData, isLoading, refetch } = useQuery({
    queryKey: ['preview-limits-dashboard'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'get_dashboard_data' }
      });
      if (error) throw error;
      return data;
    },
    enabled: isOwner,
    refetchInterval: 30000 // Refetch every 30 seconds
  });

  // System control mutations
  const updateSystemControlMutation = useMutation({
    mutationFn: async ({ settingKey, settingValue, description }: any) => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { 
          action: 'update_system_control',
          settingKey,
          settingValue,
          description
        }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('System setting updated');
    },
    onError: (error: any) => {
      toast.error(`Failed to update setting: ${error.message}`);
    }
  });

  // Template mutations
  const createTemplateMutation = useMutation({
    mutationFn: async (template: any) => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'create_limit_template', ...template }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('Template created successfully');
      setNewTemplate({
        name: '',
        description: '',
        daily_preview_limit: 10,
        hourly_preview_limit: 3,
        monthly_preview_limit: 50,
        cost_threshold_usd: 25,
        cooldown_minutes: 5,
        is_active: true
      });
    },
    onError: (error: any) => {
      toast.error(`Failed to create template: ${error.message}`);
    }
  });

  const updateTemplateMutation = useMutation({
    mutationFn: async (template: any) => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'update_limit_template', ...template }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('Template updated successfully');
      setEditingTemplate(null);
    }
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (templateId: string) => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'delete_limit_template', id: templateId }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('Template deleted successfully');
    }
  });

  // User management mutations
  const blockUserMutation = useMutation({
    mutationFn: async ({ userId, reason }: { userId: string; reason: string }) => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'block_user', userId, reason }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('User blocked successfully');
    }
  });

  const unblockUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'unblock_user', userId }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('User unblocked successfully');
    }
  });

  const setUserOverrideMutation = useMutation({
    mutationFn: async ({ userId, override }: any) => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'set_user_override', userId, ...override }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('User limits updated successfully');
    }
  });

  // Emergency controls
  const emergencyStopMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'emergency_stop' }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('Emergency stop activated - All generation halted');
    }
  });

  const emergencyResumeMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('preview-limits-admin', {
        body: { action: 'emergency_resume' }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preview-limits-dashboard'] });
      toast.success('System resumed - Generation enabled');
    }
  });

  if (!isOwner) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
          <AppSidebar />
          <main className="flex-1">
            <header className="h-12 flex items-center border-b border-white/10 bg-black/20">
              <SidebarTrigger className="ml-2" />
            </header>
            
            <div className="container mx-auto p-6">
              <Card className="w-full max-w-md mx-auto bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader className="text-center">
                  <CardTitle className="text-destructive text-white">Access Denied</CardTitle>
                  <CardDescription className="text-gray-300">Admin access required to view this page.</CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                  <Button onClick={() => window.history.back()} className="border-white/20 text-white hover:bg-white/10" variant="outline">
                    Go Back
                  </Button>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  if (isLoading) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
          <AppSidebar />
          <main className="flex-1">
            <header className="h-12 flex items-center border-b border-white/10 bg-black/20">
              <SidebarTrigger className="ml-2" />
            </header>
            
            <div className="container mx-auto p-6">
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
                <span className="text-gray-300">Loading preview limits dashboard...</span>
              </div>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  const { systemControls = {}, templates = [], users = [], systemStats = {}, recentActions = [] } = dashboardData || {};

  const filteredUsers = users.filter((user: UserData) => {
    const matchesSearch = user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlan = planFilter === 'all' || user.plan === planFilter;
    const matchesStatus = statusFilter === 'all' ||
                         (statusFilter === 'blocked' && user.isBlocked) ||
                         (statusFilter === 'active' && !user.isBlocked && user.todayUsage > 0) ||
                         (statusFilter === 'inactive' && !user.isBlocked && user.todayUsage === 0);
    
    return matchesSearch && matchesPlan && matchesStatus;
  });

  const getStatusBadge = (user: UserData) => {
    if (user.isBlocked) {
      return <Badge variant="destructive"><Ban className="w-3 h-3 mr-1" />Blocked</Badge>;
    }
    if (user.todayUsage > 0) {
      return <Badge className="bg-green-600 text-white"><CheckCircle className="w-3 h-3 mr-1" />Active</Badge>;
    }
    return <Badge variant="secondary">Inactive</Badge>;
  };

  const getPlanBadge = (plan: string) => {
    const colors = {
      'free': 'bg-gray-500 text-white',
      'pro': 'bg-blue-600 text-white',
      'vip': 'bg-purple-600 text-white'
    };
    return <Badge className={colors[plan as keyof typeof colors] || 'bg-gray-500 text-white'}>
      {plan.charAt(0).toUpperCase() + plan.slice(1)}
    </Badge>;
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <AppSidebar />
        <main className="flex-1">
          <header className="h-12 flex items-center border-b border-white/10 bg-black/20">
            <SidebarTrigger className="ml-2" />
          </header>
          
          <div className="container mx-auto p-6 space-y-6">
            {/* Header with Emergency Controls */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-white flex items-center">
                  <Shield className="w-8 h-8 mr-3 text-blue-400" />
                  Preview Limits Control
                </h1>
                <p className="text-gray-300 mt-1">Real-time management of user content generation limits and system controls</p>
              </div>
              
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  onClick={() => refetch()}
                  className="border-white/20 text-white hover:bg-white/10"
                  disabled={isLoading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                
                {systemControls.emergency_mode ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button className="bg-green-600 hover:bg-green-700 text-white">
                        <Play className="w-4 h-4 mr-2" />
                        Resume System
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Resume Normal Operations?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will deactivate emergency mode and allow content generation to resume.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => emergencyResumeMutation.mutate()}>
                          Resume System
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive">
                        <AlertOctagon className="w-4 h-4 mr-2" />
                        Emergency Stop
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Emergency Stop All Generation?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will immediately halt ALL content generation across the entire system. 
                          Use only in case of emergency or system abuse.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => emergencyStopMutation.mutate()}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          Emergency Stop
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </div>

            {/* Emergency Mode Alert */}
            {systemControls.emergency_mode && (
              <Card className="border-red-500 bg-red-500/10">
                <CardContent className="p-4">
                  <div className="flex items-center">
                    <AlertTriangle className="w-6 h-6 text-red-400 mr-3" />
                    <div>
                      <h3 className="text-red-400 font-semibold">EMERGENCY MODE ACTIVE</h3>
                      <p className="text-red-300 text-sm">All content generation is currently halted system-wide</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* System Overview Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-gray-300" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStats.totalUsers || 0}</div>
                  <p className="text-xs text-gray-300">
                    {systemStats.activeUsers || 0} active today, {systemStats.blockedUsers || 0} blocked
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">Today's Generations</CardTitle>
                  <Activity className="h-4 w-4 text-gray-300" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStats.totalTodayGenerations || 0}</div>
                  <p className="text-xs text-gray-300">
                    ${(systemStats.totalTodayCost || 0).toFixed(2)} cost today
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">Monthly Generations</CardTitle>
                  <BarChart3 className="h-4 w-4 text-gray-300" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStats.totalMonthlyGenerations || 0}</div>
                  <p className="text-xs text-gray-300">
                    ${(systemStats.totalMonthlyCost || 0).toFixed(2)} cost this month
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">System Status</CardTitle>
                  {systemControls.global_generation_enabled ? 
                    <CheckCircle className="h-4 w-4 text-green-400" /> : 
                    <XCircle className="h-4 w-4 text-red-400" />
                  }
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold text-white">
                                        {systemControls.emergency_mode ? 'Emergency' :
                     systemControls.global_generation_enabled ? 'Online' : 'Paused'}
                  </div>
                  <p className="text-xs text-gray-300">
                    {templates.filter((t: LimitTemplate) => t.is_active).length} active templates
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Main Control Tabs */}
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-5 bg-white/5">
                <TabsTrigger value="overview" className="text-white data-[state=active]:bg-white/20">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Overview
                </TabsTrigger>
                <TabsTrigger value="templates" className="text-white data-[state=active]:bg-white/20">
                  <Target className="w-4 h-4 mr-2" />
                  Templates
                </TabsTrigger>
                <TabsTrigger value="users" className="text-white data-[state=active]:bg-white/20">
                  <Users className="w-4 h-4 mr-2" />
                  Users
                </TabsTrigger>
                <TabsTrigger value="controls" className="text-white data-[state=active]:bg-white/20">
                  <Settings className="w-4 h-4 mr-2" />
                  Controls
                </TabsTrigger>
                <TabsTrigger value="analytics" className="text-white data-[state=active]:bg-white/20">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Analytics
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* System Health */}
                  <Card className="bg-white/10 backdrop-blur-md border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center">
                        <Activity className="w-5 h-5 mr-2" />
                        System Health
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-300">Global Generation</span>
                        <Switch
                          checked={systemControls.global_generation_enabled}
                          onCheckedChange={(checked) => 
                            updateSystemControlMutation.mutate({
                              settingKey: 'global_generation_enabled',
                              settingValue: checked,
                              description: 'Global generation toggle'
                            })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-300">Emergency Mode</span>
                        <Badge className={systemControls.emergency_mode ? 'bg-red-600' : 'bg-green-600'}>
                          {systemControls.emergency_mode ? 'ACTIVE' : 'STANDBY'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-300">Cost Alert Threshold</span>
                        <span className="text-white">${systemControls.cost_alert_threshold}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-300">Max Concurrent</span>
                        <span className="text-white">{systemControls.max_concurrent_generations}</span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Recent Activity */}
                  <Card className="bg-white/10 backdrop-blur-md border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center">
                        <Clock className="w-5 h-5 mr-2" />
                        Recent Admin Actions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        {recentActions.slice(0, 10).map((action: any) => (
                          <div key={action.id} className="flex items-center justify-between text-sm">
                            <div>
                              <span className="text-white">{action.action_type.replace('_', ' ')}</span>
                              <span className="text-gray-400 ml-2">
                                {new Date(action.created_at).toLocaleTimeString()}
                              </span>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {action.admin?.full_name || 'System'}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Templates Tab */}
              <TabsContent value="templates" className="space-y-6">
                <Card className="bg-white/10 backdrop-blur-md border-white/20">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white">Limit Templates</CardTitle>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                            <Plus className="w-4 h-4 mr-2" />
                            New Template
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Create Limit Template</DialogTitle>
                            <DialogDescription>
                              Define a reusable set of limits that can be applied to users
                            </DialogDescription>
                          </DialogHeader>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Template Name</Label>
                              <Input
                                value={newTemplate.name}
                                onChange={(e) => setNewTemplate({...newTemplate, name: e.target.value})}
                                placeholder="e.g., Premium Plan"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Description</Label>
                              <Input
                                value={newTemplate.description}
                                onChange={(e) => setNewTemplate({...newTemplate, description: e.target.value})}
                                placeholder="Brief description"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Daily Limit</Label>
                              <Input
                                type="number"
                                value={newTemplate.daily_preview_limit}
                                onChange={(e) => setNewTemplate({...newTemplate, daily_preview_limit: parseInt(e.target.value)})}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Hourly Limit</Label>
                              <Input
                                type="number"
                                value={newTemplate.hourly_preview_limit}
                                onChange={(e) => setNewTemplate({...newTemplate, hourly_preview_limit: parseInt(e.target.value)})}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Monthly Limit</Label>
                              <Input
                                type="number"
                                value={newTemplate.monthly_preview_limit}
                                onChange={(e) => setNewTemplate({...newTemplate, monthly_preview_limit: parseInt(e.target.value)})}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Cost Threshold ($)</Label>
                              <Input
                                type="number"
                                value={newTemplate.cost_threshold_usd}
                                onChange={(e) => setNewTemplate({...newTemplate, cost_threshold_usd: parseFloat(e.target.value)})}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Cooldown (minutes)</Label>
                              <Input
                                type="number"
                                value={newTemplate.cooldown_minutes}
                                onChange={(e) => setNewTemplate({...newTemplate, cooldown_minutes: parseInt(e.target.value)})}
                              />
                            </div>
                            <div className="space-y-2 flex items-center">
                              <Switch
                                checked={newTemplate.is_active}
                                onCheckedChange={(checked) => setNewTemplate({...newTemplate, is_active: checked})}
                              />
                              <Label className="ml-2">Active Template</Label>
                            </div>
                          </div>
                          
                          <div className="flex justify-end space-x-2">
                            <Button variant="outline">Cancel</Button>
                            <Button 
                              onClick={() => createTemplateMutation.mutate(newTemplate)}
                              disabled={!newTemplate.name}
                            >
                              Create Template
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {templates.map((template: LimitTemplate) => (
                        <Card key={template.id} className="bg-white/5 border-white/10">
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-white text-sm">{template.name}</CardTitle>
                              <div className="flex items-center space-x-1">
                                {template.is_default && (
                                  <Badge className="bg-blue-600 text-white text-xs">Default</Badge>
                                )}
                                <Badge className={template.is_active ? 'bg-green-600' : 'bg-gray-600'}>
                                  {template.is_active ? 'Active' : 'Inactive'}
                                </Badge>
                              </div>
                            </div>
                            <p className="text-gray-400 text-xs">{template.description}</p>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-300">Daily:</span>
                                <span className="text-white">{template.daily_preview_limit}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-300">Hourly:</span>
                                <span className="text-white">{template.hourly_preview_limit}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-300">Monthly:</span>
                                <span className="text-white">{template.monthly_preview_limit}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-300">Cost:</span>
                                <span className="text-white">${template.cost_threshold_usd}</span>
                              </div>
                            </div>
                            <div className="flex justify-between mt-4">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setEditingTemplate(template)}
                                className="border-white/20 text-white hover:bg-white/10"
                              >
                                <Edit className="w-3 h-3" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => deleteTemplateMutation.mutate(template.id)}
                                className="border-red-500/20 text-red-400 hover:bg-red-500/10"
                                disabled={template.is_default}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Users Tab */}
              <TabsContent value="users" className="space-y-6">
                {/* Search and Filters */}
                <Card className="bg-white/10 backdrop-blur-md border-white/20">
                  <CardHeader>
                    <CardTitle className="text-white">User Management</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Search users..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                        />
                      </div>
                      
                      <Select value={planFilter} onValueChange={setPlanFilter}>
                        <SelectTrigger className="bg-white/5 border-white/20 text-white">
                          <SelectValue placeholder="Filter by plan" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Plans</SelectItem>
                          <SelectItem value="free">Free</SelectItem>
                          <SelectItem value="pro">Pro</SelectItem>
                          <SelectItem value="vip">VIP</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="bg-white/5 border-white/20 text-white">
                          <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="active">Active Today</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="blocked">Blocked</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button 
                        variant="outline" 
                        className="border-white/20 text-white hover:bg-white/10"
                        onClick={() => {
                          setSearchTerm('');
                          setPlanFilter('all');
                          setStatusFilter('all');
                        }}
                      >
                        Clear Filters
                      </Button>
                    </div>

                    {/* Users List */}
                    <div className="space-y-3">
                      {filteredUsers.map((user: UserData) => (
                        <Card key={user.id} className="p-4 bg-white/5 border-white/10">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                            {/* User Info */}
                            <div className="lg:col-span-3 flex items-center space-x-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={user.avatar_url} />
                                <AvatarFallback>{user.full_name?.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="font-medium text-white">{user.full_name}</h4>
                                <p className="text-sm text-gray-300">{user.email}</p>
                              </div>
                            </div>

                            {/* Plan & Status */}
                            <div className="lg:col-span-2 space-y-1">
                              {getPlanBadge(user.plan)}
                              {getStatusBadge(user)}
                            </div>

                            {/* Usage Stats */}
                            <div className="lg:col-span-3">
                              <div className="text-sm space-y-1">
                                <div className="flex justify-between text-white">
                                  <span>Today:</span>
                                  <span>{user.todayUsage} generations</span>
                                </div>
                                <div className="flex justify-between text-white">
                                  <span>Month:</span>
                                  <span>{user.monthlyUsage} generations</span>
                                </div>
                                <div className="flex justify-between text-gray-300">
                                  <span>Cost:</span>
                                  <span>${(user.todayCost + user.monthlyCost).toFixed(2)}</span>
                                </div>
                              </div>
                            </div>

                            {/* Current Limits */}
                            <div className="lg:col-span-2">
                              {user.override ? (
                                <Badge variant="outline" className="text-blue-400 border-blue-400">
                                  Custom Limits
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-gray-400">
                                  Default Limits
                                </Badge>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="lg:col-span-2 flex space-x-2">
                              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                                <Eye className="w-3 h-3" />
                              </Button>
                              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                                <Edit className="w-3 h-3" />
                              </Button>
                              {user.isBlocked ? (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => unblockUserMutation.mutate(user.id)}
                                  className="border-green-500/20 text-green-400 hover:bg-green-500/10"
                                >
                                  <Unlock className="w-3 h-3" />
                                </Button>
                              ) : (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => blockUserMutation.mutate({ userId: user.id, reason: 'Manually blocked by admin' })}
                                  className="border-red-500/20 text-red-400 hover:bg-red-500/10"
                                >
                                  <Ban className="w-3 h-3" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Controls Tab */}
              <TabsContent value="controls" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Global System Controls */}
                  <Card className="bg-white/10 backdrop-blur-md border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white">Global System Controls</CardTitle>
                      <CardDescription className="text-gray-300">
                        System-wide settings that affect all users
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-white">Global Generation</Label>
                          <p className="text-sm text-gray-400">Enable/disable all content generation</p>
                        </div>
                        <Switch
                          checked={systemControls.global_generation_enabled}
                          onCheckedChange={(checked) => 
                            updateSystemControlMutation.mutate({
                              settingKey: 'global_generation_enabled',
                              settingValue: checked,
                              description: 'Global generation toggle'
                            })
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-white">Cost Alert Threshold ($)</Label>
                        <Input
                          type="number"
                          value={systemControls.cost_alert_threshold}
                          onChange={(e) => 
                            updateSystemControlMutation.mutate({
                              settingKey: 'cost_alert_threshold',
                              settingValue: parseFloat(e.target.value),
                              description: 'Daily cost alert threshold'
                            })
                          }
                          className="bg-white/5 border-white/20 text-white"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-white">Max Concurrent Generations</Label>
                        <Input
                          type="number"
                          value={systemControls.max_concurrent_generations}
                          onChange={(e) => 
                            updateSystemControlMutation.mutate({
                              settingKey: 'max_concurrent_generations',
                              settingValue: parseInt(e.target.value),
                              description: 'Maximum concurrent generation processes'
                            })
                          }
                          className="bg-white/5 border-white/20 text-white"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Emergency Controls */}
                  <Card className="bg-white/10 backdrop-blur-md border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white">Emergency Controls</CardTitle>
                      <CardDescription className="text-gray-300">
                        Immediate system protection and override controls
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 border border-red-500/20 rounded-lg bg-red-500/10">
                        <div className="flex items-center mb-3">
                          <AlertTriangle className="w-5 h-5 text-red-400 mr-2" />
                          <h4 className="text-red-400 font-semibold">Emergency Stop</h4>
                        </div>
                        <p className="text-red-300 text-sm mb-3">
                          Immediately halt ALL content generation system-wide. Use only in emergencies.
                        </p>
                        {systemControls.emergency_mode ? (
                          <Button 
                            onClick={() => emergencyResumeMutation.mutate()}
                            className="w-full bg-green-600 hover:bg-green-700 text-white"
                          >
                            <Play className="w-4 h-4 mr-2" />
                            Resume Normal Operations
                          </Button>
                        ) : (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" className="w-full">
                                <AlertOctagon className="w-4 h-4 mr-2" />
                                Activate Emergency Stop
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Confirm Emergency Stop</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will immediately halt ALL content generation across the entire system. 
                                  Only use in case of emergency or detected system abuse.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => emergencyStopMutation.mutate()}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  🚨 Emergency Stop
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Analytics Tab */}
              <TabsContent value="analytics" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Usage Trends */}
                  <Card className="bg-white/10 backdrop-blur-md border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white text-sm">Daily Usage Trend</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-white mb-2">
                        {systemStats.totalTodayGenerations || 0}
                      </div>
                      <div className="flex items-center text-sm">
                        <TrendingUp className="w-4 h-4 text-green-400 mr-1" />
                        <span className="text-green-400">+12%</span>
                        <span className="text-gray-400 ml-1">vs yesterday</span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Cost Analysis */}
                  <Card className="bg-white/10 backdrop-blur-md border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white text-sm">Cost Analysis</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-white mb-2">
                        ${(systemStats.totalTodayCost || 0).toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-400">
                        Today's total cost
                      </div>
                      <div className="mt-2">
                        <Progress 
                          value={(systemStats.totalTodayCost / systemControls.cost_alert_threshold) * 100} 
                          className="h-2" 
                        />
                        <div className="text-xs text-gray-400 mt-1">
                          {((systemStats.totalTodayCost / systemControls.cost_alert_threshold) * 100).toFixed(1)}% of daily threshold
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* User Activity */}
                  <Card className="bg-white/10 backdrop-blur-md border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white text-sm">User Activity</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Active Users</span>
                          <span className="text-white">{systemStats.activeUsers || 0}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Blocked Users</span>
                          <span className="text-red-400">{systemStats.blockedUsers || 0}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Total Users</span>
                          <span className="text-white">{systemStats.totalUsers || 0}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Detailed Analytics */}
                <Card className="bg-white/10 backdrop-blur-md border-white/20">
                  <CardHeader>
                    <CardTitle className="text-white">Generation Analytics</CardTitle>
                    <CardDescription className="text-gray-300">
                      Detailed breakdown of content generation patterns
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-8 text-gray-400">
                      <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>Advanced analytics coming soon</p>
                      <p className="text-sm">Charts and detailed reports will be available here</p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}