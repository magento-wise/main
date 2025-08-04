import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus, Key, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface UserApiKey {
  id: string;
  api_provider: string;
  api_key: string;
  api_name: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_used_at: string | null;
  usage_count: number;
  model_preference?: string;
  max_tokens?: number;
  temperature?: number;
}

const API_PROVIDERS = [
  { value: 'openai', label: 'OpenAI (ChatGPT)', description: 'For article generation and content enhancement' },
  { value: 'claude', label: 'Anthropic Claude', description: 'For content analysis and generation' },
  { value: 'youtube', label: 'YouTube Data API', description: 'For accessing YouTube channel data' },
  { value: 'eleven_labs', label: 'ElevenLabs', description: 'For text-to-speech generation' },
  { value: 'huggingface', label: 'Hugging Face', description: 'For AI model access' },
  { value: 'perplexity', label: 'Perplexity', description: 'For real-time web search and analysis' },
  { value: 'resend', label: 'Resend', description: 'For reliable email delivery and automation' }
];

export const UserApiKeysManager = () => {
  const { user } = useAuth();
  const [apiKeys, setApiKeys] = useState<UserApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  
  // Form state
  const [newProvider, setNewProvider] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [newApiName, setNewApiName] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (user) {
      loadApiKeys();
    }
  }, [user]);

  const loadApiKeys = async () => {
    try {
      // Load API keys from new separate tables
      const [openaiResult, googleResult, youtubeResult] = await Promise.all([
        supabase
          .from('openai_api_keys')
          .select('*')
          .eq('user_id', user?.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false }),
        supabase
          .from('google_api_keys')
          .select('*')
          .eq('user_id', user?.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false }),
        supabase
          .from('youtube_api_keys')
          .select('*')
          .eq('user_id', user?.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
      ]);

      if (openaiResult.error) throw openaiResult.error;
      if (googleResult.error) throw googleResult.error;
      if (youtubeResult.error) throw youtubeResult.error;
      
      // Transform data to match the expected interface
      const transformedData = [
        ...(openaiResult.data?.map(key => ({
          id: key.id,
          api_provider: 'openai',
          api_key: key.api_key,
          api_name: 'OpenAI GPT',
          is_active: key.status === 'active',
          created_at: key.created_at,
          updated_at: key.last_used_at || key.created_at,
          last_used_at: key.last_used_at,
          usage_count: key.daily_quota_used,
          model_preference: key.model_preference,
          max_tokens: 4000,
          temperature: 0.7
        })) || []),
        ...(googleResult.data?.map(key => ({
          id: key.id,
          api_provider: 'google',
          api_key: key.api_key,
          api_name: 'Google Gemini',
          is_active: key.status === 'active',
          created_at: key.created_at,
          updated_at: key.last_used_at || key.created_at,
          last_used_at: key.last_used_at,
          usage_count: key.daily_quota_used,
          model_preference: key.model_preference,
          max_tokens: 4000,
          temperature: 0.7
        })) || []),
        ...(youtubeResult.data?.map(key => ({
          id: key.id,
          api_provider: 'youtube',
          api_key: key.api_key,
          api_name: 'YouTube Data API',
          is_active: key.status === 'active',
          created_at: key.created_at,
          updated_at: key.last_used_at || key.created_at,
          last_used_at: key.last_used_at,
          usage_count: key.daily_quota_used
        })) || [])
      ];
      
      setApiKeys(transformedData);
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
    if (!newProvider || !newApiKey) return;
    
    setSaving(true);
    try {
      let tableName = '';
      let insertData: any = {
        user_id: user?.id,
        api_key: newApiKey,
        status: 'active'
      };

      // Determine which table to use based on provider
      switch (newProvider) {
        case 'openai':
          tableName = 'openai_api_keys';
          insertData.model_preference = 'gpt-4o-mini';
          insertData.daily_quota_limit = 10000;
          insertData.daily_quota_used = 0;
          break;
        case 'google':
        case 'gemini':
          tableName = 'google_api_keys';
          insertData.model_preference = 'gemini-pro';
          insertData.daily_quota_limit = 10000;
          insertData.daily_quota_used = 0;
          break;
        case 'youtube':
          tableName = 'youtube_api_keys';
          insertData.daily_quota_limit = 10000;
          insertData.daily_quota_used = 0;
          break;
        default:
          throw new Error(`Unsupported provider: ${newProvider}`);
      }

      const { error } = await supabase
        .from('youtube_api_keys')
        .insert(insertData);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key added successfully"
      });

      setIsAddModalOpen(false);
      setNewProvider('');
      setNewApiKey('');
      setNewApiName('');
      loadApiKeys();
    } catch (error: any) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: error.message.includes('duplicate') 
          ? "You already have an API key for this provider" 
          : "Failed to add API key",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApiKey = async (id: string) => {
    try {
      // Find the key to determine which table it's in
      const keyToDelete = apiKeys.find(key => key.id === id);
      if (!keyToDelete) {
        throw new Error('API key not found');
      }

      let tableName = '';
      switch (keyToDelete.api_provider) {
        case 'openai':
          tableName = 'openai_api_keys';
          break;
        case 'google':
          tableName = 'google_api_keys';
          break;
        case 'youtube':
          tableName = 'youtube_api_keys';
          break;
        default:
          throw new Error(`Unsupported provider: ${keyToDelete.api_provider}`);
      }

      const { error } = await supabase
        .from('youtube_api_keys')
        .update({ status: 'disabled' })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });

      loadApiKeys();
    } catch (error) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: "Failed to delete API key",
        variant: "destructive"
      });
    }
  };

  const handleSyncFromAuthorityRank = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-ai-tools', {
        body: { user_id: user?.id, automated: false }
      });

      if (error) throw error;

      if (data.success) {
        toast({
          title: "Sync Successful",
          description: `Synced ${data.tools_processed} tools from Authority Rank`
        });
        loadApiKeys(); // Refresh the list
      } else {
        throw new Error(data.error || 'Sync failed');
      }
    } catch (error: any) {
      console.error('Error syncing from Authority Rank:', error);
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync AI tools from Authority Rank",
        variant: "destructive"
      });
    } finally {
      setSyncing(false);
    }
  };

  const toggleKeyVisibility = (id: string) => {
    setShowKeys(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const maskApiKey = (key: string, show: boolean) => {
    if (show) return key;
    return key.substring(0, 8) + '•'.repeat(Math.max(0, key.length - 12)) + key.substring(key.length - 4);
  };

  const getProviderInfo = (provider: string) => {
    return API_PROVIDERS.find(p => p.value === provider) || { label: provider, description: '' };
  };

  if (loading) {
    return <div className="text-center py-8">Loading API keys...</div>;
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-card-foreground flex items-center gap-2">
              <Key className="w-5 h-5" />
              Your API Keys
            </CardTitle>
            <CardDescription>
              Manage your personal API keys for AI services. Use "Sync from Authority Rank" to automatically import your configured keys.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleSyncFromAuthorityRank}
              disabled={syncing}
              className="border-border"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync from Authority Rank'}
            </Button>
            
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground">
                <Plus className="w-4 h-4 mr-2" />
                Add API Key
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle className="text-card-foreground">Add New API Key</DialogTitle>
                <DialogDescription>
                  Add your personal API key for AI services. These will be used instead of system fallback keys.
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="provider">API Provider</Label>
                  <Select value={newProvider} onValueChange={setNewProvider}>
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Select API provider" />
                    </SelectTrigger>
                    <SelectContent className="bg-background border-border">
                      {API_PROVIDERS.map((provider) => (
                        <SelectItem key={provider.value} value={provider.value}>
                          <div>
                            <div className="font-medium">{provider.label}</div>
                            <div className="text-xs text-muted-foreground">{provider.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="api_name">Display Name (Optional)</Label>
                  <Input
                    id="api_name"
                    value={newApiName}
                    onChange={(e) => setNewApiName(e.target.value)}
                    placeholder="My API Key"
                    className="bg-background border-border"
                  />
                </div>
                
                <div>
                  <Label htmlFor="api_key">API Key</Label>
                  <Input
                    id="api_key"
                    type="password"
                    value={newApiKey}
                    onChange={(e) => setNewApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="bg-background border-border"
                  />
                </div>
              </div>
              
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  className="border-border"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddApiKey}
                  disabled={!newProvider || !newApiKey || saving}
                  className="bg-primary text-primary-foreground"
                >
                  {saving ? 'Adding...' : 'Add Key'}
                </Button>
              </DialogFooter>
            </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {apiKeys.length === 0 ? (
          <div className="text-center py-8">
            <Key className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-card-foreground mb-2">No API Keys Added</h3>
            <p className="text-muted-foreground mb-4">
              Add your personal API keys to use your own quotas and avoid system limits.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {apiKeys.map((apiKey) => {
              const providerInfo = getProviderInfo(apiKey.api_provider);
              const isVisible = showKeys[apiKey.id];
              
              return (
                <div key={apiKey.id} className="border border-border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-medium text-card-foreground">
                          {providerInfo.label}
                        </h4>
                        {apiKey.api_name && (
                          <Badge variant="outline" className="border-border">
                            {apiKey.api_name}
                          </Badge>
                        )}
                        <Badge 
                          variant={apiKey.is_active ? "default" : "secondary"}
                          className={apiKey.is_active ? "bg-green-600" : ""}
                        >
                          {apiKey.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                          {maskApiKey(apiKey.api_key, isVisible)}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleKeyVisibility(apiKey.id)}
                          className="h-6 w-6 p-0"
                        >
                          {isVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </Button>
                      </div>
                      
                      <div className="text-xs text-muted-foreground">
                        Added: {new Date(apiKey.created_at).toLocaleDateString()}
                        {apiKey.usage_count > 0 && (
                          <span className="ml-4">Used {apiKey.usage_count} times</span>
                        )}
                        {apiKey.last_used_at && (
                          <span className="ml-4">
                            Last used: {new Date(apiKey.last_used_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteApiKey(apiKey.id)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};