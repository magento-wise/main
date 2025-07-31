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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { 
  ArrowLeft, 
  Download, 
  Settings, 
  Users, 
  Coins, 
  Zap, 
  Activity, 
  Search, 
  Eye, 
  Plus, 
  Edit,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Palette,
  Image,
  Gem
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

interface User {
  id: string;
  full_name: string;
  username: string;
  avatar_url?: string;
  email?: string;
  token_balance: number;
  plan: string;
  monthly_usage: number;
  monthly_limit: number;
  banners_generated: number;
  articles_generated: number;
  last_activity: string;
  company?: string;
}

interface AIService {
  name: string;
  status: 'connected' | 'disconnected' | 'limited';
  icon: React.ReactNode;
  usageToday: number;
  costToday: number;
  currentRate: number;
  lastUpdated: string;
  connected: boolean;
}

export default function TokensUsage() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [balanceFilter, setBalanceFilter] = useState('all');
  const [activityFilter, setActivityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('balance-high');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [addTokensModal, setAddTokensModal] = useState(false);
  const [tokensToAdd, setTokensToAdd] = useState('');
  const [reason, setReason] = useState('');
  const [adminNote, setAdminNote] = useState('');

  // Check if user is owner
  const { isOwner } = useOwnerAccess();

  // Fetch real users data with token statistics
  const { data: usersData = [], isLoading: usersLoading } = useQuery({
    queryKey: ['users-token-stats'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select(`
          id,
          full_name,
          username,
          avatar_url,
          token_balance,
          monthly_token_limit,
          total_tokens_purchased,
          total_tokens_used,
          last_login
        `);
      
      if (profilesError) throw profilesError;

      // Get customers data for each profile
      const userIds = profiles?.map(p => p.id) || [];
      const { data: customers } = await supabase
        .from('customers')
        .select('user_id, email, plan, company')
        .in('user_id', userIds);

      // Get monthly usage for each user
      const currentMonth = new Date();
      currentMonth.setDate(1);
      currentMonth.setHours(0, 0, 0, 0);
      
      const { data: monthlyUsage } = await supabase
        .from('token_transactions')
        .select('user_id, amount')
        .eq('transaction_type', 'usage')
        .gte('created_at', currentMonth.toISOString());

      // Get AI service usage counts
      const { data: serviceUsage } = await supabase
        .from('ai_service_usage')
        .select('user_id, content_type')
        .gte('created_at', currentMonth.toISOString());

      return profiles?.map(profile => {
        const customer = customers?.find(c => c.user_id === profile.id);
        const userMonthlyUsage = monthlyUsage?.filter(u => u.user_id === profile.id)
          .reduce((sum, usage) => sum + Math.abs(usage.amount), 0) || 0;
        const userServiceUsage = serviceUsage?.filter(u => u.user_id === profile.id) || [];
        
        return {
          id: profile.id,
          full_name: profile.full_name || 'Unknown User',
          username: profile.username || '',
          avatar_url: profile.avatar_url || '',
          email: customer?.email || '',
          token_balance: profile.token_balance || 0,
          plan: customer?.plan || 'free',
          monthly_usage: userMonthlyUsage,
          monthly_limit: profile.monthly_token_limit || 500,
          banners_generated: userServiceUsage.filter(u => u.content_type === 'banner').length,
          articles_generated: userServiceUsage.filter(u => u.content_type === 'article').length,
          last_activity: profile.last_login || new Date().toISOString(),
          company: customer?.company || ''
        } as User;
      }) || [];
    },
    enabled: isOwner
  });

  // Fetch AI services data
  const { data: aiServicesData = [], isLoading: servicesLoading } = useQuery({
    queryKey: ['ai-services-stats'],
    queryFn: async () => {
      const { data: pricing, error: pricingError } = await supabase
        .from('ai_service_pricing')
        .select('*');
      
      if (pricingError) throw pricingError;

      // Get today's usage
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const { data: todayUsage } = await supabase
        .from('ai_service_usage')
        .select('service_name, tokens_consumed, cost_usd')
        .gte('created_at', today.toISOString())
        .lt('created_at', tomorrow.toISOString());

      const serviceIcons: Record<string, React.ReactNode> = {
        'DALL-E': <Palette className="h-4 w-4" />,
        'OpenAI': <Palette className="h-4 w-4" />,
        'Stable Diffusion': <Image className="h-4 w-4" />,
        'Midjourney': <Image className="h-4 w-4" />,
        'Gemini': <Gem className="h-4 w-4" />
      };

      return pricing?.map(service => {
        const usageToday = todayUsage?.filter(u => u.service_name === service.service_name) || [];
        const totalUsage = usageToday.length;
        const totalCost = usageToday.reduce((sum, u) => sum + (u.cost_usd || 0), 0);
        
        return {
          name: service.service_name,
          status: service.status === 'active' ? 'connected' : 'disconnected',
          icon: serviceIcons[service.service_name] || 'Service',
          usageToday: totalUsage,
          costToday: totalCost,
          currentRate: service.input_cost_per_token || service.output_cost_per_token || service.image_cost_per_generation || 0,
          lastUpdated: service.last_updated || new Date().toISOString(),
          connected: service.status === 'active'
        } as AIService;
      }) || [];
    },
    enabled: isOwner
  });

  // System statistics
  const { data: systemStats } = useQuery({
    queryKey: ['system-stats'],
    queryFn: async () => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const { data: activeProfiles } = await supabase
        .from('profiles')
        .select('id, token_balance')
        .gte('last_login', weekAgo.toISOString());

      const totalUsers = activeProfiles?.length || 0;
      const totalTokenValue = activeProfiles?.reduce((sum, p) => sum + (p.token_balance || 0), 0) || 0;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const { data: todayGeneration } = await supabase
        .from('ai_service_usage')
        .select('id')
        .gte('created_at', today.toISOString())
        .lt('created_at', tomorrow.toISOString());

      const { data: activePricing } = await supabase
        .from('ai_service_pricing')
        .select('id')
        .eq('status', 'active');

      const { data: totalPricing } = await supabase
        .from('ai_service_pricing')
        .select('id');

      return {
        activeUsers: totalUsers,
        totalTokenValue: totalTokenValue * 0.05, // Assuming $0.05 per token
        dailyGenerations: todayGeneration?.length || 0,
        activeServices: activePricing?.length || 0,
        totalServices: totalPricing?.length || 0
      };
    },
    enabled: isOwner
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
                  <CardDescription className="text-gray-300">You don't have permission to access this page.</CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                <Button onClick={() => window.history.back()} className="border-white/20 text-black hover:bg-white/10" variant="outline">
                  <ArrowLeft className="w-4 h-4 mr-2" />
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

  const filteredUsers = usersData.filter(user => {
    const matchesSearch = user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.company?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesPlan = planFilter === 'all' || user.plan.toLowerCase() === planFilter.toLowerCase();
    
    const matchesBalance = balanceFilter === 'all' ||
                          (balanceFilter === 'high' && user.token_balance >= 1000) ||
                          (balanceFilter === 'medium' && user.token_balance >= 100 && user.token_balance < 1000) ||
                          (balanceFilter === 'low' && user.token_balance < 100);

    return matchesSearch && matchesPlan && matchesBalance;
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    switch (sortBy) {
      case 'balance-high':
        return b.token_balance - a.token_balance;
      case 'balance-low':
        return a.token_balance - b.token_balance;
      case 'usage':
        return b.monthly_usage - a.monthly_usage;
      case 'activity':
        return new Date(b.last_activity).getTime() - new Date(a.last_activity).getTime();
      case 'registration':
        return new Date(b.last_activity).getTime() - new Date(a.last_activity).getTime();
      default:
        return 0;
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-success text-success-foreground"><CheckCircle className="w-3 h-3 mr-1" />Connected</Badge>;
      case 'limited':
        return <Badge variant="secondary"><AlertTriangle className="w-3 h-3 mr-1" />Limited</Badge>;
      case 'disconnected':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Disconnected</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getPlanBadge = (plan: string) => {
    const colors = {
      'free': 'bg-secondary text-secondary-foreground',
      'pro': 'bg-primary text-primary-foreground',
      'agency': 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
    };
    return <Badge className={colors[plan as keyof typeof colors] || 'bg-secondary'}>{plan.charAt(0).toUpperCase() + plan.slice(1)}</Badge>;
  };

  const getBalanceColor = (balance: number) => {
    if (balance >= 1000) return 'text-success';
    if (balance >= 100) return 'text-warning';
    return 'text-destructive';
  };

  const handleAddTokens = async () => {
    if (!selectedUser || !tokensToAdd) return;
    
    try {
      const { error } = await supabase.functions.invoke('token-operations', {
        body: {
          action: 'add_tokens',
          user_id: selectedUser.id,
          amount: parseInt(tokensToAdd),
          reason,
          admin_note: adminNote
        }
      });

      if (error) throw error;

      toast.success(`Added ${tokensToAdd} tokens to ${selectedUser.full_name}`);
      setAddTokensModal(false);
      setTokensToAdd('');
      setReason('');
      setAdminNote('');
      setSelectedUser(null);
    } catch (error) {
      console.error('Error adding tokens:', error);
      toast.error('Failed to add tokens');
    }
  };

  const formatRelativeTime = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const diffInHours = Math.floor((now.getTime() - then.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return `${Math.floor(diffInDays / 7)}w ago`;
  };

  if (usersLoading || servicesLoading) {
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
                <span className="text-gray-300">Loading token usage data...</span>
              </div>
            </div>
          </main>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <AppSidebar />
        <main className="flex-1">
          <header className="h-12 flex items-center border-b border-white/10 bg-black/20">
            <SidebarTrigger className="ml-2" />
          </header>
          
          <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2 text-sm text-gray-300 mb-2">
                  <span>Admin</span>
                  <ChevronRight className="w-4 h-4" />
                  <span>Users</span>
                  <ChevronRight className="w-4 h-4" />
                  <span className="text-white">Token Usage</span>
                </div>
                <h1 className="text-3xl font-bold text-white">User Token Management</h1>
                <p className="text-gray-300">Monitor token balances, usage patterns, and AI service consumption with real-time pricing</p>
              </div>
              <div className="flex space-x-3">
                <Button variant="outline" onClick={() => window.history.back()} className="border-white/20 text-black hover:bg-white/10">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Users
                </Button>
                <Button variant="outline" className="border-white/20 text-black hover:bg-white/10">
                  <Download className="w-4 h-4 mr-2" />
                  Export Report
                </Button>
                <Button className="bg-blue-600 hover:bg-blue-700 text-black">
                  <Settings className="w-4 h-4 mr-2" />
                  Token Settings
                </Button>
              </div>
            </div>

            {/* Statistics Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">Total Active Users</CardTitle>
                  <Users className="h-4 w-4 text-gray-300" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStats?.activeUsers || 0}</div>
                  <p className="text-xs text-gray-300">Active users in system</p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">Total Token Value</CardTitle>
                  <Coins className="h-4 w-4 text-gray-300" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">${systemStats?.totalTokenValue?.toFixed(2) || '0.00'}</div>
                  <p className="text-xs text-gray-300">Current token value in USD</p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">Daily Generations</CardTitle>
                  <Zap className="h-4 w-4 text-gray-300" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStats?.dailyGenerations || 0}</div>
                  <p className="text-xs text-gray-300">Content generated today</p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-white">AI Services Status</CardTitle>
                  <Activity className="h-4 w-4 text-gray-300" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">
                    {systemStats?.activeServices || 0}/{systemStats?.totalServices || 0}
                  </div>
                  <p className="text-xs text-gray-300">Active AI service connections</p>
                </CardContent>
              </Card>
            </div>

            {/* AI Services Status Panel */}
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-white">Connected AI Services</CardTitle>
                    <CardDescription className="text-gray-300">Monitor status and configure API connections with real-time pricing</CardDescription>
                  </div>
                  <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh Prices
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {aiServicesData.map((service) => (
                    <Card key={service.name} className="relative bg-white/5 border-white/10">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="text-2xl">{service.icon}</span>
                            <div>
                              <h4 className="font-medium text-white">{service.name}</h4>
                              {getStatusBadge(service.status)}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-300">Usage today:</span>
                            <span className="font-medium text-white">{service.usageToday} calls</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-300">Cost today:</span>
                            <span className="font-medium text-white">${service.costToday.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-300">Current rate:</span>
                            <span className="font-medium text-white">${service.currentRate}/token</span>
                          </div>
                          <div className="flex justify-between text-xs text-gray-400">
                            <span>Updated:</span>
                            <span>{formatRelativeTime(service.lastUpdated)}</span>
                          </div>
                          <Button variant="outline" size="sm" className="w-full mt-3 border-white/20 text-white hover:bg-white/10">
                            {service.connected ? 'Configure' : 'Connect'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Search & Filter Panel */}
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader>
                <CardTitle className="text-white">Filter & Search Users</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                  <div className="relative lg:col-span-2">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search users by name, email, or company..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>
                  
                  <Select value={planFilter} onValueChange={setPlanFilter}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Plan Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Plans</SelectItem>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="pro">Pro</SelectItem>
                      <SelectItem value="agency">Agency</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={balanceFilter} onValueChange={setBalanceFilter}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Balance Level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Balances</SelectItem>
                      <SelectItem value="high">High (1000+)</SelectItem>
                      <SelectItem value="medium">Medium (100-999)</SelectItem>
                      <SelectItem value="low">Low (&lt;100)</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={activityFilter} onValueChange={setActivityFilter}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Activity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Activity</SelectItem>
                      <SelectItem value="active">Active (7 days)</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="new">New Users</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Sort By" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="balance-high">Token Balance (High)</SelectItem>
                      <SelectItem value="balance-low">Token Balance (Low)</SelectItem>
                      <SelectItem value="usage">Usage This Month</SelectItem>
                      <SelectItem value="activity">Last Activity</SelectItem>
                      <SelectItem value="registration">Registration Date</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Users Token Management with Tabs */}
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader>
                <CardTitle className="text-white">Token Users ({sortedUsers.length})</CardTitle>
                <CardDescription className="text-gray-300">Token balances, usage, and preview limits for all users</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="usage" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-white/5">
                    <TabsTrigger value="usage" className="text-white data-[state=active]:bg-white/20">Token Usage</TabsTrigger>
                    <TabsTrigger value="preview-limits" className="text-white data-[state=active]:bg-white/20">Preview Limits</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="usage" className="space-y-4 mt-6">
                    <div className="space-y-4">
                      {sortedUsers.map((user) => (
                        <Card key={user.id} className="p-4 bg-white/5 border-white/10">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                            {/* User Information */}
                            <div className="lg:col-span-3 flex items-center space-x-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={user.avatar_url} />
                                <AvatarFallback>{user.full_name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="font-medium text-white">{user.full_name}</h4>
                                <p className="text-sm text-gray-300">{user.email}</p>
                                {user.company && <p className="text-xs text-gray-400">{user.company}</p>}
                              </div>
                            </div>

                            {/* Plan & Status */}
                            <div className="lg:col-span-1">
                              {getPlanBadge(user.plan)}
                            </div>

                            {/* Token Balance */}
                            <div className="lg:col-span-2">
                              <div className={`text-lg font-semibold ${getBalanceColor(user.token_balance)} text-white`}>
                                {user.token_balance.toLocaleString()} tokens
                              </div>
                              <div className="text-sm text-gray-300">
                                (${(user.token_balance * 0.05).toFixed(2)})
                              </div>
                            </div>

                            {/* Monthly Usage */}
                            <div className="lg:col-span-2">
                              <div className="space-y-1">
                                <div className="flex justify-between text-sm text-white">
                                  <span>{user.monthly_usage}/{user.monthly_limit}</span>
                                  <span>{Math.round((user.monthly_usage / user.monthly_limit) * 100)}%</span>
                                </div>
                                <Progress value={(user.monthly_usage / user.monthly_limit) * 100} className="h-2" />
                                <div className="text-xs text-gray-300">
                                  ${(user.monthly_usage * 0.05).toFixed(2)} this month
                                </div>
                              </div>
                            </div>

                            {/* Performance Metrics */}
                            <div className="lg:col-span-2">
                              <div className="text-sm space-y-1 text-white">
                                <div>{user.banners_generated} banners</div>
                                <div>{user.articles_generated} articles</div>
                                <div className="text-gray-300">{formatRelativeTime(user.last_activity)}</div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="lg:col-span-2 flex space-x-2">
                              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                className="border-white/20 text-white hover:bg-white/10"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setAddTokensModal(true);
                                }}
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                                <Edit className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="preview-limits" className="space-y-4 mt-6">
                    <div className="space-y-4">
                      {sortedUsers.map((user) => (
                        <Card key={user.id} className="p-4 bg-white/5 border-white/10">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                            {/* User Information */}
                            <div className="lg:col-span-3 flex items-center space-x-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={user.avatar_url} />
                                <AvatarFallback>{user.full_name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="font-medium text-white">{user.full_name}</h4>
                                <p className="text-sm text-gray-300">{user.email}</p>
                                {user.company && <p className="text-xs text-gray-400">{user.company}</p>}
                              </div>
                            </div>

                            {/* Plan & Status */}
                            <div className="lg:col-span-1">
                              {getPlanBadge(user.plan)}
                            </div>

                            {/* Preview Limits */}
                            <div className="lg:col-span-3">
                              <div className="space-y-1">
                                <div className="text-sm text-gray-300">Monthly Preview Limit</div>
                                <div className="text-lg font-semibold text-white">
                                  50 previews
                                </div>
                                <div className="text-xs text-gray-400">
                                  Based on {user.plan} plan
                                </div>
                              </div>
                            </div>

                            {/* Preview Usage */}
                            <div className="lg:col-span-2">
                              <div className="space-y-1">
                                <div className="flex justify-between text-sm text-white">
                                  <span>12/50</span>
                                  <span>24%</span>
                                </div>
                                <Progress value={24} className="h-2" />
                                <div className="text-xs text-gray-300">
                                  12 previews this month
                                </div>
                              </div>
                            </div>

                            {/* Preview Stats */}
                            <div className="lg:col-span-2">
                              <div className="text-sm space-y-1 text-white">
                                <div>8 approved</div>
                                <div>2 rejected</div>
                                <div>2 pending</div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="lg:col-span-1 flex space-x-2">
                              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                                <Settings className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Add Tokens Modal */}
            <Dialog open={addTokensModal} onOpenChange={setAddTokensModal}>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add Tokens - {selectedUser?.full_name}</DialogTitle>
                  <DialogDescription>
                    Current balance: {selectedUser?.token_balance} tokens (${(selectedUser?.token_balance || 0 * 0.05).toFixed(2)})
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" onClick={() => setTokensToAdd('250')}>
                      +250 tokens<br />($12.50)
                    </Button>
                    <Button variant="outline" onClick={() => setTokensToAdd('500')}>
                      +500 tokens<br />($25.00)
                    </Button>
                    <Button variant="outline" onClick={() => setTokensToAdd('1000')}>
                      +1,000 tokens<br />($50.00)
                    </Button>
                    <Button variant="outline" onClick={() => setTokensToAdd('2000')}>
                      +2,000 tokens<br />($100.00)
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tokens">Custom Amount</Label>
                    <Input
                      id="tokens"
                      type="number"
                      placeholder="Enter token amount"
                      value={tokensToAdd}
                      onChange={(e) => setTokensToAdd(e.target.value)}
                    />
                    {tokensToAdd && (
                      <p className="text-sm text-muted-foreground">
                        USD equivalent: ${(parseInt(tokensToAdd) * 0.05).toFixed(2)}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reason">Reason</Label>
                    <Select value={reason} onValueChange={setReason}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select reason" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="support">Customer Support Credit</SelectItem>
                        <SelectItem value="promo">Promotional Bonus</SelectItem>
                        <SelectItem value="billing">Billing Issue Resolution</SelectItem>
                        <SelectItem value="trial">Free Trial Extension</SelectItem>
                        <SelectItem value="manual">Manual Purchase</SelectItem>
                        <SelectItem value="refund">Refund/Chargeback</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="note">Admin Note (optional)</Label>
                    <Textarea
                      id="note"
                      placeholder="Add internal note..."
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      rows={3}
                    />
                  </div>

                  {tokensToAdd && selectedUser && (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm font-medium">
                        New balance will be: {(selectedUser.token_balance + parseInt(tokensToAdd)).toLocaleString()} tokens 
                        (${((selectedUser.token_balance + parseInt(tokensToAdd)) * 0.05).toFixed(2)})
                      </p>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <Button variant="outline" onClick={() => setAddTokensModal(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddTokens} disabled={!tokensToAdd || !reason}>
                      Add Tokens
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}