import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  X,
  Settings,
  Key,
  Activity
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { useHasPrivilege } from '@/hooks/useUserPrivileges';
import ConnectIntegrationModal from '@/components/settings/ConnectIntegrationModal';
import ApiKeyIntegrationTest from '@/components/ai-tools/ApiKeyIntegrationTest';
import DiagnosticQueries from '@/components/ai-tools/DiagnosticQueries';
import FallbackMonitoring from '@/components/ai-tools/FallbackMonitoring';
import ApiRotationAutomationDashboard from '@/components/ai-tools/ApiRotationAutomationDashboard';
import YouTubeApiRotationToggle from '@/components/ai-tools/YouTubeApiRotationToggle';
import YouTubeApiKeyManager from '@/components/integrations/YouTubeApiKeyManager';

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
  const { data: canManageSystem } = useHasPrivilege('manage_system_settings');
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
  const [popupAlertsEnabled, setPopupAlertsEnabled] = useState(true);
  const [updatingPopupSetting, setUpdatingPopupSetting] = useState(false);
  const [processingQueuedBanners, setProcessingQueuedBanners] = useState(false);

  // Load API keys with validation data
  useEffect(() => {
    if (user) {
      loadApiKeysWithValidation();
      loadPopupAlertsSetting();
    }
  }, [user]);

  const loadPopupAlertsSetting = async () => {
    try {
      const { data, error } = await supabase
        .from('system_controls')
        .select('setting_value')
        .eq('setting_key', 'health_alerts_popup_enabled')
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw error;
      }

      setPopupAlertsEnabled(data?.setting_value === 'true' || data?.setting_value === true || !data);
    } catch (error) {
      console.error('Error loading popup alerts setting:', error);
    }
  };

  const loadApiKeysWithValidation = async () => {
    try {
      setLoading(true);
      
      // Load API keys from platform_api_keys table
      const { data: userKeysData, error: keysError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('status', 'active')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (keysError) throw keysError;

      // Load YouTube API keys from platform_api_keys table
      const { data: youtubeKeysData, error: youtubeError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (youtubeError) throw youtubeError;

      // Transform YouTube API keys to match the platform_api_keys format
      const transformedYouTubeKeys: ApiKeyWithValidation[] = youtubeKeysData?.map(key => ({
        id: key.id,
        user_id: user?.id || '',
        api_key: key.api_key,
        api_provider: key.provider,
        api_name: key.notes || 'YouTube Data API v3',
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
          v => v.api_provider === key.provider && v.api_key_id === key.id
        );
        return {
          id: key.id,
          api_provider: key.provider,
          api_key: key.api_key,
          api_name: key.notes,
          is_active: key.status === 'active',
          created_at: key.created_at,
          updated_at: key.updated_at,
          last_used_at: key.last_used_at,
          usage_count: key.daily_quota_used || 0,
          validation_status: validation?.validation_status || 'pending',
          last_validated_at: validation?.last_validated_at,
          failure_count: validation?.failure_count || 0,
          error_message: validation?.error_message,
          response_time_ms: validation?.response_time_ms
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
        // For YouTube keys, update status to disabled instead of hard delete due to RLS policies
        const { data, error } = await supabase
          .from('platform_api_keys')
          .update({ status: 'disabled' })
          .eq('id', keyId)
          .eq('provider', 'youtube')
          .select();

        if (error) {
          console.error('Database error:', error);
          throw error;
        }

        console.log('YouTube API key disabled:', data);
      } else {
        // Delete from platform_api_keys table for other keys
        const { data, error } = await supabase
          .from('platform_api_keys')
          .update({ status: 'inactive' })
          .eq('id', keyId)
          .select();

        if (error) {
          console.error('Database error:', error);
          throw error;
        }

        console.log('User API key deleted:', data);
      }

      toast({
        title: "Success",
        description: "API key deleted successfully"
      });

      // Force reload of API keys to refresh the UI
      await loadApiKeysWithValidation();
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete API key",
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
        // Update platform_api_keys table for other keys
        const { error } = await supabase
          .from('platform_api_keys')
          .update({ 
            status: newStatus ? 'active' : 'inactive',
            updated_at: new Date().toISOString()
          })
          .eq('id', keyId);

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

  const togglePopupAlerts = async (enabled: boolean) => {
    if (!canManageSystem) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to manage system settings",
        variant: "destructive"
      });
      return;
    }

    setUpdatingPopupSetting(true);
    try {
      const { error } = await supabase
        .from('system_controls')
        .upsert({
          setting_key: 'health_alerts_popup_enabled',
          setting_value: enabled.toString(),
          description: 'Enable/disable system health alert popups',
          updated_by: user?.id
        }, {
          onConflict: 'setting_key'
        });

      if (error) throw error;

      setPopupAlertsEnabled(enabled);
      toast({
        title: "Setting Updated",
        description: `System health popup alerts ${enabled ? 'enabled' : 'disabled'}`,
      });
    } catch (error) {
      console.error('Error updating popup alerts setting:', error);
      toast({
        title: "Error",
        description: "Failed to update popup alerts setting",
        variant: "destructive"
      });
    } finally {
      setUpdatingPopupSetting(false);
    }
  };

  const processQueuedBanners = async () => {
    if (!canManageSystem) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to process queued banners",
        variant: "destructive"
      });
      return;
    }

    setProcessingQueuedBanners(true);
    try {
      const { data, error } = await supabase.functions.invoke('process-queued-banners');

      if (error) throw error;

      if (data?.processed > 0) {
        toast({
          title: "Queued Banners Processed",
          description: `Successfully processed ${data.processed} banner${data.processed > 1 ? 's' : ''}${data.errors > 0 ? ` (${data.errors} errors)` : ''}`,
        });
      } else {
        toast({
          title: "No Queued Banners",
          description: "No banner generations were queued for processing",
        });
      }
    } catch (error) {
      console.error('Error processing queued banners:', error);
      toast({
        title: "Error",
        description: "Failed to process queued banners",
        variant: "destructive"
      });
    } finally {
      setProcessingQueuedBanners(false);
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
        .from('platform_api_keys')
        .insert({
          provider: integration.type,
          api_key: integration.apiKey,
          notes: integration.name,
          status: 'active',
          priority: 1,
          user_id: user.id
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

    setAddingKey(groupName);
    try {
      // First check if the key already exists
      const { data: existingKeys, error: checkError } = await supabase
        .from('platform_api_keys')
        .select('id, status')
        .eq('provider', 'youtube')
        .eq('api_key', keyData.key.trim());

      if (checkError) throw checkError;

      if (existingKeys && existingKeys.length > 0) {
        const existingKey = existingKeys[0];
        
        if (existingKey.status === 'active') {
          toast({
            title: "Key Already Exists",
            description: "This YouTube API key is already active in the system",
            variant: "destructive"
          });
          return;
        } else {
          // Key exists but is inactive - offer to reactivate
          const { error: updateError } = await supabase
            .from('platform_api_keys')
            .update({ 
              status: 'active',
              updated_at: new Date().toISOString()
            })
            .eq('id', existingKey.id);

          if (updateError) throw updateError;

          toast({
            title: "Key Reactivated",
            description: "Existing YouTube API key has been reactivated successfully"
          });
          
          // Reset form and reload data
          setShowAddForm(prev => ({ ...prev, [groupName]: false }));
          setNewApiKeys(prev => ({ ...prev, [groupName]: { provider: 'youtube', name: '', key: '' } }));
          await loadApiKeysWithValidation();
          return;
        }
      }

      // Key doesn't exist, add it
      const { error } = await supabase
        .from('platform_api_keys')
        .insert({
          provider: 'youtube',
          api_key: keyData.key.trim(),
          daily_quota_limit: 10000,
          status: 'active',
          user_id: user.id
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "YouTube API key added successfully"
      });

      // Reset form
      setShowAddForm(prev => ({ ...prev, [groupName]: false }));
      setNewApiKeys(prev => ({ ...prev, [groupName]: { provider: 'youtube', name: '', key: '' } }));
      
      await loadApiKeysWithValidation();
    } catch (error: any) {
      console.error('Error adding YouTube API key:', error);
      
      // Handle specific error cases
      if (error.code === '23505') {
        toast({
          title: "Duplicate Key",
          description: "This YouTube API key already exists in the system",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to add YouTube API key",
          variant: "destructive"
        });
      }
    } finally {
      setAddingKey(null);
    }
  };

  // Process service groups with API keys
  const processedGroups: ServiceGroup[] = Object.entries(SERVICE_GROUPS).map(([key, group]) => {
    const filteredKeys = apiKeys.filter(apiKey => 
      group.providers.includes(apiKey.api_provider) &&
      (searchQuery === '' || 
       apiKey.api_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
       apiKey.api_provider.toLowerCase().includes(searchQuery.toLowerCase())
      )
    );

    const healthyCount = filteredKeys.filter(key => 
      key.is_active && (!key.validation_status || key.validation_status === 'valid')
    ).length;

    return {
      ...group,
      keys: filteredKeys,
      healthyCount,
      totalCount: filteredKeys.length
    };
  }).filter(group => group.keys.length > 0 || searchQuery === '');

  const getStatusIcon = (key: ApiKeyWithValidation) => {
    if (!key.is_active) return <XCircle className="w-4 h-4 text-red-400" />;
    if (key.validation_status === 'valid') return <CheckCircle2 className="w-4 h-4 text-green-400" />;
    if (key.validation_status === 'invalid') return <XCircle className="w-4 h-4 text-red-400" />;
    return <Clock className="w-4 h-4 text-yellow-400" />;
  };

  const getStatusColor = (key: ApiKeyWithValidation) => {
    if (!key.is_active) return 'text-red-400';
    if (key.validation_status === 'valid') return 'text-green-400';
    if (key.validation_status === 'invalid') return 'text-red-400';
    return 'text-yellow-400';
  };

  const formatLastUsed = (dateString: string | null) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-6 h-6 animate-spin text-white" />
          <span className="text-white">Loading AI Tools...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 text-white">
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">AI Tool APIs</h1>
              <p className="text-gray-400">Manage and monitor your API keys for content generation services</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={runManualValidation}
                disabled={refreshing}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {refreshing ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Validating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Validate All
                  </>
                )}
              </Button>
              <Button
                onClick={() => setIsConnectModalOpen(true)}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add API Key
              </Button>
            </div>
          </div>

          {/* Search and Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <Card className="bg-zinc-800 border-zinc-700">
              <CardContent className="p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search API keys..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-zinc-700 border-zinc-600 text-white placeholder:text-gray-400"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-800 border-zinc-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Total API Keys</p>
                    <p className="text-2xl font-bold text-white">{apiKeys.length}</p>
                  </div>
                  <Key className="w-8 h-8 text-blue-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-800 border-zinc-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Active Keys</p>
                    <p className="text-2xl font-bold text-green-400">
                      {apiKeys.filter(key => key.is_active).length}
                    </p>
                  </div>
                  <Activity className="w-8 h-8 text-green-400" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="api-keys" className="space-y-6">
          <TabsList className="bg-zinc-800 border-zinc-700">
            <TabsTrigger value="api-keys" className="data-[state=active]:bg-zinc-700">
              <Key className="w-4 h-4 mr-2" />
              API Keys
            </TabsTrigger>
            <TabsTrigger value="automation" className="data-[state=active]:bg-zinc-700">
              <Settings className="w-4 h-4 mr-2" />
              Automation
            </TabsTrigger>
            <TabsTrigger value="monitoring" className="data-[state=active]:bg-zinc-700">
              <Activity className="w-4 h-4 mr-2" />
              Monitoring
            </TabsTrigger>
          </TabsList>

          {/* API Keys Tab */}
          <TabsContent value="api-keys" className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {processedGroups.map((group) => (
                <Card key={group.name} className={`bg-zinc-800 border-zinc-700 ${group.colorTheme?.border}`}>
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <group.icon className={`w-6 h-6 ${group.colorTheme?.icon}`} />
                        <div>
                          <CardTitle className="text-lg text-white">{group.name}</CardTitle>
                          <p className="text-sm text-gray-400 mt-1">{group.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`${group.colorTheme?.background} ${group.colorTheme?.accent} border-transparent`}>
                          {group.healthyCount}/{group.totalCount}
                        </Badge>
                        {group.apiUrl && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(group.apiUrl, '_blank')}
                            className="border-zinc-600 text-gray-400 hover:text-white hover:border-zinc-500"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* API Keys List */}
                    {group.keys.map((key) => (
                      <div
                        key={key.id}
                        className="bg-zinc-700 border border-zinc-600 rounded-lg p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {getStatusIcon(key)}
                            <div>
                              <h4 className="font-medium text-white">
                                {key.api_name || key.api_provider}
                              </h4>
                              <p className="text-xs text-gray-400">
                                Added {new Date(key.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={key.is_active}
                              onCheckedChange={() => toggleApiKeyStatus(key.id, key.is_active)}
                              className="data-[state=checked]:bg-green-600"
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyToClipboard(key.api_key)}
                              className="text-gray-400 hover:text-white"
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteApiKey(key.id)}
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>

                        {/* Key Details */}
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-gray-400">Status:</span>
                            <span className={`ml-2 ${getStatusColor(key)}`}>
                              {key.is_active ? (key.validation_status || 'Active') : 'Inactive'}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400">Last Used:</span>
                            <span className="ml-2 text-gray-300">
                              {formatLastUsed(key.last_used_at)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400">Usage:</span>
                            <span className="ml-2 text-gray-300">{key.usage_count || 0}</span>
                          </div>
                          <div>
                            <span className="text-gray-400">Errors:</span>
                            <span className="ml-2 text-gray-300">{key.failure_count || 0}</span>
                          </div>
                        </div>

                        {/* Error Message */}
                        {key.error_message && (
                          <div className="bg-red-500/10 border border-red-500/20 rounded p-2">
                            <p className="text-xs text-red-400">{key.error_message}</p>
                          </div>
                        )}

                        {/* API Key Display */}
                        <div className="bg-zinc-800 rounded p-2">
                          <div className="flex items-center justify-between">
                            <code className="text-xs text-gray-400 font-mono">
                              {showKeys[key.id] 
                                ? key.api_key 
                                : '•'.repeat(Math.min(key.api_key.length, 40))
                              }
                            </code>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setShowKeys(prev => ({ ...prev, [key.id]: !prev[key.id] }))}
                              className="text-gray-400 hover:text-white"
                            >
                              {showKeys[key.id] ? (
                                <EyeOff className="w-3 h-3" />
                              ) : (
                                <Eye className="w-3 h-3" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Add Key Form for YouTube */}
                    {group.name.includes('YouTube') && showAddForm[group.name] && (
                      <div className="bg-zinc-700 border border-zinc-600 rounded-lg p-4 space-y-3">
                        <h4 className="font-medium text-white">Add YouTube API Key</h4>
                        <Input
                          placeholder="Enter YouTube API key..."
                          value={newApiKeys[group.name]?.key || ''}
                          onChange={(e) => setNewApiKeys(prev => ({
                            ...prev,
                            [group.name]: { provider: 'youtube', name: '', key: e.target.value }
                          }))}
                          className="bg-zinc-800 border-zinc-600 text-white"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => addYouTubeApiKey(group.name)}
                            disabled={addingKey === group.name}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {addingKey === group.name ? (
                              <>
                                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                                Adding...
                              </>
                            ) : (
                              <>
                                <Save className="w-3 h-3 mr-1" />
                                Add Key
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setShowAddForm(prev => ({ ...prev, [group.name]: false }));
                              setNewApiKeys(prev => ({ ...prev, [group.name]: { provider: 'youtube', name: '', key: '' } }));
                            }}
                            className="border-zinc-600 text-gray-400 hover:text-white"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Add Key Button */}
                    {group.keys.length === 0 && !showAddForm[group.name] && (
                      <div className="text-center py-6">
                        <p className="text-gray-400 mb-3">No API keys configured</p>
                        {group.name.includes('YouTube') ? (
                          <Button
                            size="sm"
                            onClick={() => setShowAddForm(prev => ({ ...prev, [group.name]: true }))}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Add Key
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => setIsConnectModalOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Add Key
                          </Button>
                        )}
                      </div>
                    )}

                    {group.keys.length > 0 && group.name.includes('YouTube') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowAddForm(prev => ({ ...prev, [group.name]: true }))}
                        className="w-full border-zinc-600 text-gray-400 hover:text-white"
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add Another Key
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Automation Tab */}
          <TabsContent value="automation" className="space-y-6">
            {canManageSystem && (
              <Card className="bg-zinc-800 border-zinc-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Settings className="w-5 h-5 mr-2" />
                    System Alert Settings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="popup-alerts" className="text-white font-medium">
                        Enable Popup Banners
                      </Label>
                      <p className="text-sm text-gray-400 mt-1">
                        Show system health alerts (API failures, rotations, etc.) as popup banners
                      </p>
                    </div>
                    <Switch
                      id="popup-alerts"
                      checked={popupAlertsEnabled}
                      onCheckedChange={togglePopupAlerts}
                      disabled={updatingPopupSetting}
                      className="data-[state=checked]:bg-green-600"
                    />
                  </div>
                  {updatingPopupSetting && (
                    <p className="text-xs text-gray-400 mt-2 flex items-center">
                      <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                      Updating setting...
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
            
            {canManageSystem && (
              <Card className="bg-zinc-800 border-zinc-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <RefreshCw className="w-5 h-5 mr-2" />
                    Banner Generation Queue
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white font-medium">
                        Process Queued Banners
                      </Label>
                      <p className="text-sm text-gray-400 mt-1">
                        Process banner generations that were queued due to rate limits
                      </p>
                    </div>
                    <Button
                      onClick={processQueuedBanners}
                      disabled={processingQueuedBanners}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      {processingQueuedBanners ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Process Queue
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            
            <YouTubeApiRotationToggle />
            <ApiRotationAutomationDashboard />
          </TabsContent>

          {/* Monitoring Tab */}
          <TabsContent value="monitoring" className="space-y-6">
            <Card className="bg-zinc-800 border-zinc-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <TestTube className="w-5 h-5 mr-2" />
                  Integration Test
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-400 mb-4">Test the integration between AI Tools and content generation</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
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
                  className="border-zinc-600 text-white hover:bg-zinc-700"
                >
                  <TestTube className="w-4 h-4 mr-2" />
                  Run Integration Test
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-zinc-800 border-zinc-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Activity className="w-5 h-5 mr-2" />
                  Fallback Monitoring
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">0</div>
                    <div className="text-xs text-gray-400">Total Generations</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">0.0%</div>
                    <div className="text-xs text-gray-400">Primary Success Rate</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">0</div>
                    <div className="text-xs text-gray-400">Fallbacks Used</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">0.0%</div>
                    <div className="text-xs text-gray-400">Fallback Rate</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="border-zinc-600 text-white hover:bg-zinc-700">1h</Button>
                  <Button variant="outline" size="sm" className="border-zinc-600 text-white hover:bg-zinc-700">24h</Button>
                  <Button variant="outline" size="sm" className="border-zinc-600 text-white hover:bg-zinc-700">7d</Button>
                  <Button variant="outline" size="sm" className="border-zinc-600 text-white hover:bg-zinc-700">30d</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* YouTube API Keys Section */}
        <Card className="bg-zinc-800 border-zinc-700 mt-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Youtube className="w-5 h-5 mr-2 text-red-400" />
              YouTube API Keys ({apiKeys.filter(key => key.api_provider === 'youtube').length})
            </CardTitle>
            <p className="text-gray-400 text-sm">
              All YouTube Data API v3 keys in the system with their current status and usage
            </p>
          </CardHeader>
          <CardContent>
            {apiKeys.filter(key => key.api_provider === 'youtube').length === 0 ? (
              <div className="text-center py-8">
                <Youtube className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 mb-4">No YouTube API keys found</p>
                <Button
                  onClick={() => setIsConnectModalOpen(true)}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add YouTube API Key
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {apiKeys.filter(key => key.api_provider === 'youtube').map((key, index) => (
                  <div key={key.id} className="bg-zinc-700 border border-zinc-600 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-lg font-medium text-white">
                          YouTube API Key #{index + 1}
                        </div>
                        <Badge 
                          variant={key.is_active ? "default" : "secondary"}
                          className={`text-xs ${
                            key.is_active 
                              ? 'bg-green-600 text-white' 
                              : 'bg-gray-600 text-gray-300'
                          }`}
                        >
                          {key.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        <Badge 
                          variant={
                            key.validation_status === 'valid' 
                              ? "default" 
                              : key.validation_status === 'pending' 
                                ? "secondary" 
                                : "destructive"
                          }
                          className="text-xs"
                        >
                          {key.validation_status || 'Unknown'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setShowKeys(prev => ({ ...prev, [key.id]: !prev[key.id] }))}
                          className="text-gray-400 hover:text-white"
                        >
                          {showKeys[key.id] ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteApiKey(key.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* API Key Display */}
                    <div className="bg-zinc-800 rounded p-3 mb-3">
                      <div className="flex items-center justify-between">
                        <code className="text-sm text-gray-300 font-mono break-all">
                          {showKeys[key.id] 
                            ? key.api_key 
                            : '•'.repeat(Math.min(key.api_key.length, 40))
                          }
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard.writeText(key.api_key);
                            toast({
                              title: "Copied!",
                              description: "API key copied to clipboard",
                            });
                          }}
                          className="text-gray-400 hover:text-white ml-2"
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>

                    {/* Usage Statistics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                      <div className="text-center">
                        <div className="text-lg font-semibold text-white">
                          {key.usage_count || 0}
                        </div>
                        <div className="text-xs text-gray-400">Daily Quota Used</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-white">
                          {key.failure_count || 0}
                        </div>
                        <div className="text-xs text-gray-400">Failures</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-white">
                          {key.last_used_at 
                            ? new Date(key.last_used_at).toLocaleDateString()
                            : 'Never'
                          }
                        </div>
                        <div className="text-xs text-gray-400">Last Used</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-white">
                          {key.response_time_ms ? `${key.response_time_ms}ms` : 'N/A'}
                        </div>
                        <div className="text-xs text-gray-400">Response Time</div>
                      </div>
                    </div>

                    {/* Error Message */}
                    {key.error_message && (
                      <div className="bg-red-900/20 border border-red-700/50 rounded p-3 mb-3">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="text-sm font-medium text-red-300 mb-1">Error</div>
                            <div className="text-xs text-red-200">{key.error_message}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Timestamps */}
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Created: {new Date(key.created_at).toLocaleString()}</span>
                      <span>
                        Last Validated: {
                          key.last_validated_at 
                            ? new Date(key.last_validated_at).toLocaleString()
                            : 'Never'
                        }
                      </span>
                    </div>
                  </div>
                ))}
                
                {/* Add More Keys Button */}
                <div className="text-center pt-4">
                  <Button
                    onClick={() => setIsConnectModalOpen(true)}
                    variant="outline"
                    className="border-zinc-600 text-gray-400 hover:text-white hover:bg-zinc-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Another YouTube API Key
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* YouTube API Key Management */}
        <div className="mt-8">
          <YouTubeApiKeyManager />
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