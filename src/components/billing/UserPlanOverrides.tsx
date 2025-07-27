import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Users, Plus, Edit, Trash2, Search } from 'lucide-react';

interface Customer {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  plan_id: string | null;
  plan_name?: string;
}

interface BillingPlan {
  id: string;
  name: string;
  price_usd: number;
  scan_frequency_minutes: number;
  max_channels: number;
  max_articles_per_month: number;
}

interface UserOverride {
  id: string;
  user_id: string;
  plan_id: string;
  articles_per_month_override: number | null;
  max_channels_override: number | null;
  scan_frequency_override: number | null;
  customer_name: string;
  plan_name: string;
  customer_email: string;
}

const UserPlanOverrides = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [overrides, setOverrides] = useState<UserOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOverride, setEditingOverride] = useState<UserOverride | null>(null);

  const [formData, setFormData] = useState({
    user_id: '',
    plan_id: '',
    articles_per_month_override: '',
    max_channels_override: '',
    scan_frequency_override: '',
  });

  useEffect(() => {
    Promise.all([
      fetchCustomers(),
      fetchPlans(),
      fetchOverrides(),
    ]).finally(() => setLoading(false));
  }, []);

  const fetchCustomers = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select(`
          id,
          user_id,
          full_name,
          email,
          plan_id,
          billing_plans (name)
        `)
        .order('full_name');

      if (error) throw error;

      const customersWithPlan = data?.map(customer => ({
        ...customer,
        plan_name: customer.billing_plans?.name || 'No Plan'
      })) || [];

      setCustomers(customersWithPlan);
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch customers',
        variant: 'destructive',
      });
    }
  };

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('billing_plans')
        .select('*')
        .eq('active', true)
        .order('price_usd');

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
    }
  };

  const fetchOverrides = async () => {
    try {
      const { data, error } = await supabase
        .from('user_plan_overrides')
        .select(`
          *,
          billing_plans!user_plan_overrides_plan_id_fkey (name)
        `);

      if (error) throw error;

      // Get customer data separately since we can't directly join through auth.users
      const overridesWithCustomers = await Promise.all((data || []).map(async (override) => {
        const { data: customerData } = await supabase
          .from('customers')
          .select('full_name, email')
          .eq('user_id', override.user_id)
          .single();

        return {
          ...override,
          customer_name: customerData?.full_name || 'Unknown Customer',
          customer_email: customerData?.email || 'Unknown Email',
          plan_name: (override.billing_plans as any)?.name || 'Unknown Plan',
        };
      }));

      setOverrides(overridesWithCustomers);
    } catch (error) {
      console.error('Error fetching overrides:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      user_id: '',
      plan_id: '',
      articles_per_month_override: '',
      max_channels_override: '',
      scan_frequency_override: '',
    });
    setEditingOverride(null);
  };

  const handleSave = async () => {
    if (!formData.user_id || !formData.plan_id) {
      toast({
        title: 'Error',
        description: 'Please select both user and plan',
        variant: 'destructive',
      });
      return;
    }

    try {
      const overrideData = {
        user_id: formData.user_id,
        plan_id: formData.plan_id,
        articles_per_month_override: formData.articles_per_month_override 
          ? parseInt(formData.articles_per_month_override) : null,
        max_channels_override: formData.max_channels_override 
          ? parseInt(formData.max_channels_override) : null,
        scan_frequency_override: formData.scan_frequency_override 
          ? parseInt(formData.scan_frequency_override) : null,
      };

      if (editingOverride) {
        const { error } = await supabase
          .from('user_plan_overrides')
          .update(overrideData)
          .eq('id', editingOverride.id);

        if (error) throw error;
        toast({ title: 'Success', description: 'Override updated successfully' });
      } else {
        const { error } = await supabase
          .from('user_plan_overrides')
          .insert([overrideData]);

        if (error) throw error;
        toast({ title: 'Success', description: 'Override created successfully' });
      }

      fetchOverrides();
      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      console.error('Error saving override:', error);
      
      if (error.code === '23505') {
        toast({
          title: 'Error',
          description: 'Override for this user and plan already exists',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error',
          description: 'Failed to save override',
          variant: 'destructive',
        });
      }
    }
  };

  const handleEdit = (override: UserOverride) => {
    setEditingOverride(override);
    setFormData({
      user_id: override.user_id,
      plan_id: override.plan_id,
      articles_per_month_override: override.articles_per_month_override?.toString() || '',
      max_channels_override: override.max_channels_override?.toString() || '',
      scan_frequency_override: override.scan_frequency_override?.toString() || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (overrideId: string) => {
    if (!confirm('Are you sure you want to delete this override?')) return;

    try {
      const { error } = await supabase
        .from('user_plan_overrides')
        .delete()
        .eq('id', overrideId);

      if (error) throw error;
      toast({ title: 'Success', description: 'Override deleted successfully' });
      fetchOverrides();
    } catch (error) {
      console.error('Error deleting override:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete override',
        variant: 'destructive',
      });
    }
  };

  const formatFrequency = (minutes: number | null) => {
    if (!minutes) return 'No override';
    if (minutes >= 1440) return `${Math.floor(minutes / 1440)} days`;
    if (minutes >= 60) return `${Math.floor(minutes / 60)} hours`;
    return `${minutes} minutes`;
  };

  const filteredCustomers = customers.filter(customer =>
    customer.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <Users className="w-6 h-6 mr-2" />
            User Plan Overrides
          </h2>
          <p className="text-muted-foreground">
            Customize plan limits for specific users
          </p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
              New Override
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingOverride ? 'Edit Override' : 'Create User Override'}
              </DialogTitle>
              <DialogDescription>
                {editingOverride 
                  ? 'Modify the billing override settings for this customer.'
                  : 'Create a custom billing override for a specific customer to modify their plan limits.'
                }
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select
                  value={formData.user_id}
                  onValueChange={(value) => setFormData({ ...formData, user_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    <div className="p-2">
                      <Input
                        placeholder="Search customers..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="mb-2"
                      />
                    </div>
                    {filteredCustomers.map((customer) => (
                      <SelectItem key={customer.user_id} value={customer.user_id}>
                        {customer.full_name} ({customer.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Base Plan</Label>
                <Select
                  value={formData.plan_id}
                  onValueChange={(value) => setFormData({ ...formData, plan_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} (${plan.price_usd}/month)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Articles/Month Override</Label>
                <Input
                  type="number"
                  placeholder="Leave empty for no override"
                  value={formData.articles_per_month_override}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    articles_per_month_override: e.target.value 
                  })}
                />
              </div>

              <div className="space-y-2">
                <Label>Max Channels Override</Label>
                <Input
                  type="number"
                  placeholder="Leave empty for no override"
                  value={formData.max_channels_override}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    max_channels_override: e.target.value 
                  })}
                />
              </div>

              <div className="col-span-2 space-y-2">
                <Label>Scan Frequency Override (minutes)</Label>
                <Input
                  type="number"
                  placeholder="Leave empty for no override"
                  value={formData.scan_frequency_override}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    scan_frequency_override: e.target.value 
                  })}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>
                {editingOverride ? 'Update' : 'Create'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Overrides</CardTitle>
        </CardHeader>
        <CardContent>
          {overrides.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No user overrides configured
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Base Plan</TableHead>
                  <TableHead>Articles Override</TableHead>
                  <TableHead>Channels Override</TableHead>
                  <TableHead>Scan Frequency Override</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overrides.map((override) => (
                  <TableRow key={override.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{override.customer_name}</div>
                        <div className="text-sm text-muted-foreground">
                          {override.customer_email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{override.plan_name}</Badge>
                    </TableCell>
                    <TableCell>
                      {override.articles_per_month_override || 'No override'}
                    </TableCell>
                    <TableCell>
                      {override.max_channels_override || 'No override'}
                    </TableCell>
                    <TableCell>
                      {formatFrequency(override.scan_frequency_override)}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(override)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(override.id)}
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
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserPlanOverrides;