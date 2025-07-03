import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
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
  ChevronRight,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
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
  }
];

export default function TokensUsage() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [addTokensModal, setAddTokensModal] = useState(false);
  const [tokensToAdd, setTokensToAdd] = useState('');
  const [reason, setReason] = useState('');

  const isOwner = user?.email === 'yacov@ygl.co.il';

  if (!isOwner) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full">
          <AppSidebar />
          <div className="flex-1 min-h-screen bg-gradient-to-br from-background to-background/80 flex items-center justify-center">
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
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 min-h-screen bg-gradient-to-br from-background to-background/80">
          <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <SidebarTrigger />
                <div>
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-2">
                    <span>Admin</span>
                    <ChevronRight className="w-4 h-4" />
                    <span>Users</span>
                    <ChevronRight className="w-4 h-4" />
                    <span className="text-foreground">Token Usage</span>
                  </div>
                  <h1 className="text-3xl font-bold text-foreground">User Token Management</h1>
                  <p className="text-muted-foreground">Monitor token balances, usage patterns, and AI service consumption</p>
                </div>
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

            {/* Users Token Management Table */}
            <Card>
              <CardHeader>
                <CardTitle>Users ({mockUsers.length})</CardTitle>
                <CardDescription>Token balances and usage for all users</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockUsers.map((userItem) => (
                    <Card key={userItem.id} className="p-4">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                        {/* User Information */}
                        <div className="lg:col-span-4 flex items-center space-x-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={userItem.avatar_url} />
                            <AvatarFallback>{userItem.full_name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                          </Avatar>
                          <div>
                            <h4 className="font-medium">{userItem.full_name}</h4>
                            <p className="text-sm text-muted-foreground">{userItem.email}</p>
                            {userItem.company && <p className="text-xs text-muted-foreground">{userItem.company}</p>}
                          </div>
                        </div>

                        {/* Token Balance */}
                        <div className="lg:col-span-3">
                          <div className="text-lg font-semibold text-primary">
                            {userItem.token_balance.toLocaleString()} tokens
                          </div>
                          <div className="text-sm text-muted-foreground">
                            (${(userItem.token_balance * 0.05).toFixed(2)})
                          </div>
                        </div>

                        {/* Monthly Usage */}
                        <div className="lg:col-span-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span>{userItem.monthly_usage}/{userItem.monthly_limit}</span>
                              <span>{Math.round((userItem.monthly_usage / userItem.monthly_limit) * 100)}%</span>
                            </div>
                            <Progress value={(userItem.monthly_usage / userItem.monthly_limit) * 100} className="h-2" />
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
                              setSelectedUser(userItem);
                              setAddTokensModal(true);
                            }}
                          >
                            <Plus className="w-4 h-4" />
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
                    Current balance: {selectedUser?.token_balance} tokens
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="tokens">Token Amount</Label>
                    <Input
                      id="tokens"
                      type="number"
                      placeholder="Enter token amount"
                      value={tokensToAdd}
                      onChange={(e) => setTokensToAdd(e.target.value)}
                    />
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
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex space-x-2">
                    <Button variant="outline" onClick={() => setAddTokensModal(false)}>
                      Cancel
                    </Button>
                    <Button onClick={() => {
                      if (tokensToAdd && reason) {
                        toast.success(`Added ${tokensToAdd} tokens to ${selectedUser?.full_name}`);
                        setAddTokensModal(false);
                        setTokensToAdd('');
                        setReason('');
                      }
                    }}>
                      Add Tokens
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
}