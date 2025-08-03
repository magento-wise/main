import React, { useState } from 'react';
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
  Activity,
  BarChart3
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { useYouTubeApiKeys } from '@/hooks/admin/useYouTubeApiKeys';
import { useOpenAIApiKeys } from '@/hooks/admin/useOpenAIApiKeys';
import { useGoogleApiKeys } from '@/hooks/admin/useGoogleApiKeys';
import { APIKeyTable } from '@/components/admin/APIKeyTable';

type ApiProvider = 'openai' | 'youtube' | 'google';

const PROVIDER_CONFIGS = {
  openai: { name: 'OpenAI', icon: Bot, color: 'bg-green-500', description: 'ChatGPT and GPT models' },
  youtube: { name: 'YouTube', icon: Youtube, color: 'bg-red-500', description: 'YouTube Data API' },
  google: { name: 'Google/Gemini', icon: Brain, color: 'bg-blue-500', description: 'Google AI models' },
};

const UniversalAPIKeyManager = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<ApiProvider | 'all'>('all');
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [addKeyDialog, setAddKeyDialog] = useState(false);
  const [newKey, setNewKey] = useState({
    provider: 'openai' as ApiProvider,
    apiKey: '',
    notes: ''
  });

  // Use the new hooks
  const youtubeHook = useYouTubeApiKeys();
  const openaiHook = useOpenAIApiKeys();
  const googleHook = useGoogleApiKeys();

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
      let success = false;
      
      switch (newKey.provider) {
        case 'youtube':
          success = await youtubeHook.addApiKey(newKey.apiKey, newKey.notes);
          break;
        case 'openai':
          success = await openaiHook.addApiKey(newKey.apiKey, newKey.notes);
          break;
        case 'google':
          success = await googleHook.addApiKey(newKey.apiKey, newKey.notes);
          break;
      }

      if (success) {
        setAddKeyDialog(false);
        setNewKey({ provider: 'openai', apiKey: '', notes: '' });
      }
    } catch (error) {
      console.error('Error adding API key:', error);
    }
  };

  const handleDeleteKey = (provider: string) => (keyId: string) => {
    switch (provider) {
      case 'youtube':
        return youtubeHook.deleteApiKey(keyId);
      case 'openai':
        return openaiHook.deleteApiKey(keyId);
      case 'google':
        return googleHook.deleteApiKey(keyId);
      default:
        return Promise.resolve(false);
    }
  };

  const handleTestKey = (provider: string) => async (keyId: string) => {
    setTestingKey(keyId);
    try {
      if (provider === 'openai') {
        const key = openaiHook.apiKeys.find(k => k.id === keyId);
        if (key) {
          await openaiHook.testApiKey(key.api_key);
        }
      }
      // Add other provider tests as needed
    } finally {
      setTestingKey(null);
    }
  };

  const toggleShowKey = (keyId: string) => {
    setShowKeys(prev => ({ ...prev, [keyId]: !prev[keyId] }));
  };

  const refreshAll = () => {
    youtubeHook.refreshKeys();
    openaiHook.refreshKeys();
    googleHook.refreshKeys();
  };

  // Calculate total stats
  const totalKeys = youtubeHook.apiKeys.length + openaiHook.apiKeys.length + googleHook.apiKeys.length;
  const activeKeys = youtubeHook.apiKeys.filter(k => k.is_active).length + 
                   openaiHook.apiKeys.filter(k => k.is_active).length + 
                   googleHook.apiKeys.filter(k => k.is_active).length;

  const isLoading = youtubeHook.isLoading || openaiHook.isLoading || googleHook.isLoading;

  const providers = [
    { key: 'youtube', data: youtubeHook },
    { key: 'openai', data: openaiHook },
    { key: 'google', data: googleHook }
  ].filter(provider => {
    if (selectedProvider !== 'all' && provider.key !== selectedProvider) return false;
    return true;
  });

  return (
    <div 
      className="min-h-screen p-6 space-y-6" 
      style={{ background: 'linear-gradient(to bottom, #2B2B2B, #1A1A1A)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Universal API Key Manager</h1>
          <p className="text-gray-300">Manage and monitor API keys across all providers with dedicated tables</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={refreshAll}
            variant="secondary"
            disabled={isLoading}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-semibold"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh All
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
                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Input
                    id="notes"
                    placeholder="Add a description for this key"
                    value={newKey.notes}
                    onChange={(e) => setNewKey(prev => ({ ...prev, notes: e.target.value }))}
                  />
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-white/95 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{totalKeys}</p>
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
                <p className="text-2xl font-bold text-gray-900">3</p>
                <p className="text-sm text-gray-600 font-medium">Providers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white/95 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{activeKeys}</p>
                <p className="text-sm text-gray-600 font-medium">Active Keys</p>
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
                  {totalKeys > 0 ? Math.round((activeKeys / totalKeys) * 100) : 0}%
                </p>
                <p className="text-sm text-gray-600 font-medium">Health Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-300 h-4 w-4" />
            <Input
              placeholder="Search providers..."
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

      {/* Provider Tables */}
      <div className="space-y-6">
        {providers.map(({ key, data }) => {
          const config = PROVIDER_CONFIGS[key as ApiProvider];
          if (!config) return null;

          return (
            <APIKeyTable
              key={key}
              title={config.name}
              icon={config.icon}
              color={config.color}
              keys={data.apiKeys}
              isLoading={data.isLoading}
              onDelete={handleDeleteKey(key)}
              onTest={key === 'openai' ? handleTestKey(key) : undefined}
              showKeys={showKeys}
              onToggleShowKey={toggleShowKey}
              testingKey={testingKey}
            />
          );
        })}
      </div>
    </div>
  );
};

export default UniversalAPIKeyManager;