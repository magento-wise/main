import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Bot, 
  Settings, 
  Key, 
  Search, 
  RefreshCw, 
  Plus, 
  TestTube, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  Youtube,
  Mail,
  Brain,
  Zap,
  Shield,
  Activity
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import ConnectIntegrationModal from '@/components/settings/ConnectIntegrationModal';
import ApiKeyIntegrationTest from '@/components/ai-tools/ApiKeyIntegrationTest';
import DiagnosticQueries from '@/components/ai-tools/DiagnosticQueries';
import FallbackMonitoring from '@/components/ai-tools/FallbackMonitoring';
import RotationControlPanel from '@/components/ai-tools/RotationControlPanel';

interface ApiKeyWithValidation {
  id: string;
  api_provider: string;
  api_key: string;
  api_name: string | null;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
  usage_count: number;
  validation_status?: string;
  last_validated_at?: string;
  failure_count?: number;
  error_message?: string;
  response_time_ms?: number;
}

interface ServiceGroup {
  name: string;
  icon: any;
  description: string;
  keys: ApiKeyWithValidation[];
  healthyCount: number;
  totalCount: number;
  apiUrl?: string;
}

const SERVICE_GROUPS = {
  openai: {
    name: 'OpenAI Services',
    icon: Bot,
    description: 'ChatGPT and GPT models for content generation',
    providers: ['openai', 'chatgpt'],
    apiUrl: 'https://platform.openai.com/api-keys'
  },
  anthropic: {
    name: 'Anthropic Claude',
    icon: Brain,
    description: 'Claude AI for advanced content analysis',
    providers: ['anthropic', 'claude'],
    apiUrl: 'https://console.anthropic.com/'
  },
  youtube_personal: {
    name: 'YouTube API - Personal',
    icon: Youtube,
    description: 'YouTube Data API v3 for personal projects (10,000 quota/day)',
    providers: ['youtube_personal'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com'
  },
  youtube_business: {
    name: 'YouTube API - Business',
    icon: Youtube,
    description: 'YouTube Data API v3 for business use (higher quota)',
    providers: ['youtube_business'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com'
  },
  youtube_backup: {
    name: 'YouTube API - Backup',
    icon: Youtube,
    description: 'Backup YouTube Data API v3 keys for failover',
    providers: ['youtube_backup'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com'
  },
  youtube_premium: {
    name: 'YouTube API - Premium',
    icon: Youtube,
    description: 'High-quota YouTube Data API v3 for premium usage',
    providers: ['youtube_premium'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com'
  },
  email: {
    name: 'Email Services',
    icon: Mail,
    description: 'Email delivery and automation services',
    providers: ['resend', 'sendgrid', 'mailgun'],
    apiUrl: 'https://resend.com/api-keys'
  },
  other: {
    name: 'Other Services',
    icon: Zap,
    description: 'Additional AI and utility services',
    providers: ['eleven_labs', 'huggingface', 'perplexity', 'gemini', 'deepseek', 'xai'],
    apiUrl: 'https://docs.perplexity.ai/docs/getting-started'
  }
};

const AIToolAPIs = () => {
  const { user } = useAuth();
  const [apiKeys, setApiKeys] = useState<ApiKeyWithValidation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [showAddForm, setShowAddForm] = useState<Record<string, boolean>>({});
  const [newApiKeys, setNewApiKeys] = useState<Record<string, { provider: string; name: string; key: string }>>({});
  const [addingKey, setAddingKey] = useState<string | null>(null);

  // Load API keys with validation data
  useEffect(() => {
    if (user) {
      loadApiKeysWithValidation();
    }
  }, [user]);

  const loadApiKeysWithValidation = async () => {
    try {
      setLoading(true);
      
      // Load API keys from user_api_keys table
      const { data: userKeysData, error: keysError } = await supabase
        .from('user_api_keys')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (keysError) throw keysError;

      // Load YouTube API keys from platform_api_keys table
      const { data: youtubeKeysData, error: youtubeError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (youtubeError) throw youtubeError;

      // Transform YouTube API keys to match the user_api_keys format
      const transformedYouTubeKeys: ApiKeyWithValidation[] = youtubeKeysData?.map(key => ({
        id: key.id,
        user_id: user?.id || '',
        api_key: key.api_key,
        api_provider: 'youtube',
        api_name: 'YouTube Data API v3',
        is_active: key.status === 'active',
        created_at: key.created_at,
        updated_at: key.updated_at,
        last_used_at: key.last_used_at,
        usage_count: key.daily_quota_used || 0,
        validation_status: key.status === 'active' && key.error_count < 5 ? 'valid' : 'invalid',
        last_validated_at: key.last_used_at || key.created_at,
        failure_count: key.error_count,
        error_message: key.error_count > 0 ? `${key.error_count} API errors detected` : null,
        response_time_ms: undefined
      })) || [];

      // Load validation status for user API keys
      const { data: validationData, error: validationError } = await supabase
        .from('api_key_validations')
        .select('*')
        .eq('user_id', user?.id);

      if (validationError) throw validationError;

      // Merge validation data with user API keys
      const mergedUserKeys = userKeysData?.map(key => {
        const validation = validationData?.find(
          v => v.api_provider === key.api_provider && v.api_key_id === key.id
        );
        return {
          ...key,
          ...validation
        };
      }) || [];

      // Combine user API keys and YouTube API keys
      const allKeys = [...mergedUserKeys, ...transformedYouTubeKeys];
      setApiKeys(allKeys);
      
      // Set last sync time from most recent validation
      const allValidationTimes = [
        ...(validationData?.map(v => v.last_validated_at) || []),
        ...(transformedYouTubeKeys.map(k => k.last_validated_at) || [])
      ].filter(Boolean);
      
      if (allValidationTimes.length > 0) {
        const mostRecent = allValidationTimes.reduce((latest, current) => 
          new Date(current) > new Date(latest) ? current : latest
        );
        setLastSyncTime(mostRecent);
      }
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

  const runManualValidation = async () => {
    setRefreshing(true);
    try {
      const { data, error } = await supabase.functions.invoke('validate-api-keys', {
        body: { manual: true, userId: user?.id }
      });

      if (error) throw error;

      toast({
        title: "Validation Complete",
        description: `Validated ${data.summary?.totalKeys || 0} API keys`,
      });

      await loadApiKeysWithValidation();
      setLastSyncTime(new Date().toISOString());
    } catch (error) {
      console.error('Error running validation:', error);
      toast({
        title: "Validation Failed",
        description: "Could not validate API keys",
        variant: "destructive"
      });
    } finally {
      setRefreshing(false);
    }
  };

  const testApiKey = async (keyId: string, provider: string) => {
    setTestingKey(keyId);
    try {
      const { data, error } = await supabase.functions.invoke('test-api-key', {
        body: { keyId, provider }
      });

      if (error) throw error;

      toast({
        title: data.valid ? "Test Successful" : "Test Failed",
        description: data.message || `${provider} API key ${data.valid ? 'is working correctly' : 'failed validation'}`,
        variant: data.valid ? "default" : "destructive"
      });

      await loadApiKeysWithValidation();
    } catch (error) {
      console.error('Error testing API key:', error);
      toast({
        title: "Test Failed",
        description: "Could not test API key",
        variant: "destructive"
      });
    } finally {
      setTestingKey(null);
    }
  };

  const deleteApiKey = async (keyId: string) => {
    try {
      console.log('Attempting to delete API key:', keyId);
      
      const { data, error } = await supabase
        .from('user_api_keys')
        .delete()
        .eq('id', keyId)
        .eq('user_id', user?.id); // Add user_id check for better security

      console.log('Delete result:', { data, error });

      if (error) throw error;

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });

      // Force reload of the data
      await loadApiKeysWithValidation();
    } catch (error) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: "Failed to delete API key",
        variant: "destructive"
      });
    }
  };

  const bulkDeleteApiKeys = async () => {
    if (selectedKeys.size === 0) return;
    
    setDeleting(true);
    try {
      console.log('Attempting to delete API keys:', Array.from(selectedKeys));
      
      const { data, error } = await supabase
        .from('user_api_keys')
        .delete()
        .in('id', Array.from(selectedKeys))
        .eq('user_id', user?.id); // Add user_id check for better security

      console.log('Bulk delete result:', { data, error, selectedKeys: Array.from(selectedKeys) });

      if (error) throw error;

      toast({
        title: "Success",
        description: `Deleted ${selectedKeys.size} API key${selectedKeys.size > 1 ? 's' : ''} successfully`
      });

      setSelectedKeys(new Set());
      // Force reload of the data
      await loadApiKeysWithValidation();
    } catch (error) {
      console.error('Error deleting API keys:', error);
      toast({
        title: "Error",
        description: "Failed to delete API keys",
        variant: "destructive"
      });
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectKey = (keyId: string) => {
    setSelectedKeys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(keyId)) {
        newSet.delete(keyId);
      } else {
        newSet.add(keyId);
      }
      return newSet;
    });
  };

  const toggleSelectAllInGroup = (groupKeys: ApiKeyWithValidation[]) => {
    const groupKeyIds = groupKeys.map(key => key.id);
    const allSelected = groupKeyIds.every(id => selectedKeys.has(id));
    
    setSelectedKeys(prev => {
      const newSet = new Set(prev);
      if (allSelected) {
        // Deselect all in group
        groupKeyIds.forEach(id => newSet.delete(id));
      } else {
        // Select all in group
        groupKeyIds.forEach(id => newSet.add(id));
      }
      return newSet;
    });
  };

  const handleIntegrationAdded = async (integration: { name: string; type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'resend' | 'youtube'; apiKey: string }) => {
    if (!user) return;

    try {
      // First check if a key already exists for this provider
      const { data: existingKey } = await supabase
        .from('user_api_keys')
        .select('id')
        .eq('user_id', user.id)
        .eq('api_provider', integration.type)
        .eq('api_name', integration.name)
        .maybeSingle();

      if (existingKey) {
        // Update existing key instead of inserting
        const { error } = await supabase
          .from('user_api_keys')
          .update({
            api_key: integration.apiKey,
            is_active: true,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingKey.id);

        if (error) throw error;

        toast({
          title: "API Key Updated",
          description: `${integration.name} API key has been successfully updated and will be validated.`
        });
      } else {
        // Insert new key
        const { error } = await supabase
          .from('user_api_keys')
          .insert({
            user_id: user.id,
            api_provider: integration.type,
            api_key: integration.apiKey,
            api_name: integration.name,
            is_active: true
          });

        if (error) throw error;

        toast({
          title: "API Key Added",
          description: `${integration.name} API key has been successfully added and will be validated.`
        });
      }

      setIsConnectModalOpen(false);
      await loadApiKeysWithValidation();
    } catch (error: any) {
      console.error('Error adding API key:', error);
      
      let errorMessage = "There was an error adding your API key. Please try again.";
      
      // Handle specific error types
      if (error?.code === '23505') {
        errorMessage = `An API key for ${integration.name} already exists. Please delete the existing key first or use a different service name.`;
      } else if (error?.message?.includes('duplicate')) {
        errorMessage = `An API key for ${integration.name} already exists. Please delete the existing key first.`;
      }
      
      toast({
        title: "Failed to Add API Key",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const syncFromAuthorityRank = async () => {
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
        await loadApiKeysWithValidation();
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
    }
  };

  const toggleAddForm = (groupName: string) => {
    setShowAddForm(prev => ({ ...prev, [groupName]: !prev[groupName] }));
    if (!showAddForm[groupName]) {
      // Initialize form data when opening
      setNewApiKeys(prev => ({
        ...prev,
        [groupName]: { provider: '', name: '', key: '' }
      }));
    }
  };

  const handleAddFormChange = (groupName: string, field: string, value: string) => {
    setNewApiKeys(prev => ({
      ...prev,
      [groupName]: { ...prev[groupName], [field]: value }
    }));
  };

  const addApiKeyInline = async (groupName: string, groupProviders: string[]) => {
    const formData = newApiKeys[groupName];
    if (!formData || !formData.key.trim() || !user) return;

    setAddingKey(groupName);
    try {
      // Use the first provider in the group as default if none specified
      const provider = formData.provider || groupProviders[0];
      const name = formData.name || `${provider.charAt(0).toUpperCase()}${provider.slice(1)} Key`;

      // Check if a key already exists for this provider
      const { data: existingKey } = await supabase
        .from('user_api_keys')
        .select('id')
        .eq('user_id', user.id)
        .eq('api_provider', provider)
        .eq('api_name', name)
        .maybeSingle();

      if (existingKey) {
        // Update existing key
        const { error } = await supabase
          .from('user_api_keys')
          .update({
            api_key: formData.key,
            is_active: true,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingKey.id);

        if (error) throw error;

        toast({
          title: "API Key Updated",
          description: `${name} API key has been successfully updated and will be validated.`
        });
      } else {
        // Insert new key
        const { error } = await supabase
          .from('user_api_keys')
          .insert({
            user_id: user.id,
            api_provider: provider,
            api_key: formData.key,
            api_name: name,
            is_active: true
          });

        if (error) throw error;

        toast({
          title: "API Key Added",
          description: `${name} API key has been successfully added and will be validated.`
        });
      }

      // Reset form
      setShowAddForm(prev => ({ ...prev, [groupName]: false }));
      setNewApiKeys(prev => ({ ...prev, [groupName]: { provider: '', name: '', key: '' } }));
      await loadApiKeysWithValidation();
    } catch (error: any) {
      console.error('Error adding API key:', error);
      
      let errorMessage = "There was an error adding your API key. Please try again.";
      
      if (error?.code === '23505') {
        errorMessage = `An API key for this provider already exists. Please delete the existing key first.`;
      } else if (error?.message?.includes('duplicate')) {
        errorMessage = `An API key for this provider already exists. Please delete the existing key first.`;
      }
      
      toast({
        title: "Failed to Add API Key",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setAddingKey(null);
    }
  };

  const toggleApiKeyStatus = async (keyId: string, currentStatus: boolean) => {
    try {
      const newStatus = !currentStatus;
      
      // Check if this is a YouTube API key from platform_api_keys table
      const isYouTubeKey = apiKeys.find(key => 
        key.id === keyId && key.api_provider === 'youtube'
      );
      
      if (isYouTubeKey) {
        // Update platform_api_keys table for YouTube keys
        const { error } = await supabase
          .from('platform_api_keys')
          .update({ 
            status: newStatus ? 'active' : 'disabled',
            updated_at: new Date().toISOString()
          })
          .eq('id', keyId)
          .eq('provider', 'youtube');

        if (error) throw error;
      } else {
        // Update user_api_keys table for other keys
        const { error } = await supabase
          .from('user_api_keys')
          .update({ 
            is_active: newStatus,
            updated_at: new Date().toISOString()
          })
          .eq('id', keyId)
          .eq('user_id', user?.id);

        if (error) throw error;
      }

      toast({
        title: "Status Updated",
        description: `API key ${newStatus ? 'activated' : 'deactivated'} successfully`,
      });

      await loadApiKeysWithValidation();
    } catch (error) {
      console.error('Error toggling API key status:', error);
      toast({
        title: "Error",
        description: "Failed to update API key status",
        variant: "destructive"
      });
    }
  };

  const toggleKeyVisibility = (id: string) => {
    setShowKeys(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const maskApiKey = (key: string, show: boolean) => {
    if (show) return key;
    return key.substring(0, 8) + '•'.repeat(Math.max(0, key.length - 12)) + key.substring(key.length - 4);
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'valid':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'invalid':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'needs_attention':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusBadgeVariant = (status?: string) => {
    switch (status) {
      case 'valid': return 'default';
      case 'invalid': return 'destructive';
      case 'needs_attention': return 'secondary';
      default: return 'outline';
    }
  };

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'valid': return 'Active';
      case 'invalid': return 'Failed';
      case 'needs_attention': return 'Needs Attention';
      default: return 'Pending';
    }
  };

  const organizeApiKeysByGroups = (): ServiceGroup[] => {
    const filteredKeys = apiKeys.filter(key =>
      searchQuery === '' ||
      key.api_provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
      key.api_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return Object.entries(SERVICE_GROUPS).map(([groupKey, groupConfig]) => {
      const groupKeys = filteredKeys.filter(key =>
        groupConfig.providers.includes(key.api_provider.toLowerCase())
      );

      const healthyCount = groupKeys.filter(key => key.validation_status === 'valid').length;

      return {
        name: groupConfig.name,
        icon: groupConfig.icon,
        description: groupConfig.description,
        keys: groupKeys,
        healthyCount,
        totalCount: groupKeys.length,
        apiUrl: groupConfig.apiUrl
      };
    }); // Show all groups even if they have no keys
  };

  const serviceGroups = organizeApiKeysByGroups();
  const totalKeys = apiKeys.length;
  const activeKeys = apiKeys.filter(key => key.validation_status === 'valid').length;
  const failedKeys = apiKeys.filter(key => key.validation_status === 'invalid' || key.validation_status === 'needs_attention').length;

  if (loading) {
    return (
      <div 
        className="min-h-screen w-full" 
        style={{ background: 'linear-gradient(to bottom, #2B2B2B, #1A1A1A)' }}
      >
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin text-white mx-auto mb-4" />
            <p className="text-gray-300 font-medium">Loading API keys...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen w-full" 
      style={{ background: 'linear-gradient(to bottom, #2B2B2B, #1A1A1A)' }}
    >
      <div className="max-w-7xl mx-auto p-6 space-y-6">
       {/* Enhanced Header */}
       <Card className="bg-white/95 backdrop-blur-md border-white/10 shadow-xl">
         <CardContent className="p-6">
           <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">AI Tool APIs</h1>
                <p className="text-gray-600 font-medium">Manage your AI service API keys for content generation</p>
              </div>
              
               <div className="flex flex-wrap gap-3">
                {selectedKeys.size > 0 && (
                  <Button 
                    onClick={bulkDeleteApiKeys}
                    disabled={deleting}
                    variant="destructive"
                    className="bg-red-600 hover:bg-red-700 text-white font-semibold shadow-lg"
                  >
                    <Trash2 className={`w-4 h-4 mr-2 ${deleting ? 'animate-spin' : ''}`} />
                    Delete {selectedKeys.size} Selected
                  </Button>
                )}
                <Button 
                  onClick={runManualValidation}
                  disabled={refreshing}
                  variant="outline"
                  className="bg-white border-gray-300 hover:bg-gray-100 font-semibold"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                  {refreshing ? 'Syncing...' : 'Validate All'}
                </Button>
                <Button 
                  variant="outline"
                  onClick={syncFromAuthorityRank}
                  className="bg-white border-gray-300 hover:bg-gray-100 font-semibold"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Sync from Authority Rank
                </Button>
              </div>
          </div>
          
            {/* System Status Overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
             <Badge variant="outline" className="flex items-center gap-2 px-3 py-1 font-semibold">
               <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
               {activeKeys} Active
             </Badge>
             <Badge variant="outline" className="flex items-center gap-2 px-3 py-1 font-semibold">
               <div className="w-2 h-2 bg-red-500 rounded-full"></div>
               {failedKeys} Failed
             </Badge>
             <Badge variant="outline" className="flex items-center gap-2 px-3 py-1 font-semibold">
               <Activity className="w-3 h-3" />
               {totalKeys} Total Keys
             </Badge>
             <Badge variant="outline" className="flex items-center gap-2 px-3 py-1 font-semibold">
               <Clock className="w-3 h-3" />
               Last sync: {lastSyncTime ? new Date(lastSyncTime).toLocaleString() : 'Never'}
             </Badge>
           </div>
        </CardContent>
      </Card>

      {/* Search and Filters */}
      <Card className="bg-white/95 backdrop-blur-md border-white/10 shadow-xl">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" />
            <Input
              placeholder="Search API keys by provider or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-gray-50 border-gray-200 text-gray-900 font-medium"
            />
          </div>
        </CardContent>
      </Card>

      {/* Service Groups */}
      <div className="space-y-6">
        {serviceGroups.map((group) => (
           <Card key={group.name} className="bg-white/95 backdrop-blur-md border-white/10 shadow-xl">
             {/* Group Header */}
             <CardHeader className="border-b">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                 <div className="flex items-center gap-3">
                   {group.keys.length > 0 && (
                     <Checkbox
                       checked={group.keys.every(key => selectedKeys.has(key.id))}
                       onCheckedChange={() => toggleSelectAllInGroup(group.keys)}
                       className="flex-shrink-0"
                     />
                   )}
                   <group.icon className="w-6 h-6 text-blue-600" />
                   <div>
                     <h3 className="font-bold flex items-center gap-2 text-gray-900">
                       {group.name}
                       <Badge variant="outline" className="font-semibold">
                         {group.totalCount} keys
                       </Badge>
                       {selectedKeys.size > 0 && group.keys.some(key => selectedKeys.has(key.id)) && (
                         <Badge variant="secondary" className="font-semibold">
                           {group.keys.filter(key => selectedKeys.has(key.id)).length} selected
                         </Badge>
                       )}
                     </h3>
                     <p className="text-sm text-gray-600 font-medium">{group.description}</p>
                   </div>
                 </div>
                  <div className="flex gap-2">
                    {group.apiUrl && (
                      <Button
                        size="sm"
                        variant="secondary"
                        asChild
                        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md"
                      >
                        <a href={group.apiUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Get API Key
                        </a>
                      </Button>
                    )}
                     <Button
                       size="sm"
                       onClick={() => toggleAddForm(group.name)}
                       variant="outline"
                       className="bg-white border-gray-300 hover:bg-gray-100 font-semibold"
                     >
                       <Plus className="w-4 h-4 mr-1" />
                       {showAddForm[group.name] ? 'Cancel' : 'Add Key'}
                     </Button>
                    <Badge
                      variant={group.healthyCount === group.totalCount ? 'default' : 'destructive'}
                      className="font-bold"
                    >
                      {group.healthyCount === group.totalCount ? '✅ All Active' : '❌ Issues Detected'}
                    </Badge>
                  </div>
                </div>
             </CardHeader>

              {/* Inline Add API Key Form */}
              {showAddForm[group.name] && (
                <CardContent className="border-b bg-muted/20 p-4">
                  <div className="space-y-4">
                    {group.name.includes('YouTube API') ? (
                      // Simplified form for YouTube APIs - just API key needed
                      <div className="space-y-4">
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <h4 className="font-medium text-blue-900 mb-2">{group.name}</h4>
                          <p className="text-sm text-blue-700">{group.description}</p>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`key-${group.name}`} className="text-lg font-medium">
                            Enter Your YouTube Data API v3 Key
                          </Label>
                          <Input
                            id={`key-${group.name}`}
                            type="password"
                            placeholder="AIzaSy... (your YouTube Data API v3 key)"
                            value={newApiKeys[group.name]?.key || ''}
                            onChange={(e) => handleAddFormChange(group.name, 'key', e.target.value)}
                            className="text-lg py-3"
                          />
                          <p className="text-sm text-gray-600">
                            Get your API key from the <a href={group.apiUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Cloud Console</a>
                          </p>
                        </div>
                      </div>
                    ) : (
                      // Full form for other services
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`provider-${group.name}`}>Provider</Label>
                          <Input
                            id={`provider-${group.name}`}
                            placeholder={`e.g., ${Object.entries(SERVICE_GROUPS).find(([k, v]) => v.name === group.name)?.[1].providers[0] || 'openai'}`}
                            value={newApiKeys[group.name]?.provider || ''}
                            onChange={(e) => handleAddFormChange(group.name, 'provider', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`name-${group.name}`}>Name (Optional)</Label>
                          <Input
                            id={`name-${group.name}`}
                            placeholder="My API Key"
                            value={newApiKeys[group.name]?.name || ''}
                            onChange={(e) => handleAddFormChange(group.name, 'name', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`key-${group.name}`}>API Key</Label>
                          <Input
                            id={`key-${group.name}`}
                            type="password"
                            placeholder="Enter your API key"
                            value={newApiKeys[group.name]?.key || ''}
                            onChange={(e) => handleAddFormChange(group.name, 'key', e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <Button
                        onClick={() => addApiKeyInline(group.name, Object.entries(SERVICE_GROUPS).find(([k, v]) => v.name === group.name)?.[1].providers || [])}
                        disabled={!newApiKeys[group.name]?.key?.trim() || addingKey === group.name}
                        size="sm"
                        className={group.name.includes('YouTube API') ? 'bg-red-600 hover:bg-red-700 text-white px-6 py-2 text-lg' : ''}
                      >
                        {addingKey === group.name ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            Adding...
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4 mr-2" />
                            {group.name.includes('YouTube API') ? 'Add YouTube API Key' : 'Add API Key'}
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleAddForm(group.name)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              )}

             {/* API Keys List */}
             <CardContent className="p-0">
               {group.keys.map((apiKey) => (
                  <div key={apiKey.id} className="p-4 border-b last:border-b-0 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                     <div className="flex items-center gap-3 flex-1">
                       <Checkbox
                         checked={selectedKeys.has(apiKey.id)}
                         onCheckedChange={() => toggleSelectKey(apiKey.id)}
                         className="flex-shrink-0"
                       />
                       {getStatusIcon(apiKey.validation_status)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">
                            {apiKey.api_name || `${apiKey.api_provider.charAt(0).toUpperCase()}${apiKey.api_provider.slice(1)} Key`}
                          </span>
                          <Badge variant={getStatusBadgeVariant(apiKey.validation_status)}>
                            {getStatusText(apiKey.validation_status)}
                          </Badge>
                          {apiKey.failure_count && apiKey.failure_count > 0 && (
                            <Badge variant="destructive">
                              {apiKey.failure_count} failures
                            </Badge>
                          )}
                        </div>
                        
                         <div className="flex flex-wrap items-center gap-2 mb-2">
                           <code className="text-sm bg-muted px-2 py-1 rounded font-mono break-all">
                             {maskApiKey(apiKey.api_key, showKeys[apiKey.id])}
                           </code>
                           <Button
                             variant="ghost"
                             size="sm"
                             onClick={() => toggleKeyVisibility(apiKey.id)}
                             className="h-6 w-6 p-0 flex-shrink-0"
                           >
                             {showKeys[apiKey.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                           </Button>
                         </div>
                         
                         <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                          <span>Added: {new Date(apiKey.created_at).toLocaleDateString()}</span>
                          {apiKey.usage_count > 0 && (
                            <span>Used {apiKey.usage_count} times</span>
                          )}
                          {apiKey.last_used_at && (
                            <span>Last used: {new Date(apiKey.last_used_at).toLocaleDateString()}</span>
                          )}
                          {apiKey.response_time_ms && (
                            <span>Response time: {apiKey.response_time_ms}ms</span>
                          )}
                        </div>
                        
                        {apiKey.error_message && (
                          <div className="mt-2 text-xs text-destructive bg-destructive/10 px-2 py-1 rounded">
                            {apiKey.error_message}
                          </div>
                        )}
                      </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={apiKey.is_active}
                            onCheckedChange={() => toggleApiKeyStatus(apiKey.id, apiKey.is_active)}
                          />
                          <span className="text-sm text-gray-600">
                            {apiKey.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                    
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => testApiKey(apiKey.id, apiKey.api_provider)}
                            disabled={testingKey === apiKey.id}
                          >
                            <TestTube className={`w-4 h-4 ${testingKey === apiKey.id ? 'animate-spin' : ''}`} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteApiKey(apiKey.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {/* Show empty state for groups with no keys */}
                {group.keys.length === 0 && (
                  <div className="p-6 text-center text-muted-foreground">
                    <Key className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No API keys configured for this service</p>
                    <p className="text-xs mt-1">Click "Add" to get started</p>
                  </div>
                )}
              </CardContent>
            </Card>
        ))}
      </div>

      {/* Rotation Control Panel */}
      <RotationControlPanel />

      {/* Integration Test Component */}
      <ApiKeyIntegrationTest />

      {/* Diagnostic Queries */}
      <DiagnosticQueries />

      {/* Fallback Monitoring */}
      <FallbackMonitoring />

      {/* Connect Integration Modal */}
      <ConnectIntegrationModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
        onIntegrationAdded={handleIntegrationAdded}
        />
      </div>
    </div>
  );
};

export default AIToolAPIs;