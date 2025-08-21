import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Users as UsersIcon, 
  User, 
  Mail, 
  Calendar, 
  CreditCard, 
  Search, 
  Filter, 
  RefreshCw, 
  Crown,
  Zap,
  TrendingUp,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  Edit,
  Trash2,
  Youtube,
  Loader2
} from 'lucide-react';

interface UserData {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  plan: string;
  plan_id: string | null;
  articles_per_month: number;
  youtube_channels_limit: number;
  current_period_start: string;
  current_period_end: string;
  articles_used_this_month: number;
  youtube_channels_used: number;
  last_login: string | null;
  is_active: boolean;
}

interface BillingPlan {
  id: string;
  name: string;
  price_usd: number;
  max_articles_per_month: number;
  max_channels: number;
  scan_frequency_minutes: number;
  active: boolean;
}

const Users = () => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [billingPlans, setBillingPlans] = useState<BillingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPlan, setFilterPlan] = useState('all');
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  useEffect(() => {
    loadUsersAndPlans();
  }, []);

  const loadUsersAndPlans = async () => {
    try {
      setLoading(true);
      setLastRefresh(new Date());
      
      // Load billing plans first
      const { data: plansData, error: plansError } = await supabase
        .from('billing_plans')
        .select('*')
        .order('price_usd', { ascending: true });

      if (plansError) {
        console.error('Error loading billing plans:', plansError);
        setBillingPlans([]);
      } else {
        setBillingPlans(plansData || []);
      }

      // Store plans data locally for immediate use
      const localBillingPlans = plansData || [];

      // Load users with their billing plan data
      const { data: usersData, error: usersError } = await supabase
        .from('customers')
        .select(`
          id,
          user_id,
          email,
          full_name,
          created_at,
          plan,
          plan_id
        `)
        .order('created_at', { ascending: false });

      if (usersError) {
        console.error('Error loading users:', usersError);
        throw usersError;
      }
      
      console.log('Loaded users data:', usersData);
      console.log('Number of users found:', usersData?.length || 0);
      console.log('Loaded billing plans:', localBillingPlans);
      
      if (!usersData || usersData.length === 0) {
        console.log('No users found in customers table');
        setUsers([]);
        return;
      }

      // Get usage data for each user
      const usersWithUsage = await Promise.all(
        (usersData || []).map(async (user) => {
          console.log('Processing user:', { id: user.id, user_id: user.user_id, email: user.email, plan_id: user.plan_id });
          
          // Use customer.id as the primary identifier since user_id might be null
          const userId = user.user_id || user.id;
          
          // Get articles count for current month using the correct user_id from customer record
          let articlesCount = 0;
          if (user.user_id) {
            try {
              // First try to get from articles table
              const currentMonth = new Date().toISOString().slice(0, 7);
              const { count, error: articlesError } = await supabase
                .from('articles')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.user_id)
                .gte('created_at', `${currentMonth}-01`)
                .lt('created_at', `${currentMonth}-32`);

              if (articlesError) {
                console.error('Error getting articles count for user:', user.user_id, articlesError);
                // Try alternative table name or structure
                try {
                  const { count: altCount, error: altError } = await supabase
                    .from('article_previews')
                    .select('*', { count: 'exact', head: true })
                    .eq('user_id', user.user_id)
                    .gte('created_at', `${currentMonth}-01`)
                    .lt('created_at', `${currentMonth}-32`);
                  
                  if (!altError) {
                    articlesCount = altCount || 0;
                  }
                } catch (altError) {
                  console.error('Alternative articles count failed:', altError);
                }
              } else {
                articlesCount = count || 0;
              }
            } catch (error) {
              console.error('Exception getting articles count for user:', user.user_id, error);
            }
          } else {
            console.warn('No user_id found for customer:', user.id, 'email:', user.email);
          }

          // Get YouTube channels count using the correct user_id from customer record
          let channelsCount = 0;
          if (user.user_id) {
            try {
              const { count, error: channelsError } = await supabase
                .from('youtube_channels')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.user_id);

              if (channelsError) {
                console.error('Error getting channels count for user:', user.user_id, channelsError);
              } else {
                channelsCount = count || 0;
              }
            } catch (error) {
              console.error('Exception getting channels count for user:', user.user_id, error);
            }
          } else {
            console.warn('No user_id found for customer:', user.id, 'email:', user.email);
          }

          // Get billing plan data for this user using local data
          const userBillingPlan = localBillingPlans.find(p => p.id === user.plan_id);
          console.log('User billing plan lookup:', { 
            userPlanId: user.plan_id, 
            foundPlan: userBillingPlan?.name, 
            maxChannels: userBillingPlan?.max_channels 
          });
          
          return {
            id: userId, // Use the resolved user ID
            email: user.email || 'Unknown',
            full_name: user.full_name || 'Unknown',
            created_at: user.created_at || new Date().toISOString(),
            plan: user.plan || 'free',
            plan_id: user.plan_id || null,
            articles_per_month: userBillingPlan?.max_articles_per_month || 0,
            youtube_channels_limit: userBillingPlan?.max_channels || 0,
            current_period_start: new Date().toISOString(),
            current_period_end: new Date().toISOString(),
            last_login: new Date().toISOString(),
            is_active: true,
            articles_used_this_month: articlesCount || 0,
            youtube_channels_used: channelsCount || 0
          };
        })
      );

      setUsers(usersWithUsage);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const updateUserPlan = async (userId: string, planId: string) => {
    try {
      // Try to find the plan in billing plans first
      let plan = billingPlans.find(p => p.id === planId);
      
      if (!plan) {
        // Fallback to hardcoded plan mapping
        const planMap: { [key: string]: { name: string; plan: string } } = {
          'free': { name: 'Free', plan: 'free' },
          'premium': { name: 'Premium', plan: 'premium' },
          'unlimited': { name: 'Unlimited', plan: 'unlimited' },
          'enterprise': { name: 'Enterprise', plan: 'enterprise' },
          'agency': { name: 'Agency', plan: 'agency' },
          'professional': { name: 'Professional', plan: 'professional' }
        };

        plan = planMap[planId];
        if (!plan) throw new Error('Plan not found');
      }

      console.log('Updating user plan:', { userId, planId, planName: (plan as any).name || (plan as any).plan });

      // Map plan name to valid enum values: 'free' | 'premium' | 'ltd'
      const planNameLower = ((plan as any).name || (plan as any).plan || '').toString().toLowerCase();
      let enumPlan: 'free' | 'premium' | 'ltd' = 'free';
      if (planNameLower.includes('unlimited') || planNameLower === 'ltd') {
        enumPlan = 'ltd';
      } else if (
        planNameLower.includes('premium') ||
        planNameLower.includes('pro') ||
        planNameLower.includes('professional') ||
        planNameLower.includes('agency') ||
        planNameLower.includes('enterprise') ||
        (typeof (plan as any).price_usd === 'number' && (plan as any).price_usd > 0)
      ) {
        enumPlan = 'premium';
      } else {
        enumPlan = 'free';
      }

      // Build update payload safely: only set plan_id if it's a real billing plan record
      const updatePayload: any = { plan: enumPlan };
      const isBillingPlanRecord = (plan as any)?.id && (plan as any)?.max_channels !== undefined;
      if (isBillingPlanRecord) {
        updatePayload.plan_id = planId;
      }

      const { error } = await supabase
        .from('customers')
        .update(updatePayload)
        .eq('user_id', userId); // Use user_id for updates

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      toast.success(`User plan updated to ${plan.name || plan.plan} successfully`);
      setEditingUser(null);
      setSelectedPlan('');
      
      // Force reload data to reflect changes
      await loadUsersAndPlans();
    } catch (error) {
      console.error('Error updating user plan:', error);
      toast.error(`Failed to update user plan: ${error.message}`);
    }
  };

  const createUnlimitedFreePlan = async () => {
    try {
      // Temporarily disabled due to schema issues
      toast.info('Billing plans feature temporarily disabled');
      // const { data, error } = await supabase
      //   .from('billing_plans')
      //   .insert({
      //     name: 'Unlimited Free',
      //     price_usd: 0.00,
      //     description: 'Unlimited free plan for testing purposes',
      //     max_articles_per_month: 999999,
      //     max_channels: 999999,
      //     scan_frequency_minutes: 60,
      //     max_users: 1,
      //     active: true
      //   })
      //   .select()
      //   .single();

      // if (error) throw error;

      // toast.success('Unlimited Free plan created successfully');
      // loadUsersAndPlans(); // Reload plans
    } catch (error) {
      console.error('Error creating unlimited plan:', error);
      toast.error('Failed to create unlimited plan');
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.full_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlan = filterPlan === 'all' || user.plan === filterPlan;
    return matchesSearch && matchesPlan;
  });

  const getPlanBadgeColor = (plan: string) => {
    switch (plan.toLowerCase()) {
      case 'unlimited':
      case 'unlimited admin':
        return 'destructive';
      case 'premium':
        return 'default';
      case 'enterprise':
        return 'outline';
      case 'agency':
        return 'secondary';
      case 'professional':
        return 'default';
      case 'free':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const getUsageColor = (used: number, limit: number) => {
    const percentage = (used / limit) * 100;
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-yellow-600';
    return 'text-green-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span className="text-white">Loading users...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
      <div className="w-full">
        {/* Header */}
        <div className="mb-8 lg:mb-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-white flex items-center gap-2">
                <UsersIcon className="h-8 w-8" />
                User Management
              </h1>
              <p className="text-base lg:text-lg text-gray-300">
                Manage all users and assign billing plans
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">
                Last updated: {lastRefresh.toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </span>
              <Button
                onClick={loadUsersAndPlans}
                variant="outline"
                size="sm"
                className="border-blue-500/30 text-blue-300 hover:bg-blue-500/20"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh Data
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Users</p>
                  <p className="text-2xl font-bold text-white">{users.length}</p>
                </div>
                <UsersIcon className="h-8 w-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Active Users</p>
                  <p className="text-2xl font-bold text-white">
                    {users.filter(u => u.is_active).length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Free Plan</p>
                  <p className="text-2xl font-bold text-white">
                    {users.filter(u => u.plan === 'free').length}
                  </p>
                </div>
                <FileText className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Paid Plans</p>
                  <p className="text-2xl font-bold text-white">
                    {users.filter(u => u.plan !== 'free').length}
                  </p>
                </div>
                <Crown className="h-8 w-8 text-yellow-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search users by email or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-slate-800/50 border-slate-700 text-white"
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <Select value={filterPlan} onValueChange={setFilterPlan}>
              <SelectTrigger className="w-48 bg-slate-800/50 border-slate-700">
                <SelectValue placeholder="Filter by plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plans</SelectItem>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
                <SelectItem value="professional">Professional</SelectItem>
                <SelectItem value="agency">Agency</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
                <SelectItem value="unlimited">Unlimited</SelectItem>
                <SelectItem value="unlimited admin">Unlimited Admin</SelectItem>
              </SelectContent>
            </Select>
            
            <Button onClick={loadUsersAndPlans} variant="outline">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Create Unlimited Free Plan Button */}
        <div className="mb-6">
          <Button 
            onClick={createUnlimitedFreePlan}
            className="bg-red-600 hover:bg-red-700"
          >
            <Crown className="h-4 w-4 mr-2" />
            Create Unlimited Free Plan (Testing)
          </Button>
        </div>

        {/* Users Table */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white">All Users</CardTitle>
                <CardDescription className="text-gray-400">
                  Manage user accounts and billing plans
                </CardDescription>
              </div>
              <Button
                onClick={loadUsersAndPlans}
                disabled={loading}
                variant="outline"
                size="sm"
                className="text-white border-white/20 hover:bg-white/10"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left p-3 text-gray-400 font-medium">User</th>
                    <th className="text-left p-3 text-gray-400 font-medium">Plan</th>
                    <th className="text-left p-3 text-gray-400 font-medium">Usage</th>
                    <th className="text-left p-3 text-gray-400 font-medium">Joined</th>
                    <th className="text-left p-3 text-gray-400 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                      <td className="p-3">
                        <div>
                          <p className="text-white font-medium">{user.full_name || 'No name'}</p>
                          <p className="text-gray-400 text-sm">{user.email}</p>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge variant={getPlanBadgeColor(user.plan)}>
                          {user.plan}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <FileText className="h-3 w-3 text-gray-400" />
                            <span className={`text-sm ${getUsageColor(user.articles_used_this_month, user.articles_per_month)}`}>
                              {user.articles_used_this_month}/{user.articles_per_month} articles
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Youtube className="h-3 w-3 text-gray-400" />
                            <span className={`text-sm ${getUsageColor(user.youtube_channels_used, user.youtube_channels_limit)}`}>
                              {user.youtube_channels_used}/{user.youtube_channels_limit} channels
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="text-sm text-gray-400">
                          {new Date(user.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {editingUser === user.id ? (
                            <div className="flex items-center gap-2">
                              <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                                <SelectTrigger className="w-32 bg-slate-700 border-slate-600">
                                  <SelectValue placeholder="Plan" />
                                </SelectTrigger>
                                <SelectContent>
                                  {billingPlans.length > 0 ? (
                                    billingPlans.map((plan) => (
                                      <SelectItem key={plan.id} value={plan.id}>
                                        {plan.name}
                                      </SelectItem>
                                    ))
                                  ) : (
                                    <>
                                      <SelectItem value="free">Free</SelectItem>
                                      <SelectItem value="premium">Premium</SelectItem>
                                      <SelectItem value="unlimited">Unlimited</SelectItem>
                                      <SelectItem value="enterprise">Enterprise</SelectItem>
                                      <SelectItem value="agency">Agency</SelectItem>
                                      <SelectItem value="professional">Professional</SelectItem>
                                    </>
                                  )}
                                </SelectContent>
                              </Select>
                              <Button 
                                size="sm" 
                                onClick={() => updateUserPlan(user.id, selectedPlan)}
                                disabled={!selectedPlan}
                              >
                                Save
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  setEditingUser(null);
                                  setSelectedPlan('');
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => setEditingUser(user.id)}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Change Plan
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Users; 