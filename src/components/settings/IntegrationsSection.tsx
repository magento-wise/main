
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Settings, Loader2, ExternalLink } from 'lucide-react';
import ConnectIntegrationModal from './ConnectIntegrationModal';
import { toast } from '@/hooks/use-toast';
import { getApiKeyValidator } from '@/utils/apiValidation';
import { supabase } from '@/integrations/supabase/client';

interface Integration {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'youtube' | 'resend';
  status: 'connected' | 'disconnected' | 'error';
  apiKey: string;
}

const getApiKeyUrl = (type: string) => {
  const urls = {
    openai: 'https://platform.openai.com/api-keys',
    anthropic: 'https://console.anthropic.com/account/keys',
    gemini: 'https://aistudio.google.com/app/apikey',
    deepseek: 'https://platform.deepseek.com/api_keys',
    xai: 'https://console.x.ai/team/api-keys',
    youtube: 'https://console.cloud.google.com/apis/credentials',
    resend: 'https://resend.com/api-keys'
  };
  return urls[type] || urls.openai;
};

const IntegrationsSection = () => {
  const [integrations, setIntegrations] = useState<Integration[]>([
    { id: '1', name: 'OpenAI GPT-4', type: 'openai', status: 'disconnected', apiKey: '' },
    { id: '2', name: 'Anthropic Claude', type: 'anthropic', status: 'disconnected', apiKey: '' },
    { id: '3', name: 'Google Gemini', type: 'gemini', status: 'disconnected', apiKey: '' },
    { id: '4', name: 'YouTube Data API', type: 'youtube', status: 'disconnected', apiKey: '' },
    { id: '5', name: 'Resend Email', type: 'resend', status: 'disconnected', apiKey: '' },
  ]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [validatingIntegrationId, setValidatingIntegrationId] = useState<string | null>(null);

  const handleAddIntegration = async (integration: { name: string; type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'youtube' | 'resend'; apiKey: string }) => {
    try {
      // Save to database
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No authenticated user');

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

      // Update local state
      const newIntegration: Integration = {
        id: Date.now().toString(),
        name: integration.name,
        type: integration.type,
        status: 'connected',
        apiKey: integration.apiKey
      };
      
      setIntegrations(prev => [...prev, newIntegration]);
      
      toast({
        title: "Integration Added",
        description: `${integration.name} has been saved to your account.`
      });
    } catch (error) {
      console.error('Failed to save integration:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save the integration to your account.",
        variant: "destructive"
      });
    }
  };

  const validateIntegration = async (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    if (!integration || !integration.apiKey) return;

    setValidatingIntegrationId(integrationId);

    try {
      const validator = getApiKeyValidator(integration.type);
      if (!validator) {
        toast({
          title: "Validation Not Available",
          description: `Validation for ${integration.name} is not currently supported`,
          variant: "destructive"
        });
        return;
      }

      console.log(`Validating ${integration.name} API key...`);
      const isValid = await validator(integration.apiKey);
      
      setIntegrations(prev => prev.map(i => 
        i.id === integrationId 
          ? { ...i, status: isValid ? 'connected' : 'error' }
          : i
      ));

      toast({
        title: isValid ? "Validation Successful" : "Validation Failed",
        description: isValid 
          ? `${integration.name} API key is valid and working`
          : `${integration.name} API key is invalid or not working`,
        variant: isValid ? "default" : "destructive"
      });
    } catch (error) {
      console.error('Validation error:', error);
      setIntegrations(prev => prev.map(i => 
        i.id === integrationId 
          ? { ...i, status: 'error' }
          : i
      ));
      
      toast({
        title: "Validation Error",
        description: "Failed to validate the API key",
        variant: "destructive"
      });
    } finally {
      setValidatingIntegrationId(null);
    }
  };

  const removeIntegration = (id: string) => {
    setIntegrations(prev => prev.filter(i => i.id !== id));
    toast({
      title: "Integration Removed",
      description: "The integration has been disconnected"
    });
  };

  const openApiKeyPage = (type: string) => {
    const url = getApiKeyUrl(type);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'connected': return 'Connected';
      case 'error': return 'Error';
      default: return 'Disconnected';
    }
  };

  return (
    <>
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white">AI Integrations</CardTitle>
              <CardDescription className="text-gray-300">
                Connect your AI service providers with automatic validation
              </CardDescription>
            </div>
            <Button
              onClick={() => setIsModalOpen(true)}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Integration
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {integrations.map((integration) => (
              <div
                key={integration.id}
                className="p-4 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-white">{integration.name}</h3>
                  <Badge className={getStatusColor(integration.status)}>
                    {getStatusText(integration.status)}
                  </Badge>
                </div>
                <p className="text-sm text-gray-400 mb-3">
                  {integration.apiKey 
                    ? `Key: ${integration.apiKey.substring(0, 8)}...${integration.apiKey.substring(integration.apiKey.length - 4)}`
                    : 'No API key configured'
                  }
                </p>
                <div className="flex flex-wrap gap-2">
                  {!integration.apiKey && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
                      onClick={() => openApiKeyPage(integration.type)}
                    >
                      <ExternalLink className="w-3 h-3 mr-1" />
                      Get API Key
                    </Button>
                  )}
                  {integration.apiKey && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => validateIntegration(integration.id)}
                      disabled={validatingIntegrationId === integration.id}
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      {validatingIntegrationId === integration.id ? (
                        <>
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Validating...
                        </>
                      ) : (
                        <>
                          <Settings className="w-3 h-3 mr-1" />
                          Validate
                        </>
                      )}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeIntegration(integration.id)}
                    className="border-red-500/20 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <ConnectIntegrationModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onIntegrationAdded={handleAddIntegration}
      />
    </>
  );
};

export default IntegrationsSection;
