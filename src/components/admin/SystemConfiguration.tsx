
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { Settings, Key, Activity, AlertTriangle, Loader2 } from 'lucide-react';
import { validateOpenAIApiKey, validateAnthropicApiKey } from '@/utils/apiValidation';

const SystemConfiguration = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isValidatingKeys, setIsValidatingKeys] = useState(false);

  // Fetch owner configuration
  const { data: ownerConfig, isLoading } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  const [configData, setConfigData] = useState({
    activepieces_api_key: '',
    activepieces_workspace_id: '',
    claude_api_key: '',
    openai_api_key: '',
    system_status: 'active',
    global_settings: {}
  });

  React.useEffect(() => {
    if (ownerConfig) {
      setConfigData({
        activepieces_api_key: ownerConfig.activepieces_api_key || '',
        activepieces_workspace_id: ownerConfig.activepieces_workspace_id || '',
        claude_api_key: ownerConfig.claude_api_key || '',
        openai_api_key: ownerConfig.openai_api_key || '',
        system_status: ownerConfig.system_status || 'active',
        global_settings: ownerConfig.global_settings || {}
      });
    }
  }, [ownerConfig]);

  const updateConfigMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!user) throw new Error('User not authenticated');

      if (ownerConfig) {
        // Update existing config
        const { error } = await supabase
          .from('owner_config')
          .update(data)
          .eq('owner_user_id', user.id);
        if (error) throw error;
      } else {
        // Create new config
        const { error } = await supabase
          .from('owner_config')
          .insert({ ...data, owner_user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Configuration Updated",
        description: "System configuration has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['ownerConfig'] });
    },
    onError: (error: any) => {
      toast({
        title: "Configuration Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const validateApiKeys = async () => {
    setIsValidatingKeys(true);
    let hasErrors = false;

    try {
      // Validate OpenAI API key if provided
      if (configData.openai_api_key) {
        console.log('Validating OpenAI API key...');
        const isValidOpenAI = await validateOpenAIApiKey(configData.openai_api_key);
        if (!isValidOpenAI) {
          toast({
            title: "Invalid OpenAI API Key",
            description: "The provided OpenAI API key is not valid",
            variant: "destructive"
          });
          hasErrors = true;
        }
      }

      // Validate Claude API key if provided
      if (configData.claude_api_key) {
        console.log('Validating Claude API key...');
        const isValidClaude = await validateAnthropicApiKey(configData.claude_api_key);
        if (!isValidClaude) {
          toast({
            title: "Invalid Claude API Key",
            description: "The provided Claude API key is not valid",
            variant: "destructive"
          });
          hasErrors = true;
        }
      }

      if (!hasErrors) {
        toast({
          title: "Validation Successful",
          description: "All provided API keys are valid",
        });
      }
    } catch (error) {
      toast({
        title: "Validation Error",
        description: "Failed to validate API keys",
        variant: "destructive"
      });
    } finally {
      setIsValidatingKeys(false);
    }

    return !hasErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate API keys first if any are provided
      if (configData.openai_api_key || configData.claude_api_key) {
        const keysValid = await validateApiKeys();
        if (!keysValid) {
          return;
        }
      }

      await updateConfigMutation.mutateAsync({
        ...configData,
        updated_at: new Date().toISOString()
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setConfigData(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading configuration...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">System Configuration</h2>
        <p className="text-gray-300">Manage API keys and system settings</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* API Keys Section */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Key className="w-5 h-5 mr-2" />
              API Keys
            </CardTitle>
            <CardDescription className="text-gray-300">
              Configure external service API keys (will be validated before saving)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="activepieces_api_key" className="text-white">ActivePieces API Key</Label>
                <Input
                  id="activepieces_api_key"
                  type="password"
                  value={configData.activepieces_api_key}
                  onChange={(e) => handleInputChange('activepieces_api_key', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="Enter ActivePieces API key"
                />
              </div>
              <div>
                <Label htmlFor="activepieces_workspace_id" className="text-white">ActivePieces Workspace ID</Label>
                <Input
                  id="activepieces_workspace_id"
                  value={configData.activepieces_workspace_id}
                  onChange={(e) => handleInputChange('activepieces_workspace_id', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="Enter workspace ID"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="claude_api_key" className="text-white">Claude API Key</Label>
                <Input
                  id="claude_api_key"
                  type="password"
                  value={configData.claude_api_key}
                  onChange={(e) => handleInputChange('claude_api_key', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="sk-ant-..."
                />
                <p className="text-xs text-gray-400 mt-1">Will be validated before saving</p>
              </div>
              <div>
                <Label htmlFor="openai_api_key" className="text-white">OpenAI API Key</Label>
                <Input
                  id="openai_api_key"
                  type="password"
                  value={configData.openai_api_key}
                  onChange={(e) => handleInputChange('openai_api_key', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="sk-..."
                />
                <p className="text-xs text-gray-400 mt-1">Will be validated before saving</p>
              </div>
            </div>

            {(configData.openai_api_key || configData.claude_api_key) && (
              <Button
                type="button"
                onClick={validateApiKeys}
                disabled={isValidatingKeys}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                {isValidatingKeys ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Validating API Keys...
                  </>
                ) : (
                  'Validate API Keys'
                )}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* System Controls */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              System Controls
            </CardTitle>
            <CardDescription className="text-gray-300">
              Master system controls and status
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
              <div>
                <div className="text-white font-medium">System Status</div>
                <div className="text-gray-400 text-sm">Enable or disable the entire automation system</div>
              </div>
              <Switch
                checked={configData.system_status === 'active'}
                onCheckedChange={(checked) => 
                  handleInputChange('system_status', checked ? 'active' : 'inactive')
                }
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-white/5 border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-green-400" />
                    <span className="text-white text-sm">Content Engine</span>
                  </div>
                  <div className="text-green-400 text-xs mt-1">Active</div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-blue-400" />
                    <span className="text-white text-sm">WordPress API</span>
                  </div>
                  <div className="text-blue-400 text-xs mt-1">Connected</div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-purple-400" />
                    <span className="text-white text-sm">ActivePieces</span>
                  </div>
                  <div className="text-purple-400 text-xs mt-1">Synced</div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Emergency Controls */}
        <Card className="bg-red-500/10 border-red-500/20">
          <CardHeader>
            <CardTitle className="text-red-400 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Emergency Controls
            </CardTitle>
            <CardDescription className="text-red-300">
              Use these controls only in emergency situations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex space-x-4">
              <Button
                type="button"
                variant="outline"
                className="bg-red-500/20 border-red-500/20 text-red-400 hover:bg-red-500/30"
              >
                Pause All Automations
              </Button>
              <Button
                type="button"
                variant="outline"
                className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30"
              >
                Clear Content Queue
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSubmitting || isValidatingKeys}
            className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Configuration"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SystemConfiguration;
