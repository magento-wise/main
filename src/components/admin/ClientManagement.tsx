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

// Type for strategy settings from migrated client data
interface StrategySettings {
  plan_tier?: string;
  monthly_article_limit?: number;
  tone?: string;
  language_level?: string;
  content_length?: string;
  posting_schedule_cron?: string;
  cta_link?: string;
  cta_text?: string;
  disallowed_topics?: string[];
  automation_flow_id?: string;
  webhook_url?: string;
  flow_status?: string;
  status?: string;
  [key: string]: any; // For other strategy settings
}

const ClientManagement = () => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [showStrategyModal, setShowStrategyModal] = useState(false);
  const [strategyClient, setStrategyClient] = useState(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch customers (migrated from clients) with security validation
  const { data: clients, isLoading } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => {
      // Validate owner access before fetching sensitive data
      const isOwner = await validateOwnerAccess();
      if (!isOwner) {
        throw new Error('Unauthorized access to client data');
      }

      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Log data access for audit purposes
      await logAuditAction(
        'CLIENT_DATA_ACCESS',
        'customers',
        undefined,
        undefined,
        { accessType: 'bulk_read', timestamp: new Date().toISOString() }
      );
      
      // Transform customer data to match client structure for display
      const transformedData = data.map(customer => {
        const strategySettings = customer.strategy_settings as StrategySettings || {};
        
        return {
          id: customer.id,
          name: customer.full_name,
          email: customer.email,
          plan_tier: strategySettings.plan_tier || 'Basic',
          status: strategySettings.status || 'active',
          wordpress_url: customer.wordpress_url,
          wordpress_username: customer.wordpress_username,
          created_at: customer.created_at,
          // Map other client fields from strategy_settings
          monthly_article_limit: strategySettings.monthly_article_limit,
          tone: strategySettings.tone,
          language_level: strategySettings.language_level,
          content_length: strategySettings.content_length,
          flow_status: strategySettings.flow_status
        };
      });
      
      return transformedData;
    }
  });

  // Get plan pricing
  const planPricing = {
    'Starter': { price: 49, articles: 4, scanFrequency: 'Daily' },
    'Basic': { price: 59, articles: 10, scanFrequency: 'Daily' },
    'Pro': { price: 69, articles: 30, scanFrequency: 'Every 6 hours' },
    'Scale': { price: 99, articles: 60, scanFrequency: 'Real-time' }
  };

  const getPlanBadgeColor = (plan) => {
    const colors = {
      'Starter': 'bg-gray-500/20 text-gray-400',
      'Basic': 'bg-blue-500/20 text-blue-400',
      'Pro': 'bg-purple-500/20 text-purple-400',
      'Scale': 'bg-green-500/20 text-green-400'
    };
    return colors[plan] || 'bg-gray-500/20 text-gray-400';
  };

  const handleEditClient = async (client) => {
    // Log client access attempt
    await logAuditAction(
      'CLIENT_EDIT_ATTEMPT',
      'customers',
      client.id,
      undefined,
      { clientName: client.name, timestamp: new Date().toISOString() }
    );
    
    setSelectedClient(client);
  };

  const handleDeleteClient = async (client) => {
    // Log deletion attempt
    await logAuditAction(
      'CLIENT_DELETE_ATTEMPT',
      'customers',
      client.id,
      { clientData: client },
      { timestamp: new Date().toISOString() }
    );
    
    toast({
      title: "Delete Client",
      description: "This action would require additional confirmation and audit logging.",
      variant: "destructive"
    });
  };

  const handleViewStrategy = async (client) => {
    // Log strategy access for audit
    await logAuditAction(
      'CLIENT_STRATEGY_VIEW',
      'customers',
      client.id,
      undefined,
      { clientName: client.name, timestamp: new Date().toISOString() }
    );
    
    setStrategyClient(client);
    setShowStrategyModal(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading clients...</div>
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
            <p className="text-yellow-400 font-medium">Data Migration Complete</p>
            <p className="text-yellow-300 text-sm">Client data has been migrated to the customers table with enhanced security</p>
          </div>
        </CardContent>
      </Card>

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Client Management</h2>
          <p className="text-gray-300">Manage client accounts and subscriptions (now using customers table)</p>
        </div>
        <Button
          onClick={() => setShowAddForm(true)}
          className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Client
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{clients?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Monthly Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              ${clients?.reduce((sum, client) => sum + (planPricing[client.plan_tier]?.price || 0), 0) || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Active Clients</CardTitle>
            <Users className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {clients?.filter(c => c.status === 'active').length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Clients Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Client List</CardTitle>
          <CardDescription className="text-gray-300">
            All registered clients from the migrated customers table with enhanced security
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Client</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Plan</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Scan Frequency</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Status</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">WordPress</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Created</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients?.map((client) => (
                  <tr key={client.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div>
                        <div className="text-white font-medium">{client.name}</div>
                        <div className="text-gray-400 text-sm">{client.email}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge className={getPlanBadgeColor(client.plan_tier)}>
                        {client.plan_tier}
                      </Badge>
                      <div className="text-gray-400 text-xs mt-1">
                        ${planPricing[client.plan_tier]?.price}/mo
                      </div>
                    </td>
                     <td className="py-3 px-4">
                       <div className="text-white text-sm">
                         {(client as any).strategy_settings?.scan_frequency || 'Every 6 hours'}
                       </div>
                      <div className="text-gray-400 text-xs">
                        YouTube monitoring
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge className={client.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>
                        {client.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-white text-sm">
                        {client.wordpress_url ? new URL(client.wordpress_url).hostname : 'Not configured'}
                      </div>
                      <div className="text-gray-400 text-xs">
                        {client.wordpress_username ? '••••••••' : 'No credentials'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-400 text-sm">
                      {new Date(client.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-blue-500/20 border-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                          onClick={() => handleViewStrategy(client)}
                        >
                          <MessageSquare className="w-3 h-3 mr-1" />
                          Strategy
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                          onClick={() => handleEditClient(client)}
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-red-500/20 border-red-500/20 text-red-400 hover:bg-red-500/30"
                          onClick={() => handleDeleteClient(client)}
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

      {/* Add Client Form Modal */}
      {showAddForm && (
        <AddClientForm
          onClose={() => setShowAddForm(false)}
          onSuccess={() => {
            setShowAddForm(false);
            queryClient.invalidateQueries({ queryKey: ['clients'] });
          }}
        />
      )}

      {/* Client Strategy Modal */}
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
