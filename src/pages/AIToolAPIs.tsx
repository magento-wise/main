import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Bot, 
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
  Copy,
  RotateCcw,
  Save,
  X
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
import ApiRotationAutomationDashboard from '@/components/ai-tools/ApiRotationAutomationDashboard';
import YouTubeApiRotationToggle from '@/components/ai-tools/YouTubeApiRotationToggle';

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
  colorTheme?: {
    border: string;
    background: string;
    icon: string;
    accent: string;
  };
}

const SERVICE_GROUPS = {
  openai: {
    name: 'OpenAI Services',
    icon: Bot,
    description: 'ChatGPT and GPT models for content generation',
    providers: ['openai', 'chatgpt'],
    apiUrl: 'https://platform.openai.com/api-keys',
    colorTheme: {
      border: 'border-cyan-500/30',
      background: 'bg-cyan-500/5',
      icon: 'text-cyan-400',
      accent: 'text-cyan-400'
    }
  },
  anthropic: {
    name: 'Anthropic Claude',
    icon: Brain,
    description: 'Claude AI for advanced content analysis',
    providers: ['anthropic', 'claude'],
    apiUrl: 'https://console.anthropic.com/',
    colorTheme: {
      border: 'border-purple-500/30',
      background: 'bg-purple-500/5',
      icon: 'text-purple-400',
      accent: 'text-purple-400'
    }
  },
  youtube_personal: {
    name: 'YouTube API - Personal',
    icon: Youtube,
    description: 'YouTube Data API v3 for personal projects (10,000 quota/day)',
    providers: ['youtube_personal'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com',
    colorTheme: {
      border: 'border-red-500/30',
      background: 'bg-red-500/5',
      icon: 'text-red-400',
      accent: 'text-red-400'
    }
  },
  youtube_business: {
    name: 'YouTube API - Business',
    icon: Youtube,
    description: 'YouTube Data API v3 for business use (higher quota)',
    providers: ['youtube_business'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com',
    colorTheme: {
      border: 'border-red-500/30',
      background: 'bg-red-500/5',
      icon: 'text-red-400',
      accent: 'text-red-400'
    }
  },
  youtube_backup: {
    name: 'YouTube API - Backup',
    icon: Youtube,
    description: 'Backup YouTube Data API v3 keys for failover',
    providers: ['youtube_backup'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com',
    colorTheme: {
      border: 'border-red-500/30',
      background: 'bg-red-500/5',
      icon: 'text-red-400',
      accent: 'text-red-400'
    }
  },
  youtube_premium: {
    name: 'YouTube API - Premium',
    icon: Youtube,
    description: 'High-quota YouTube Data API v3 for premium usage',
    providers: ['youtube_premium'],
    apiUrl: 'https://console.developers.google.com/apis/library/youtube.googleapis.com',
    colorTheme: {
      border: 'border-red-500/30',
      background: 'bg-red-500/5',
      icon: 'text-red-400',
      accent: 'text-red-400'
    }
  },
  email: {
    name: 'Email Services',
    icon: Mail,
    description: 'Email delivery and automation services',
    providers: ['resend', 'sendgrid', 'mailgun'],
    apiUrl: 'https://resend.com/api-keys',
    colorTheme: {
      border: 'border-green-500/30',
      background: 'bg-green-500/5',
      icon: 'text-green-400',
      accent: 'text-green-400'
    }
  },
  other: {
    name: 'Other Services',
    icon: Zap,
    description: 'Additional AI and utility services',
    providers: ['eleven_labs', 'huggingface', 'perplexity', 'gemini', 'deepseek', 'xai'],
    apiUrl: 'https://docs.perplexity.ai/docs/getting-started',
    colorTheme: {
      border: 'border-orange-500/30',
      background: 'bg-orange-500/5',
      icon: 'text-orange-400',
      accent: 'text-orange-400'
    }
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

  const deleteApiKey = async (keyId: string) => {
    try {
      // Check if this is a YouTube API key (any YouTube provider type)
      const isYouTubeKey = apiKeys.find(key => 
        key.id === keyId && (
          key.api_provider === 'youtube' || 
          key.api_provider.startsWith('youtube_')
        )
      );
      
      if (isYouTubeKey) {
        // Delete from platform_api_keys table for YouTube keys
        const { error } = await supabase
          .from('platform_api_keys')
          .delete()
          .eq('id', keyId)
          .eq('provider', 'youtube');

        if (error) throw error;
      } else {
        // Delete from user_api_keys table for other keys
        const { error } = await supabase
          .from('user_api_keys')
          .delete()
          .eq('id', keyId)
          .eq('user_id', user?.id);

        if (error) throw error;
      }

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });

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

  const toggleApiKeyStatus = async (keyId: string, currentStatus: boolean) => {
    try {
      const newStatus = !currentStatus;
      
      // Check if this is a YouTube API key (any YouTube provider type)
      const isYouTubeKey = apiKeys.find(key => 
        key.id === keyId && (
          key.api_provider === 'youtube' || 
          key.api_provider.startsWith('youtube_')
        )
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

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied",
        description: "API key copied to clipboard"
      });
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy to clipboard",
        variant: "destructive"
      });
    }
  };

  const handleIntegrationAdded = async (integration: { name: string; type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'resend' | 'youtube'; apiKey: string }) => {
    if (!user) return;

    try {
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
        description: `${integration.name} API key has been successfully added.`
      });

      setIsConnectModalOpen(false);
      await loadApiKeysWithValidation();
    } catch (error: any) {
      console.error('Error adding API key:', error);
      toast({
        title: "Failed to Add API Key",
        description: "There was an error adding your API key.",
        variant: "destructive"
      });
    }
  };

  // Add YouTube API key specifically to platform_api_keys table
  const addYouTubeApiKey = async (groupName: string) => {
    if (!user) return;
    
    const keyData = newApiKeys[groupName];
    if (!keyData || !keyData.key.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid API key",
        variant: "destructive"
      });
      return;
    }

    try {
      setAddingKey(groupName);
      
      // Validate YouTube API key format
      if (!keyData.key.startsWith('AIza') || keyData.key.length < 35) {
        toast({
          title: "Invalid API Key",
          description: "YouTube API keys should start with 'AIza' and be at least 35 characters long",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: keyData.key,
          status: 'active',
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          error_count: 0,
          priority: 5,
          notes: keyData.name || 'Added via AI Tools interface',
          source_module: 'AI Tools'
        });

      if (error) throw error;

      toast({
        title: "YouTube API Key Added",
        description: `YouTube API key has been successfully added and activated.`
      });

      // Reset form
      setNewApiKeys(prev => ({ ...prev, [groupName]: { provider: 'youtube', name: '', key: '' } }));
      setShowAddForm(prev => ({ ...prev, [groupName]: false }));
      
      await loadApiKeysWithValidation();
    } catch (error: any) {
      console.error('Error adding YouTube API key:', error);
      toast({
        title: "Failed to Add YouTube API Key",
        description: error.message || "There was an error adding your YouTube API key.",
        variant: "destructive"
      });
    } finally {
      setAddingKey(null);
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
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'invalid':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'needs_attention':
        return <AlertTriangle className="w-4 h-4 text-orange-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'valid': return 'text-green-400';
      case 'invalid': return 'text-red-400';
      case 'needs_attention': return 'text-orange-400';
      default: return 'text-gray-500';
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
        apiUrl: groupConfig.apiUrl,
        colorTheme: groupConfig.colorTheme
      };
    });
  };

  const serviceGroups = organizeApiKeysByGroups();
  const totalKeys = apiKeys.length;
  const activeKeys = apiKeys.filter(key => key.validation_status === 'valid').length;
  const failedKeys = apiKeys.filter(key => key.validation_status === 'invalid' || key.validation_status === 'needs_attention').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-zinc-800 to-zinc-900 text-white">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin text-white mx-auto mb-4" />
            <p className="text-gray-300">Loading API keys...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-800 to-zinc-900 text-white">
      <div className="w-full max-w-6xl mx-auto p-4 lg:px-6 xl:px-8">
        {/* Header */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-white mb-2">AI Tool APIs</h1>
          <p className="text-gray-300 mb-4">Manage your AI service API keys for content generation</p>
          
          {/* Top buttons */}
          <div className="flex gap-2 mb-4">
            <Button 
              onClick={runManualValidation}
              disabled={refreshing}
              variant="outline"
              className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
            >
              <CheckCircle2 className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Validate All
            </Button>
            <Button 
              onClick={syncFromAuthorityRank}
              variant="outline"
              className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Sync from Authority Rank
            </Button>
          </div>

          {/* Global stats bar */}
          <div className="flex gap-4 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-sm"></div>
              <span className="text-white font-medium">{activeKeys} Active</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-400 rounded-sm"></div>
              <span className="text-white font-medium">{failedKeys} Failed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-gray-400 rounded-sm"></div>
              <span className="text-white font-medium">{totalKeys} Total Keys</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="text-gray-300">Last sync: {lastSyncTime ? new Date(lastSyncTime).toLocaleString() : 'Never'}</span>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <Input
              placeholder="Search API keys by provider or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-zinc-700 border-zinc-600 text-white placeholder-gray-400"
            />
          </div>
        </div>

        {/* Service Groups */}
        <div className="space-y-3">
          {serviceGroups.map((group) => (
            <div 
              key={group.name} 
              className={`bg-zinc-800 border-2 ${group.colorTheme?.border || 'border-zinc-700'} ${group.colorTheme?.background || ''}`}
            >
              {/* Group Header */}
              <div className="flex items-center justify-between p-3 border-b border-zinc-700/50">
                <div className="flex items-center gap-3">
                  <group.icon className={`w-5 h-5 ${group.colorTheme?.icon || 'text-white'}`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium">{group.name}</span>
                      <span className="text-gray-400 text-sm">{group.keys.length} keys</span>
                    </div>
                    <p className="text-gray-400 text-sm">{group.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {group.apiUrl && (
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
                    >
                      <a href={group.apiUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-3 h-3 mr-1" />
                        Get API Key
                      </a>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => {
                      // Check if this is a YouTube service group
                      const isYouTubeGroup = group.name.includes('YouTube');
                      if (isYouTubeGroup) {
                        setShowAddForm(prev => ({ ...prev, [group.name]: !prev[group.name] }));
                        if (!newApiKeys[group.name]) {
                          setNewApiKeys(prev => ({ 
                            ...prev, 
                            [group.name]: { provider: 'youtube', name: '', key: '' } 
                          }));
                        }
                      } else {
                        setIsConnectModalOpen(true);
                      }
                    }}
                    variant="outline"
                    className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Add Key
                  </Button>
                  <div className={`px-2 py-1 text-xs font-medium ${
                    group.healthyCount === group.totalCount ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {group.healthyCount === group.totalCount ? '✅ All Active' : '❌ Issues Detected'}
                  </div>
                </div>
              </div>

              {/* API Keys List */}
              {group.keys.map((apiKey) => (
                <div key={apiKey.id} className="flex items-center justify-between p-3 border-b border-zinc-700 last:border-b-0 hover:bg-zinc-750">
                  <div className="flex items-center gap-3 flex-1">
                    {getStatusIcon(apiKey.validation_status)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-medium">
                          {apiKey.api_name || `${apiKey.api_provider} Key`}
                        </span>
                        <span className={`text-xs font-medium ${getStatusColor(apiKey.validation_status)}`}>
                          {getStatusText(apiKey.validation_status)}
                        </span>
                        {apiKey.failure_count && apiKey.failure_count > 0 && (
                          <span className="text-xs text-red-400 font-medium">
                            {apiKey.failure_count} failures
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 mb-1">
                        <code className="text-xs bg-zinc-900 text-gray-300 px-2 py-1 font-mono">
                          {maskApiKey(apiKey.api_key, showKeys[apiKey.id])}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleKeyVisibility(apiKey.id)}
                          className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                        >
                          {showKeys[apiKey.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(apiKey.api_key)}
                          className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                      
                      <div className="flex items-center gap-4 text-xs text-gray-400">
                        <span>Added: {new Date(apiKey.created_at).toLocaleDateString()}</span>
                        {apiKey.response_time_ms && (
                          <span>{apiKey.response_time_ms}ms</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Switch
                      checked={apiKey.is_active}
                      onCheckedChange={() => toggleApiKeyStatus(apiKey.id, apiKey.is_active)}
                      className="data-[state=checked]:bg-green-600"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteApiKey(apiKey.id)}
                      className="text-gray-400 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
              
              {/* YouTube Add Form */}
              {showAddForm[group.name] && group.name.includes('YouTube') && (
                <div className="p-4 bg-zinc-900 border-t border-zinc-700">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-white font-medium">Add YouTube API Key</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAddForm(prev => ({ ...prev, [group.name]: false }))}
                      className="text-gray-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor={`name-${group.name}`} className="text-gray-300 text-sm">
                        Key Name (Optional)
                      </Label>
                      <Input
                        id={`name-${group.name}`}
                        placeholder="e.g., Main YouTube API Key"
                        value={newApiKeys[group.name]?.name || ''}
                        onChange={(e) => setNewApiKeys(prev => ({
                          ...prev,
                          [group.name]: { ...prev[group.name], name: e.target.value }
                        }))}
                        className="bg-zinc-800 border-zinc-600 text-white placeholder-gray-400"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor={`key-${group.name}`} className="text-gray-300 text-sm">
                        YouTube API Key <span className="text-red-400">*</span>
                      </Label>
                      <Input
                        id={`key-${group.name}`}
                        type="password"
                        placeholder="AIza..."
                        value={newApiKeys[group.name]?.key || ''}
                        onChange={(e) => setNewApiKeys(prev => ({
                          ...prev,
                          [group.name]: { ...prev[group.name], key: e.target.value }
                        }))}
                        className="bg-zinc-800 border-zinc-600 text-white placeholder-gray-400"
                      />
                      <p className="text-xs text-gray-400 mt-1">
                        YouTube API keys start with "AIza" and are ~39 characters long
                      </p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        onClick={() => addYouTubeApiKey(group.name)}
                        disabled={addingKey === group.name || !newApiKeys[group.name]?.key}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        {addingKey === group.name ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            Adding...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            Add YouTube Key
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowAddForm(prev => ({ ...prev, [group.name]: false }));
                          setNewApiKeys(prev => ({ ...prev, [group.name]: { provider: 'youtube', name: '', key: '' } }));
                        }}
                        className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Empty state */}
              {group.keys.length === 0 && !showAddForm[group.name] && (
                <div className="p-6 text-center text-gray-400">
                  <p className="text-sm">No API keys configured for this service</p>
                  <p className="text-xs mt-1">Click "Add Key" to get started</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bottom Panels */}
        <div className="mt-6 space-y-4">
          {/* YouTube API Rotation Toggle */}
          <YouTubeApiRotationToggle />

          {/* API Key Rotation Automation Dashboard */}
          <ApiRotationAutomationDashboard />

          {/* Integration Test */}
          <div className="bg-zinc-800 border border-zinc-700 p-4">
            <h3 className="text-white font-medium mb-3">API Key Integration Test</h3>
            <p className="text-gray-400 text-sm mb-3">Test the integration between the AI Tools interface and content generation system</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="text-gray-300 text-sm">Storage Integration</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="text-gray-300 text-sm">Generation Access</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="text-gray-300 text-sm">Database Permissions</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="text-gray-300 text-sm">Backup System</span>
              </div>
            </div>
            <Button
              variant="outline"
              className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600"
            >
              <TestTube className="w-4 h-4 mr-2" />
              Run Integration Test
            </Button>
          </div>

          {/* Fallback Monitoring */}
          <div className="bg-zinc-800 border border-zinc-700 p-4">
            <h3 className="text-white font-medium mb-3">AI Model Fallback Monitoring</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
              <div className="text-center">
                <div className="text-xl font-bold text-white">0</div>
                <div className="text-xs text-gray-400">Total Generations</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-white">0.0%</div>
                <div className="text-xs text-gray-400">Primary Success Rate</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-white">0</div>
                <div className="text-xs text-gray-400">Fallbacks Used</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-white">0.0%</div>
                <div className="text-xs text-gray-400">Fallback Rate</div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600">1h</Button>
              <Button variant="outline" size="sm" className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600">24h</Button>
              <Button variant="outline" size="sm" className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600">7d</Button>
              <Button variant="outline" size="sm" className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600">30d</Button>
            </div>
          </div>
        </div>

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