import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Bot, 
  Youtube, 
  Mail, 
  Brain,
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
  Activity,
  BarChart3,
  Shield,
  Settings
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { APIKeyManagementService, APIKeyStats, ProviderStats, AddKeyRequest } from '@/services/APIKeyManagementService';
import { APIKeyInfo } from '@/services/RotatingAPIService';

type ApiProvider = 'openai' | 'youtube' | 'anthropic' | 'claude' | 'dalle' | 'resend' | 'gemini' | 'deepseek' | 'xai' | 'eleven_labs' | 'huggingface' | 'perplexity';

const PROVIDER_CONFIGS = {
  openai: { name: 'OpenAI', icon: Bot, color: 'bg-green-500', description: 'ChatGPT and GPT models' },
  youtube: { name: 'YouTube', icon: Youtube, color: 'bg-red-500', description: 'YouTube Data API' },
  anthropic: { name: 'Anthropic', icon: Brain, color: 'bg-orange-500', description: 'Claude AI models' },
  claude: { name: 'Claude', icon: Brain, color: 'bg-orange-500', description: 'Claude AI (alternative)' },
  dalle: { name: 'DALL-E', icon: Bot, color: 'bg-purple-500', description: 'AI image generation' },
  resend: { name: 'Resend', icon: Mail, color: 'bg-blue-500', description: 'Email delivery service' },
  gemini: { name: 'Gemini', icon: Bot, color: 'bg-indigo-500', description: 'Google AI models' },
  deepseek: { name: 'DeepSeek', icon: Bot, color: 'bg-cyan-500', description: 'DeepSeek AI models' },
  xai: { name: 'xAI', icon: Bot, color: 'bg-gray-500', description: 'Grok and xAI models' },
  eleven_labs: { name: 'ElevenLabs', icon: Activity, color: 'bg-violet-500', description: 'Voice synthesis' },
  huggingface: { name: 'HuggingFace', icon: Bot, color: 'bg-yellow-500', description: 'Open source AI models' },
  perplexity: { name: 'Perplexity', icon: Bot, color: 'bg-teal-500', description: 'AI search and answers' },
};

const UniversalAPIKeyManager = () => {
  const [loading, setLoading] = useState(true);
  const [overallStats, setOverallStats] = useState<any>(null);
  const [providerKeys, setProviderKeys] = useState<Record<string, APIKeyInfo[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<ApiProvider | 'all'>('all');
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [addKeyDialog, setAddKeyDialog] = useState(false);
  const [newKey, setNewKey] = useState<AddKeyRequest>({
    provider: 'openai',
    apiKey: '',
    dailyLimit: 10000,
    monthlyLimit: 1000000
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      // Load overall stats
      const stats = await APIKeyManagementService.getOverallStats();
      setOverallStats(stats);

      // Load keys by provider
      const keysByProvider: Record<string, APIKeyInfo[]> = {};
      for (const providerStat of stats.providerStats) {
        const keys = await APIKeyManagementService.getProviderKeys(providerStat.provider);
        keysByProvider[providerStat.provider] = keys;
      }
      setProviderKeys(keysByProvider);
    } catch (error) {
      console.error('Error loading API key data:', error);
      toast({
        title: "Error",
        description: "Failed to load API key data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddKey = async () => {
    if (!newKey.apiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key",
        variant: "destructive"
      });
      return;
    }

    try {
      const result = await APIKeyManagementService.addKey(newKey);
      if (result.success) {
        toast({
          title: "Success",
          description: "API key added successfully"
        });
        setAddKeyDialog(false);
        setNewKey({ provider: 'openai', apiKey: '', dailyLimit: 10000, monthlyLimit: 1000000 });
        await loadAllData();
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to add API key",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error adding API key:', error);
      toast({
        title: "Error",
        description: "Failed to add API key",
        variant: "destructive"
      });
    }
  };

  const handleDeleteKey = async (keyId: string) => {
    try {
      const result = await APIKeyManagementService.deleteKey(keyId);
      if (result.success) {
        toast({
          title: "Success",
          description: "API key deleted successfully"
        });
        await loadAllData();
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to delete API key",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error deleting API key:', error);
    }
  };

  const handleTestKey = async (keyId: string) => {
    setTestingKey(keyId);
    try {
      const result = await APIKeyManagementService.testKey(keyId);
      toast({
        title: result.success ? "Test Successful" : "Test Failed",
        description: result.message,
        variant: result.success ? "default" : "destructive"
      });
      if (result.success) {
        await loadAllData();
      }
    } catch (error) {
      console.error('Error testing API key:', error);
    } finally {
      setTestingKey(null);
    }
  };

  const handleUpdateKeyStatus = async (keyId: string, status: 'active' | 'disabled') => {
    try {
      const result = await APIKeyManagementService.updateKey(keyId, { status });
      if (result.success) {
        toast({
          title: "Success",
          description: `API key ${status === 'active' ? 'activated' : 'disabled'} successfully`
        });
        await loadAllData();
      } else {
        toast({
          title: "Error", 
          description: result.error || "Failed to update API key",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error updating API key status:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'rate_limited': return 'bg-yellow-500';
      case 'invalid': return 'bg-red-500';
      case 'disabled': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'rate_limited': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'invalid': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'disabled': return <Shield className="h-4 w-4 text-gray-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const filteredProviders = Object.entries(providerKeys).filter(([provider, keys]) => {
    if (selectedProvider !== 'all' && provider !== selectedProvider) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return provider.toLowerCase().includes(query) || 
             keys.some(key => key.api_key.toLowerCase().includes(query));
    }
    return true;
  });

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return '*'.repeat(key.length);
    return key.substring(0, 4) + '*'.repeat(Math.max(0, key.length - 8)) + key.substring(key.length - 4);
  };

  if (loading) {
    return (
      <div 
        className="min-h-screen p-6 space-y-6" 
        style={{ background: 'linear-gradient(to bottom, #2B2B2B, #1A1A1A)' }}
      >
        <div className="flex items-center gap-2">
          <RefreshCw className="h-6 w-6 animate-spin text-white" />
          <h1 className="text-2xl font-bold text-white">Loading Universal API Key Manager...</h1>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen p-6 space-y-6" 
      style={{ background: 'linear-gradient(to bottom, #2B2B2B, #1A1A1A)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Universal API Key Manager</h1>
          <p className="text-gray-300">Manage and monitor API keys across all providers with automatic rotation</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={loadAllData}
            variant="secondary"
            disabled={loading}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-semibold"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Dialog open={addKeyDialog} onOpenChange={setAddKeyDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg">
                <Plus className="h-4 w-4 mr-2" />
                Add API Key
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New API Key</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="provider">Provider</Label>
                  <Select
                    value={newKey.provider}
                    onValueChange={(value) => setNewKey(prev => ({ ...prev, provider: value as ApiProvider }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PROVIDER_CONFIGS).map(([key, config]) => (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <config.icon className="h-4 w-4" />
                            {config.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="apiKey">API Key</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    placeholder="Enter API key"
                    value={newKey.apiKey}
                    onChange={(e) => setNewKey(prev => ({ ...prev, apiKey: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="dailyLimit">Daily Limit</Label>
                    <Input
                      id="dailyLimit"
                      type="number"
                      value={newKey.dailyLimit}
                      onChange={(e) => setNewKey(prev => ({ ...prev, dailyLimit: parseInt(e.target.value) || 10000 }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="monthlyLimit">Monthly Limit</Label>
                    <Input
                      id="monthlyLimit"
                      type="number"
                      value={newKey.monthlyLimit}
                      onChange={(e) => setNewKey(prev => ({ ...prev, monthlyLimit: parseInt(e.target.value) || 1000000 }))}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setAddKeyDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddKey}>
                    Add Key
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Overview Stats */}
      {overallStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-white/95 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{overallStats.totalKeys}</p>
                  <p className="text-sm text-gray-600 font-medium">Total Keys</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/95 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{overallStats.totalProviders}</p>
                  <p className="text-sm text-gray-600 font-medium">Providers</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/95 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{overallStats.healthyProviders}</p>
                  <p className="text-sm text-gray-600 font-medium">Healthy</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/95 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {Math.round((overallStats.healthyProviders / Math.max(overallStats.totalProviders, 1)) * 100)}%
                  </p>
                  <p className="text-sm text-gray-600 font-medium">Health Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-300 h-4 w-4" />
            <Input
              placeholder="Search providers or keys..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-gray-800/80 border-gray-600 text-gray-100 placeholder-gray-400 focus:border-gray-500"
            />
          </div>
        </div>
        <Select value={selectedProvider} onValueChange={(value) => setSelectedProvider(value as ApiProvider | 'all')}>
          <SelectTrigger className="w-48 bg-gray-800/80 border-gray-600 text-gray-100">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Providers</SelectItem>
            {Object.entries(PROVIDER_CONFIGS).map(([key, config]) => (
              <SelectItem key={key} value={key}>
                <div className="flex items-center gap-2">
                  <config.icon className="h-4 w-4" />
                  {config.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Provider Cards */}
      <div className="space-y-6">
        {filteredProviders.map(([provider, keys]) => {
          const config = PROVIDER_CONFIGS[provider as ApiProvider];
          if (!config) return null;

          const stats = overallStats?.providerStats?.find((p: ProviderStats) => p.provider === provider);
          
          return (
            <Card key={provider} className="bg-white/95 shadow-xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${config.color} shadow-md`}>
                      <config.icon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-2 text-gray-900 font-bold">
                        {config.name}
                        <Badge variant="outline" className="font-semibold">
                          {keys.length} key{keys.length !== 1 ? 's' : ''}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="text-gray-600 font-medium">{config.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {stats && (
                      <div className="text-right">
                        <div className="text-sm font-bold text-gray-900">
                          Daily: {stats.totalDailyUsage.toLocaleString()}
                        </div>
                        <div className="text-xs text-gray-600 font-medium">
                          Monthly: {stats.totalMonthlyUsage.toLocaleString()}
                        </div>
                      </div>
                    )}
                    <Badge className={`${getStatusColor(keys.filter(k => k.status === 'active').length > 0 ? 'active' : 'inactive')} font-bold text-white shadow-md`}>
                      {keys.filter(k => k.status === 'active').length} Active
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {keys.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">No API keys configured for this provider</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {keys.map((key, index) => (
                      <div key={key.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50/80">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {getStatusIcon(key.status)}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-gray-900">Key #{index + 1}</span>
                                <Badge variant={key.status === 'active' ? 'default' : 'secondary'} className="font-semibold">
                                  {key.status}
                                </Badge>
                              </div>
                              <div className="text-sm text-gray-600 font-medium">
                                {showKeys[key.id] ? key.api_key : maskApiKey(key.api_key)}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setShowKeys(prev => ({ ...prev, [key.id]: !prev[key.id] }))}
                                  className="ml-2 h-6 w-6 p-0 hover:bg-gray-200"
                                >
                                  {showKeys[key.id] ? <EyeOff className="h-3 w-3 text-gray-600" /> : <Eye className="h-3 w-3 text-gray-600" />}
                                </Button>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleTestKey(key.id)}
                              disabled={testingKey === key.id}
                              className="bg-white border-gray-300 hover:bg-gray-100 font-semibold"
                            >
                              {testingKey === key.id ? (
                                <RefreshCw className="h-4 w-4 animate-spin text-gray-700" />
                              ) : (
                                <TestTube className="h-4 w-4 text-gray-700" />
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleUpdateKeyStatus(key.id, key.status === 'active' ? 'disabled' : 'active')}
                              className="bg-white border-gray-300 hover:bg-gray-100 font-semibold"
                            >
                              {key.status === 'active' ? <Shield className="h-4 w-4 text-gray-700" /> : <CheckCircle2 className="h-4 w-4 text-gray-700" />}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteKey(key.id)}
                              className="bg-red-600 hover:bg-red-700 font-semibold shadow-md"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        
                        {/* Usage Stats */}
                        <div className="mt-3 grid grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs text-gray-600 mb-1 font-semibold">Daily Usage</div>
                            <div className="flex items-center gap-2">
                              <Progress 
                                value={(key.daily_usage / key.daily_limit) * 100} 
                                className="flex-1 h-2" 
                              />
                              <span className="text-xs font-mono font-bold text-gray-800">
                                {key.daily_usage.toLocaleString()}/{key.daily_limit.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-600 mb-1 font-semibold">Monthly Usage</div>
                            <div className="flex items-center gap-2">
                              <Progress 
                                value={(key.monthly_usage / key.monthly_limit) * 100} 
                                className="flex-1 h-2" 
                              />
                              <span className="text-xs font-mono font-bold text-gray-800">
                                {key.monthly_usage.toLocaleString()}/{key.monthly_limit.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        {/* Additional Info */}
                        <div className="mt-2 flex items-center justify-between text-xs text-gray-600 font-medium">
                          <span>Errors: {key.error_count}</span>
                          <span>
                            {key.last_used_at ? `Last used: ${new Date(key.last_used_at).toLocaleString()}` : 'Never used'}
                          </span>
                        </div>

                        {/* Error Info */}
                        {key.metadata?.last_error && (
                          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                            <strong>Last Error:</strong> {key.metadata.last_error.substring(0, 100)}...
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default UniversalAPIKeyManager;