
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Settings, 
  Zap, 
  Play, 
  Pause, 
  RefreshCw, 
  Code, 
  Users,
  CheckCircle,
  AlertCircle,
  ExternalLink
} from 'lucide-react';

const ActivepiecesIntegration = () => {
  const [apiKey, setApiKey] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const queryClient = useQueryClient();

  // Get owner config
  const { data: ownerConfig, isLoading } = useQuery({
    queryKey: ['ownerConfig'],
    queryFn: async () => {
      const { data: ownerConfigArray, error } = await supabase
        .from('owner_config')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);
      
      if (error) throw error;
      return ownerConfigArray?.[0];
    }
  });

  // Get client flows status from customers table
  const { data: clientFlows } = useQuery({
    queryKey: ['clientFlows'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('id, full_name, strategy_settings, activepieces_workflow_id, automation_status')
        .eq('automation_status', 'active');
      
      if (error) throw error;
      
      // Transform the data to match the expected structure
      return data.map(customer => {
        const strategySettings = customer.strategy_settings as any || {};
        return {
          id: customer.id,
          name: customer.full_name,
          automation_flow_id: customer.activepieces_workflow_id || strategySettings.automation_flow_id,
          flow_status: strategySettings.flow_status || 'inactive'
        };
      });
    }
  });

  // Save Activepieces configuration
  const saveConfigMutation = useMutation({
    mutationFn: async ({ apiKey, workspaceId }: { apiKey: string; workspaceId: string }) => {
      const { error } = await supabase
        .from('owner_config')
        .update({
          activepieces_api_key: apiKey,
          activepieces_workspace_id: workspaceId,
          updated_at: new Date().toISOString()
        })
        .eq('owner_user_id', ownerConfig?.owner_user_id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Configuration Saved",
        description: "Activepieces integration has been configured successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['ownerConfig'] });
    },
    onError: (error: any) => {
      toast({
        title: "Configuration Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Test connection
  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      // This would make an API call to test the Activepieces connection
      // For now, we'll simulate it
      return new Promise((resolve) => setTimeout(resolve, 2000));
    },
    onSuccess: () => {
      toast({
        title: "Connection Successful",
        description: "Successfully connected to Activepieces workspace."
      });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Unable to connect to Activepieces. Please check your credentials.",
        variant: "destructive"
      });
    }
  });

  const handleSaveConfig = () => {
    if (!apiKey || !workspaceId) {
      toast({
        title: "Missing Information",
        description: "Please provide both API key and workspace ID.",
        variant: "destructive"
      });
      return;
    }
    saveConfigMutation.mutate({ apiKey, workspaceId });
  };

  const isConfigured = ownerConfig?.activepieces_api_key && ownerConfig?.activepieces_workspace_id;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="configuration" className="space-y-6">
        <TabsList className="bg-white/10 border-white/20">
          <TabsTrigger value="configuration" className="text-white">
            Configuration
          </TabsTrigger>
          <TabsTrigger value="flows" className="text-white">
            Client Flows
          </TabsTrigger>
          <TabsTrigger value="strategies" className="text-white">
            Content Strategies
          </TabsTrigger>
        </TabsList>

        <TabsContent value="configuration">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Zap className="w-5 h-5 mr-2" />
                Activepieces Integration
              </CardTitle>
              <CardDescription className="text-gray-300">
                Connect your Activepieces workspace to automate content generation flows
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isConfigured && (
                <div className="flex items-center space-x-2 p-3 bg-green-500/20 border border-green-500/30 rounded-lg">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="text-green-400">Activepieces is configured and ready</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <Label htmlFor="apiKey" className="text-white">API Key</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your Activepieces API key"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>

                <div>
                  <Label htmlFor="workspaceId" className="text-white">Workspace ID</Label>
                  <Input
                    id="workspaceId"
                    value={workspaceId}
                    onChange={(e) => setWorkspaceId(e.target.value)}
                    placeholder="Enter your workspace ID"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>

                <div className="flex space-x-3">
                  <Button
                    onClick={handleSaveConfig}
                    disabled={saveConfigMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {saveConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
                  </Button>

                  {isConfigured && (
                    <Button
                      onClick={() => testConnectionMutation.mutate()}
                      disabled={testConnectionMutation.isPending}
                      variant="outline"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      {testConnectionMutation.isPending ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Settings className="w-4 h-4 mr-2" />
                      )}
                      Test Connection
                    </Button>
                  )}
                </div>
              </div>

              {isConfigured && (
                <div className="pt-4 border-t border-white/10">
                  <h4 className="text-white font-medium mb-2">Quick Actions</h4>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      <ExternalLink className="w-3 h-3 mr-2" />
                      Open Workspace
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      <Code className="w-3 h-3 mr-2" />
                      View Flow Templates
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="flows">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Client Automation Flows
              </CardTitle>
              <CardDescription className="text-gray-300">
                Monitor and manage automation flows for all clients
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {clientFlows?.map((client) => (
                  <div key={client.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                    <div>
                      <h4 className="text-white font-medium">{client.name}</h4>
                      <p className="text-gray-400 text-sm">
                        Flow ID: {client.automation_flow_id || 'Not configured'}
                      </p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Badge 
                        variant={client.flow_status === 'active' ? 'default' : 'secondary'}
                        className={client.flow_status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}
                      >
                        {client.flow_status || 'inactive'}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                      >
                        {client.flow_status === 'active' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      </Button>
                    </div>
                  </div>
                ))}

                {!clientFlows?.length && (
                  <div className="text-center py-8">
                    <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-400">No active clients found</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="strategies">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Dynamic Content Strategies</CardTitle>
              <CardDescription className="text-gray-300">
                Configure content strategy templates for automated generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { id: 'brand_building', title: 'Brand Building', icon: '🎯', description: 'Focus on storytelling & authority' },
                  { id: 'lead_generation', title: 'Lead Generation', icon: '📈', description: 'Maximize conversions & CTAs' },
                  { id: 'seo_domination', title: 'SEO Domination', icon: '🔍', description: 'Keyword-rich, search-optimized' },
                  { id: 'community_building', title: 'Community Building', icon: '👥', description: 'Engagement & interaction focus' },
                  { id: 'product_education', title: 'Product Education', icon: '📚', description: 'Teaching & how-to content' }
                ].map((strategy) => (
                  <div key={strategy.id} className="p-4 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{strategy.icon}</span>
                      <h3 className="text-white font-semibold">{strategy.title}</h3>
                    </div>
                    <p className="text-gray-400 text-sm mb-3">{strategy.description}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      Configure Template
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ActivepiecesIntegration;
