import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Settings, DollarSign, Clock, Users, FileText, Plus, Edit, Trash2, User, Eye, CheckCircle, AlertCircle } from 'lucide-react';

interface BillingPlan {
  id: string;
  name: string;
  price_usd: number;
  description: string;
  scan_frequency_minutes: number;
  scan_frequency: string;
  max_channels: number;
  max_articles_per_month: number;
  max_users: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

interface UserPlanData {
  user_id: string;
  email: string;
  full_name: string;
  plan_id: string;
  plan_name: string;
  max_channels: number;
  max_articles_per_month: number;
  scan_frequency_minutes: number;
  scan_frequency: string;
  current_channels: number;
  current_articles_this_month: number;
  created_at: string;
}

const BillingPlans = () => {
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [userPlans, setUserPlans] = useState<UserPlanData[]>([]);
  const [loading, setLoading] = useState(true);
  const [userPlansLoading, setUserPlansLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<BillingPlan | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    price_usd: 0,
    description: '',
    scan_frequency_minutes: 360,
    scan_frequency: 'Every 6 hours',
    max_channels: 5,
    max_articles_per_month: 50,
    max_users: 1,
    active: true,
  });

  const scanFrequencyOptions = [
    { label: 'Real-time', value: 'Real-time', minutes: 5 },
    { label: 'Every 30 minutes', value: 'Every 30 minutes', minutes: 30 },
    { label: 'Every hour', value: 'Every hour', minutes: 60 },
    { label: 'Every 6 hours', value: 'Every 6 hours', minutes: 360 },
    { label: 'Every 12 hours', value: 'Every 12 hours', minutes: 720 },
    { label: 'Daily', value: 'Daily', minutes: 1440 },
  ];

  useEffect(() => {
    fetchPlans();
    fetchUserPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('billing_plans')
        .select('*')
        .order('price_usd');

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch billing plans',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPlans = async () => {
    try {
      setUserPlansLoading(true);
      
      // Get all customers with their plan information
      const { data: customers, error: customersError } = await supabase
        .from('customers')
        .select(`
          user_id,
          email,
          full_name,
          plan_id,
          created_at,
          billing_plans (
            name,
            max_channels,
            max_articles_per_month,
            scan_frequency_minutes
          )
        `)
        .order('created_at', { ascending: false });

      if (customersError) throw customersError;

      // Get current usage for each user
      const userPlansData: UserPlanData[] = [];
      
      for (const customer of customers || []) {
        // Get current channels count
        const { count: channelsCount } = await supabase
          .from('youtube_channels')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', customer.user_id)
          .eq('active_status', true);

        // Get current month articles count
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const { count: articlesCount } = await supabase
          .from('articles')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', customer.user_id)
          .gte('created_at', startOfMonth.toISOString());

        const planData = customer.billing_plans;
        
        userPlansData.push({
          user_id: customer.user_id,
          email: customer.email || 'No email',
          full_name: customer.full_name || 'Unknown',
          plan_id: customer.plan_id || '',
          plan_name: planData?.name || 'Free',
          max_channels: planData?.max_channels || 2,
          max_articles_per_month: planData?.max_articles_per_month || 10,
          scan_frequency_minutes: planData?.scan_frequency_minutes || 720,
          current_channels: channelsCount || 0,
          current_articles_this_month: articlesCount || 0,
          created_at: customer.created_at
        });
      }

      setUserPlans(userPlansData);
    } catch (error) {
      console.error('Error fetching user plans:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch user plan data',
        variant: 'destructive',
      });
    } finally {
      setUserPlansLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      price_usd: 0,
      description: '',
      scan_frequency_minutes: 360,
      scan_frequency: 'Every 6 hours',
      max_channels: 5,
      max_articles_per_month: 50,
      max_users: 1,
      active: true,
    });
    setEditingPlan(null);
  };

  const handleSave = async () => {
    try {
      if (editingPlan) {
        // Update existing plan
        const { error } = await supabase
          .from('billing_plans')
          .update(formData)
          .eq('id', editingPlan.id);

        if (error) throw error;
        toast({ title: 'Success', description: 'Plan updated successfully' });
      } else {
        // Create new plan
        const { error } = await supabase
          .from('billing_plans')
          .insert([formData]);

        if (error) throw error;
        toast({ title: 'Success', description: 'Plan created successfully' });
      }

      fetchPlans();
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error saving plan:', error);
      toast({
        title: 'Error',
        description: 'Failed to save plan',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (plan: BillingPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      price_usd: plan.price_usd,
      description: plan.description || '',
      scan_frequency_minutes: plan.scan_frequency_minutes,
      scan_frequency: plan.scan_frequency || 'Every 6 hours',
      max_channels: plan.max_channels,
      max_articles_per_month: plan.max_articles_per_month,
      max_users: plan.max_users,
      active: plan.active,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (planId: string) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    try {
      const { error } = await supabase
        .from('billing_plans')
        .delete()
        .eq('id', planId);

      if (error) throw error;
      toast({ title: 'Success', description: 'Plan deleted successfully' });
      fetchPlans();
    } catch (error) {
      console.error('Error deleting plan:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete plan',
        variant: 'destructive',
      });
    }
  };

  const formatFrequency = (minutes: number) => {
    if (minutes >= 1440) return `${Math.floor(minutes / 1440)} days`;
    if (minutes >= 60) return `${Math.floor(minutes / 60)} hours`;
    return `${minutes} minutes`;
  };

  const getUsageStatus = (current: number, limit: number) => {
    const percentage = (current / limit) * 100;
    if (percentage >= 100) return { status: 'exceeded', color: 'text-red-600', bg: 'bg-red-100' };
    if (percentage >= 80) return { status: 'warning', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    return { status: 'normal', color: 'text-green-600', bg: 'bg-green-100' };
  };

  const getPlanStatusIcon = (current: number, limit: number) => {
    const percentage = (current / limit) * 100;
    if (percentage >= 100) return <AlertCircle className="w-4 h-4 text-red-500" />;
    if (percentage >= 80) return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    return <CheckCircle className="w-4 h-4 text-green-500" />;
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Billing Plans</h1>
          <p className="text-muted-foreground">
            Manage subscription plans and user limitations
          </p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
              New Plan
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingPlan ? 'Edit Plan' : 'Create New Plan'}
              </DialogTitle>
              <DialogDescription>
                {editingPlan 
                  ? 'Modify the billing plan settings and limits.'
                  : 'Create a new billing plan with custom pricing and feature limits.'
                }
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Plan Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Pro, Enterprise"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="price">Price (USD)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price_usd}
                  onChange={(e) => setFormData({ ...formData, price_usd: parseFloat(e.target.value) || 0 })}
                />
              </div>

              <div className="col-span-2 space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Plan description..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="scan_frequency">Scan Frequency</Label>
                <Select
                  value={formData.scan_frequency}
                  onValueChange={(value) => {
                    const option = scanFrequencyOptions.find(opt => opt.value === value);
                    setFormData({ 
                      ...formData, 
                      scan_frequency: value,
                      scan_frequency_minutes: option?.minutes || 360
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select scan frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    {scanFrequencyOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_channels">Max Channels</Label>
                <Input
                  id="max_channels"
                  type="number"
                  min="1"
                  value={formData.max_channels}
                  onChange={(e) => setFormData({ ...formData, max_channels: parseInt(e.target.value) || 5 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_articles">Max Articles/Month</Label>
                <Input
                  id="max_articles"
                  type="number"
                  min="1"
                  value={formData.max_articles_per_month}
                  onChange={(e) => setFormData({ ...formData, max_articles_per_month: parseInt(e.target.value) || 50 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_users">Max Users</Label>
                <Input
                  id="max_users"
                  type="number"
                  min="1"
                  value={formData.max_users}
                  onChange={(e) => setFormData({ ...formData, max_users: parseInt(e.target.value) || 1 })}
                />
              </div>

              <div className="col-span-2 flex items-center space-x-2">
                <Switch
                  id="active"
                  checked={formData.active}
                  onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                />
                <Label htmlFor="active">Active</Label>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>
                {editingPlan ? 'Update' : 'Create'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabs for Plans and User Data */}
      <Tabs defaultValue="plans" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="plans" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Billing Plans
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            User Plan Details
          </TabsTrigger>
        </TabsList>

        <TabsContent value="plans" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                All Billing Plans
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plan</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Scan Frequency</TableHead>
                    <TableHead>Limits</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plans.map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{plan.name}</div>
                          {plan.description && (
                            <div className="text-sm text-muted-foreground">
                              {plan.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <DollarSign className="w-4 h-4 mr-1" />
                          {plan.price_usd.toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {plan.scan_frequency || formatFrequency(plan.scan_frequency_minutes)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center text-sm">
                            <Users className="w-3 h-3 mr-1" />
                            {plan.max_channels} channels
                          </div>
                          <div className="flex items-center text-sm">
                            <FileText className="w-3 h-3 mr-1" />
                            {plan.max_articles_per_month} articles/mo
                          </div>
                          <div className="flex items-center text-sm">
                            <Users className="w-3 h-3 mr-1" />
                            {plan.max_users} users
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={plan.active ? 'default' : 'secondary'}>
                          {plan.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(plan)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(plan.id)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                User Plan Details
              </CardTitle>
              <CardDescription>
                View each user's current plan and usage limitations
              </CardDescription>
            </CardHeader>
            <CardContent>
              {userPlansLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  <span className="ml-2">Loading user plan data...</span>
                </div>
              ) : userPlans.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No user plan data available
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Channels Usage</TableHead>
                      <TableHead>Articles Usage</TableHead>
                      <TableHead>Scan Frequency</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userPlans.map((userPlan) => {
                      const channelsStatus = getUsageStatus(userPlan.current_channels, userPlan.max_channels);
                      const articlesStatus = getUsageStatus(userPlan.current_articles_this_month, userPlan.max_articles_per_month);
                      
                      return (
                        <TableRow key={userPlan.user_id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{userPlan.full_name}</div>
                              <div className="text-sm text-muted-foreground">
                                {userPlan.email}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {userPlan.plan_name}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getPlanStatusIcon(userPlan.current_channels, userPlan.max_channels)}
                              <span className={`text-sm ${channelsStatus.color}`}>
                                {userPlan.current_channels} / {userPlan.max_channels}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getPlanStatusIcon(userPlan.current_articles_this_month, userPlan.max_articles_per_month)}
                              <span className={`text-sm ${articlesStatus.color}`}>
                                {userPlan.current_articles_this_month} / {userPlan.max_articles_per_month}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Clock className="w-3 h-3 mr-1" />
                              <span className="text-sm">
                                {formatFrequency(userPlan.scan_frequency_minutes)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {(channelsStatus.status === 'exceeded' || articlesStatus.status === 'exceeded') && (
                                <Badge variant="destructive" className="text-xs">
                                  Limit Exceeded
                                </Badge>
                              )}
                              {(channelsStatus.status === 'warning' || articlesStatus.status === 'warning') && (
                                <Badge variant="secondary" className="text-xs">
                                  Near Limit
                                </Badge>
                              )}
                              {(channelsStatus.status === 'normal' && articlesStatus.status === 'normal') && (
                                <Badge variant="default" className="text-xs">
                                  Normal
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BillingPlans;