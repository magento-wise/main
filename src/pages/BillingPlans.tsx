import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Settings, DollarSign, Clock, Users, FileText, Plus, Edit, Trash2 } from 'lucide-react';

interface BillingPlan {
  id: string;
  name: string;
  price_usd: number;
  description: string;
  scan_frequency_minutes: number;
  max_channels: number;
  max_articles_per_month: number;
  max_users: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

const BillingPlans = () => {
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<BillingPlan | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    price_usd: 0,
    description: '',
    scan_frequency_minutes: 360,
    max_channels: 5,
    max_articles_per_month: 50,
    max_users: 1,
    active: true,
  });

  useEffect(() => {
    fetchPlans();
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

  const resetForm = () => {
    setFormData({
      name: '',
      price_usd: 0,
      description: '',
      scan_frequency_minutes: 360,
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
            Manage subscription plans and their features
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
                <Label htmlFor="scan_frequency">Scan Frequency (minutes)</Label>
                <Input
                  id="scan_frequency"
                  type="number"
                  min="1"
                  value={formData.scan_frequency_minutes}
                  onChange={(e) => setFormData({ ...formData, scan_frequency_minutes: parseInt(e.target.value) || 360 })}
                />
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
                      {formatFrequency(plan.scan_frequency_minutes)}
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
    </div>
  );
};

export default BillingPlans;