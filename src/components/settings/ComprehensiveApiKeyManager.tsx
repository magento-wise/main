import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trash2, 
  Plus, 
  Key, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  Brain,
  Youtube,
  Zap,
  Settings,
  Activity,
  TestTube
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface ApiKeyData {
  id: string;
  api_key: string;
  status: 'active' | 'inactive' | 'error';
  created_at: string;
  last_used_at?: string;
  daily_quota_used?: number;
  daily_quota_limit?: number;
  model_preference?: string;
  user_id: string;
}

interface ProviderInfo {
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  color: string;
  table: string;
  fields: string[];
}

const PROVIDERS: Record<string, ProviderInfo> = {
  openai: {
    name: 'OpenAI GPT',
    description: 'For article generation and content enhancement',
    icon: Brain,
    color: 'text-green-400',
    table: 'openai_api_keys',
    fields: ['api_key', 'model_preference', 'daily_quota_limit']
  },
  google: {
    name: 'Google AI',
    description: 'For content generation and analysis',
    icon: Zap,
    color: 'text-blue-400',
    table: 'google_api_keys',
    fields: ['api_key', 'model_preference', 'daily_quota_limit']
  },
  youtube: {
    name: 'YouTube Data API',
    description: 'For accessing YouTube channel data',
    icon: Youtube,
    color: 'text-red-400',
    table: 'youtube_api_keys',
    fields: ['api_key', 'daily_quota_limit']
  }
};

export const ComprehensiveApiKeyManager = () => {
  const { user } = useAuth();
  const [apiKeys, setApiKeys] = useState<Record<string, ApiKeyData[]>>({});
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [testingKey, setTestingKey] = useState<string | null>(null);
  
  // Form state
  const [newProvider, setNewProvider] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [newModelPreference, setNewModelPreference] = useState('');
  const [newDailyQuota, setNewDailyQuota] = useState('1000');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      loadAllApiKeys();
    }
  }, [user]);

  const loadAllApiKeys = async () => {
    try {
      setLoading(true);
      
      const results = await Promise.all(
        Object.entries(PROVIDERS).map(async ([provider, info]) => {
          const { data, error } = await supabase
            .from(info.table)
            .select('*')
            .eq('user_id', user?.id)
            .order('created_at', { ascending: false });
          
          if (error) {
            console.error(`Error loading ${provider} keys:`, error);
            return [provider, []];
          }
          
          return [provider, data || []];
        })
      );

      const keysData: Record<string, ApiKeyData[]> = {};
      results.forEach(([provider, data]) => {
        keysData[provider] = data as ApiKeyData[];
      });

      setApiKeys(keysData);
    } catch (error) {
      console.error('Error loading API keys:', error);
      toast({
        title: "Error",
        description: "Failed to load API keys",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddApiKey = async () => {
    if (!newProvider || !newApiKey) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      setSaving(true);
      const providerInfo = PROVIDERS[newProvider];
      
      const insertData: any = {
        user_id: user?.id,
        api_key: newApiKey,
        status: 'active',
        daily_quota_limit: parseInt(newDailyQuota) || 1000,
        daily_quota_used: 0
      };

      if (newModelPreference) {
        insertData.model_preference = newModelPreference;
      }

      const { data, error } = await supabase
        .from(providerInfo.table)
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Success",
        description: `${providerInfo.name} API key added successfully`,
      });

      // Reset form
      setNewProvider('');
      setNewApiKey('');
      setNewModelPreference('');
      setNewDailyQuota('1000');
      setIsAddModalOpen(false);

      // Reload keys
      await loadAllApiKeys();
    } catch (error) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: "Failed to add API key",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApiKey = async (provider: string, keyId: string) => {
    try {
      const providerInfo = PROVIDERS[provider];
      
      const { error } = await supabase
        .from(providerInfo.table)
        .delete()
        .eq('id', keyId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key deleted successfully",
      });

      await loadAllApiKeys();
    } catch (error) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: "Failed to delete API key",
        variant: "destructive"
      });
    }
  };

  const handleTestApiKey = async (provider: string, keyId: string) => {
    try {
      setTestingKey(keyId);
      
      // Call the appropriate test function based on provider
      const { data, error } = await supabase.functions.invoke('test-api-key', {
        body: { provider, key_id: keyId }
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: `${PROVIDERS[provider].name} API key is working correctly`,
      });
    } catch (error) {
      console.error('Error testing API key:', error);
      toast({
        title: "Error",
        description: "API key test failed",
        variant: "destructive"
      });
    } finally {
      setTestingKey(null);
    }
  };

  const toggleKeyVisibility = (keyId: string) => {
    setShowKeys(prev => ({
      ...prev,
      [keyId]: !prev[keyId]
    }));
  };

  const maskApiKey = (key: string, show: boolean) => {
    if (show) return key;
    return key.substring(0, 8) + '...' + key.substring(key.length - 4);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/20 text-green-300 border-green-500/40';
      case 'error':
        return 'bg-red-500/20 text-red-300 border-red-500/40';
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/40';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-3 text-lg text-gray-400">Loading API keys...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">API Key Management</h2>
          <p className="text-gray-400">Manage your API keys for different services</p>
        </div>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Add API Key
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-800 border-zinc-700">
            <DialogHeader>
              <DialogTitle className="text-white">Add New API Key</DialogTitle>
              <DialogDescription className="text-gray-400">
                Add a new API key for any of the supported services
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="provider" className="text-white">Provider</Label>
                <Select value={newProvider} onValueChange={setNewProvider}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select provider" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PROVIDERS).map(([key, provider]) => (
                      <SelectItem key={key} value={key}>
                        <div className="flex items-center">
                          <provider.icon className="w-4 h-4 mr-2" />
                          {provider.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="apiKey" className="text-white">API Key</Label>
                <Input
                  id="apiKey"
                  type="password"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  placeholder="Enter your API key"
                  className="bg-zinc-700 border-zinc-600 text-white"
                />
              </div>

              {newProvider && PROVIDERS[newProvider]?.fields.includes('model_preference') && (
                <div>
                  <Label htmlFor="model" className="text-white">Model Preference</Label>
                  <Input
                    id="model"
                    value={newModelPreference}
                    onChange={(e) => setNewModelPreference(e.target.value)}
                    placeholder="e.g., gpt-4, claude-3-sonnet"
                    className="bg-zinc-700 border-zinc-600 text-white"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="quota" className="text-white">Daily Quota Limit</Label>
                <Input
                  id="quota"
                  type="number"
                  value={newDailyQuota}
                  onChange={(e) => setNewDailyQuota(e.target.value)}
                  placeholder="1000"
                  className="bg-zinc-700 border-zinc-600 text-white"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddApiKey} disabled={saving}>
                {saving ? 'Adding...' : 'Add API Key'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* API Keys by Provider */}
      <Tabs defaultValue={Object.keys(PROVIDERS)[0]} className="space-y-4">
        <TabsList className="bg-white/10 border-white/20">
          {Object.entries(PROVIDERS).map(([key, provider]) => {
            const IconComponent = provider.icon;
            return (
              <TabsTrigger key={key} value={key} className="text-white data-[state=active]:bg-white/20">
                <IconComponent className="w-4 h-4 mr-2" />
                {provider.name}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {Object.entries(PROVIDERS).map(([providerKey, provider]) => {
          const IconComponent = provider.icon;
          const keys = apiKeys[providerKey] || [];
          
          return (
            <TabsContent key={providerKey} value={providerKey} className="space-y-4">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg bg-white/10`}>
                      <IconComponent className={`w-6 h-6 ${provider.color}`} />
                    </div>
                    <div>
                      <CardTitle className="text-white">{provider.name}</CardTitle>
                      <CardDescription className="text-gray-400">{provider.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {keys.length === 0 ? (
                    <div className="text-center py-8">
                      <Key className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                      <p className="text-gray-400 mb-4">No API keys configured</p>
                      <Button 
                        onClick={() => {
                          setNewProvider(providerKey);
                          setIsAddModalOpen(true);
                        }}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add {provider.name} Key
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {keys.map((key) => (
                        <div key={key.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                          <div className="flex items-center space-x-4">
                            {getStatusIcon(key.status)}
                            <div>
                              <p className="text-white font-medium">
                                {maskApiKey(key.api_key, showKeys[key.id] || false)}
                              </p>
                              <p className="text-gray-400 text-sm">
                                Created: {new Date(key.created_at).toLocaleDateString()}
                                {key.last_used_at && ` • Last used: ${new Date(key.last_used_at).toLocaleDateString()}`}
                              </p>
                              {key.daily_quota_used !== undefined && (
                                <p className="text-gray-400 text-sm">
                                  Usage: {key.daily_quota_used} / {key.daily_quota_limit || '∞'}
                                </p>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className={getStatusColor(key.status)}>
                              {key.status}
                            </Badge>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleKeyVisibility(key.id)}
                            >
                              {showKeys[key.id] ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleTestApiKey(providerKey, key.id)}
                              disabled={testingKey === key.id}
                            >
                              {testingKey === key.id ? (
                                <RefreshCw className="w-4 h-4 animate-spin" />
                              ) : (
                                <TestTube className="w-4 h-4" />
                              )}
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteApiKey(providerKey, key.id)}
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}; 