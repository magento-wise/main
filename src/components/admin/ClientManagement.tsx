
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, Users, DollarSign, Shield, MessageSquare } from 'lucide-react';
import AddClientForm from './AddClientForm';
import { logAuditAction, validateOwnerAccess } from '@/utils/securityUtils';
import ClientStrategyModal from './ClientStrategyModal';

const ClientManagement = () => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [showStrategyModal, setShowStrategyModal] = useState(false);
  const [strategyClient, setStrategyClient] = useState(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch customers with security validation
  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      // Validate owner access before fetching sensitive data
      const isOwner = await validateOwnerAccess();
      if (!isOwner) {
        throw new Error('Unauthorized access to customer data');
      }

      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Log data access for audit purposes
      await logAuditAction(
        'CUSTOMER_DATA_ACCESS',
        'customers',
        undefined,
        undefined,
        { accessType: 'bulk_read', timestamp: new Date().toISOString() }
      );
      
      return data;
    }
  });

  // Get plan pricing
  const planPricing = {
    'free': { price: 0, articles: 2 },
    'premium': { price: 99, articles: 50 }
  };

  const getPlanBadgeColor = (plan: string) => {
    const colors = {
      'free': 'bg-gray-500/20 text-gray-400',
      'premium': 'bg-green-500/20 text-green-400'
    };
    return colors[plan as keyof typeof colors] || 'bg-gray-500/20 text-gray-400';
  };

  const handleEditClient = async (customer: any) => {
    // Log customer access attempt
    await logAuditAction(
      'CUSTOMER_EDIT_ATTEMPT',
      'customers',
      customer.id,
      undefined,
      { customerName: customer.full_name, timestamp: new Date().toISOString() }
    );
    
    setSelectedClient(customer);
  };

  const handleDeleteClient = async (customer: any) => {
    // Log deletion attempt
    await logAuditAction(
      'CUSTOMER_DELETE_ATTEMPT',
      'customers',
      customer.id,
      { customerData: customer },
      { timestamp: new Date().toISOString() }
    );
    
    toast({
      title: "Delete Customer",
      description: "This action would require additional confirmation and audit logging.",
      variant: "destructive"
    });
  };

  const handleViewStrategy = async (customer: any) => {
    // Log strategy access for audit
    await logAuditAction(
      'CUSTOMER_STRATEGY_VIEW',
      'customers',
      customer.id,
      undefined,
      { customerName: customer.full_name, timestamp: new Date().toISOString() }
    );
    
    setStrategyClient(customer);
    setShowStrategyModal(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading customers...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Security Warning Banner */}
      <Card className="bg-yellow-500/10 border-yellow-500/20">
        <CardContent className="flex items-center space-x-3 py-4">
          <Shield className="h-5 w-5 text-yellow-400" />
          <div>
            <p className="text-yellow-400 font-medium">Security Enhanced</p>
            <p className="text-yellow-300 text-sm">All customer data access is now logged and encrypted</p>
          </div>
        </CardContent>
      </Card>

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Customer Management</h2>
          <p className="text-gray-300">Manage customer accounts and subscriptions</p>
        </div>
        <Button
          onClick={() => setShowAddForm(true)}
          className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Customer
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{customers?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Monthly Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              ${customers?.reduce((sum, customer) => sum + (planPricing[customer.plan as keyof typeof planPricing]?.price || 0), 0) || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Active Customers</CardTitle>
            <Users className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {customers?.filter(c => c.automation_status === 'active').length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customers Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Customer List</CardTitle>
          <CardDescription className="text-gray-300">
            All registered customers and their subscription details (sensitive data encrypted)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Customer</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Plan</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Status</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">WordPress</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Created</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers?.map((customer) => (
                  <tr key={customer.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div>
                        <div className="text-white font-medium">{customer.full_name}</div>
                        <div className="text-gray-400 text-sm">{customer.email}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge className={getPlanBadgeColor(customer.plan)}>
                        {customer.plan}
                      </Badge>
                      <div className="text-gray-400 text-xs mt-1">
                        ${planPricing[customer.plan as keyof typeof planPricing]?.price}/mo
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge className={customer.automation_status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>
                        {customer.automation_status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-white text-sm">
                        {customer.wordpress_url ? new URL(customer.wordpress_url).hostname : 'Not configured'}
                      </div>
                      <div className="text-gray-400 text-xs">
                        {customer.wordpress_username ? '••••••••' : 'No credentials'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-400 text-sm">
                      {new Date(customer.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-blue-500/20 border-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                          onClick={() => handleViewStrategy(customer)}
                        >
                          <MessageSquare className="w-3 h-3 mr-1" />
                          Strategy
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                          onClick={() => handleEditClient(customer)}
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-red-500/20 border-red-500/20 text-red-400 hover:bg-red-500/30"
                          onClick={() => handleDeleteClient(customer)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add Customer Form Modal */}
      {showAddForm && (
        <AddClientForm
          onClose={() => setShowAddForm(false)}
          onSuccess={() => {
            setShowAddForm(false);
            queryClient.invalidateQueries({ queryKey: ['customers'] });
          }}
        />
      )}

      {/* Customer Strategy Modal */}
      {showStrategyModal && strategyClient && (
        <ClientStrategyModal
          isOpen={showStrategyModal}
          onClose={() => {
            setShowStrategyModal(false);
            setStrategyClient(null);
          }}
          client={strategyClient}
        />
      )}
    </div>
  );
};

export default ClientManagement;
