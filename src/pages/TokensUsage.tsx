import React, { useState, useEffect } from 'react';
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
  XCircle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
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
  icon: string;
  usageToday: number;
  costToday: number;
  currentRate: number;
  lastUpdated: string;
  connected: boolean;
}

const mockUsers: User[] = [
  {
    id: '1',
    full_name: 'John Doe',
    username: 'johndoe',
    email: 'john@company.com',
    avatar_url: '',
    token_balance: 2500,
    plan: 'Pro',
    monthly_usage: 750,
    monthly_limit: 2000,
    banners_generated: 45,
    articles_generated: 23,
    last_activity: '2025-07-03T10:30:00Z',
    company: 'Tech Corp'
  },
  {
    id: '2',
    full_name: 'Sarah Wilson',
    username: 'sarahw',
    email: 'sarah@startup.io',
    avatar_url: '',
    token_balance: 150,
    plan: 'Free',
    monthly_usage: 480,
    monthly_limit: 500,
    banners_generated: 12,
    articles_generated: 8,
    last_activity: '2025-07-03T09:15:00Z',
    company: 'StartupCo'
  }
];

const aiServices: AIService[] = [
  {
    name: 'DALL-E 3',
    status: 'connected',
    icon: '🎨',
    usageToday: 45,
    costToday: 22.50,
    currentRate: 0.50,
    lastUpdated: '2025-07-03T13:45:00Z',
    connected: true
  },
  {
    name: 'GPT-4',
    status: 'connected',
    icon: '🤖',
    usageToday: 123,
    costToday: 15.75,
    currentRate: 0.128,
    lastUpdated: '2025-07-03T13:45:00Z',
    connected: true
  },
  {
    name: 'Claude AI',
    status: 'connected',
    icon: '📝',
    usageToday: 67,
    costToday: 8.90,
    currentRate: 0.133,
    lastUpdated: '2025-07-03T13:45:00Z',
    connected: true
  },
  {
    name: 'Stable Diffusion',
    status: 'limited',
    icon: '🖼️',
    usageToday: 12,
    costToday: 2.40,
    currentRate: 0.20,
    lastUpdated: '2025-07-03T13:30:00Z',
    connected: true
  },
  {
    name: 'Midjourney',
    status: 'disconnected',
    icon: '✨',
    usageToday: 0,
    costToday: 0,
    currentRate: 0.80,
    lastUpdated: '2025-07-03T12:00:00Z',
    connected: false
  },
  {
    name: 'Gemini Pro',
    status: 'connected',
    icon: '💎',
    usageToday: 34,
    costToday: 4.25,
    currentRate: 0.125,
    lastUpdated: '2025-07-03T13:45:00Z',
    connected: true
  }
];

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

  // Check if user is owner (simplified check)
  const isOwner = user?.email === 'yacov@ygl.co.il';

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-background/80 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-destructive">Access Denied</CardTitle>
            <CardDescription>You don't have permission to access this page.</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={() => window.history.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredUsers = mockUsers.filter(user => {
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
      'Free': 'bg-secondary text-secondary-foreground',
      'Pro': 'bg-primary text-primary-foreground',
      'Agency': 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
    };
    return <Badge className={colors[plan as keyof typeof colors] || 'bg-secondary'}>{plan}</Badge>;
  };

  const getBalanceColor = (balance: number) => {
    if (balance >= 1000) return 'text-success';
    if (balance >= 100) return 'text-warning';
    return 'text-destructive';
  };

  const handleAddTokens = () => {
    if (!selectedUser || !tokensToAdd) return;
    
    // Here you would typically call an API to add tokens
    toast.success(`Added ${tokensToAdd} tokens to ${selectedUser.full_name}`);
    setAddTokensModal(false);
    setTokensToAdd('');
    setReason('');
    setAdminNote('');
    setSelectedUser(null);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-background/80">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-2">
              <span>Admin</span>
              <ChevronRight className="w-4 h-4" />
              <span>Users</span>
              <ChevronRight className="w-4 h-4" />
              <span className="text-foreground">Token Usage</span>
            </div>
            <h1 className="text-3xl font-bold text-foreground">User Token Management</h1>
            <p className="text-muted-foreground">Monitor token balances, usage patterns, and AI service consumption with real-time pricing</p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={() => window.history.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Users
            </Button>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
            <Button>
              <Settings className="w-4 h-4 mr-2" />
              Token Settings
            </Button>
          </div>
        </div>

        {/* Statistics Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Active Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">247</div>
              <p className="text-xs text-muted-foreground">Active users in system</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Token Value</CardTitle>
              <Coins className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">$12,450</div>
              <p className="text-xs text-muted-foreground">Current token value in USD</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Daily Generations</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">342</div>
              <p className="text-xs text-muted-foreground">Content generated today</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI Services Status</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">5/6</div>
              <p className="text-xs text-muted-foreground">Active AI service connections</p>
            </CardContent>
          </Card>
        </div>

        {/* AI Services Status Panel */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Connected AI Services</CardTitle>
                <CardDescription>Monitor status and configure API connections with real-time pricing</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh Prices
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {aiServices.map((service) => (
                <Card key={service.name} className="relative">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-2xl">{service.icon}</span>
                        <div>
                          <h4 className="font-medium">{service.name}</h4>
                          {getStatusBadge(service.status)}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Usage today:</span>
                        <span className="font-medium">{service.usageToday} calls</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Cost today:</span>
                        <span className="font-medium">${service.costToday.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Current rate:</span>
                        <span className="font-medium">${service.currentRate}/token</span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Updated:</span>
                        <span>{formatRelativeTime(service.lastUpdated)}</span>
                      </div>
                      <Button variant="outline" size="sm" className="w-full mt-3">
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
        <Card>
          <CardHeader>
            <CardTitle>Filter & Search Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users by name, email, or company..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={planFilter} onValueChange={setPlanFilter}>
                <SelectTrigger>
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
                <SelectTrigger>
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
                <SelectTrigger>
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
                <SelectTrigger>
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

        {/* Users Token Management Table */}
        <Card>
          <CardHeader>
            <CardTitle>Users ({sortedUsers.length})</CardTitle>
            <CardDescription>Token balances and usage for all users</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {sortedUsers.map((user) => (
                <Card key={user.id} className="p-4">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                    {/* User Information */}
                    <div className="lg:col-span-3 flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user.avatar_url} />
                        <AvatarFallback>{user.full_name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="font-medium">{user.full_name}</h4>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        {user.company && <p className="text-xs text-muted-foreground">{user.company}</p>}
                      </div>
                    </div>

                    {/* Plan & Status */}
                    <div className="lg:col-span-1">
                      {getPlanBadge(user.plan)}
                    </div>

                    {/* Token Balance */}
                    <div className="lg:col-span-2">
                      <div className={`text-lg font-semibold ${getBalanceColor(user.token_balance)}`}>
                        {user.token_balance.toLocaleString()} tokens
                      </div>
                      <div className="text-sm text-muted-foreground">
                        (${(user.token_balance * 0.05).toFixed(2)})
                      </div>
                    </div>

                    {/* Monthly Usage */}
                    <div className="lg:col-span-2">
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{user.monthly_usage}/{user.monthly_limit}</span>
                          <span>{Math.round((user.monthly_usage / user.monthly_limit) * 100)}%</span>
                        </div>
                        <Progress value={(user.monthly_usage / user.monthly_limit) * 100} className="h-2" />
                        <div className="text-xs text-muted-foreground">
                          ${(user.monthly_usage * 0.05).toFixed(2)} this month
                        </div>
                      </div>
                    </div>

                    {/* Performance Metrics */}
                    <div className="lg:col-span-2">
                      <div className="text-sm space-y-1">
                        <div>{user.banners_generated} banners</div>
                        <div>{user.articles_generated} articles</div>
                        <div className="text-muted-foreground">{formatRelativeTime(user.last_activity)}</div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="lg:col-span-2 flex space-x-2">
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setSelectedUser(user);
                          setAddTokensModal(true);
                        }}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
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
    </div>
  );
}