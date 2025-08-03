
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Settings, Loader2, CheckCircle, XCircle, ExternalLink, AlertTriangle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { getApiKeyValidator } from '@/utils/apiValidation';

interface AIIntegration {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'gemini';
  apiKey: string;
  status: 'connected' | 'disconnected' | 'error' | 'saved';
}

const getApiKeyUrl = (type: string) => {
  const urls = {
    openai: 'https://platform.openai.com/api-keys',
    anthropic: 'https://console.anthropic.com/account/keys',
    gemini: 'https://aistudio.google.com/app/apikey'
  };
  return urls[type] || urls.openai;
};

const AIIntegrationsCard = () => {
  const [integrations, setIntegrations] = useState<AIIntegration[]>([
    { id: '1', name: 'OpenAI', type: 'openai', apiKey: '', status: 'disconnected' },
    { id: '2', name: 'Anthropic Claude', type: 'anthropic', apiKey: '', status: 'disconnected' },
    { id: '3', name: 'Google Gemini', type: 'gemini', apiKey: '', status: 'disconnected' },
  ]);
  
  const [validatingId, setValidatingId] = useState<string | null>(null);

  const updateApiKey = (id: string, apiKey: string) => {
    setIntegrations(prev => prev.map(integration => 
      integration.id === id 
        ? { ...integration, apiKey, status: apiKey ? 'disconnected' : 'disconnected' }
        : integration
    ));
  };

  const validateAndSaveApiKey = async (integration: AIIntegration) => {
    if (!integration.apiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key",
        variant: "destructive"
      });
      return;
    }

    setValidatingId(integration.id);

    try {
      const validator = getApiKeyValidator(integration.type);
      if (!validator) {
        // If no validator available, just save the key
        setIntegrations(prev => prev.map(i => 
          i.id === integration.id 
            ? { ...i, status: 'saved' }
            : i
        ));

        toast({
          title: "API Key Saved",
          description: `${integration.name} API key has been saved. It will be validated when used.`
        });
        return;
      }

      console.log(`Validating ${integration.name} API key...`);
      const isValid = await validator(integration.apiKey.trim());
      
      setIntegrations(prev => prev.map(i => 
        i.id === integration.id 
          ? { ...i, status: isValid ? 'connected' : 'error' }
          : i
      ));

      toast({
        title: isValid ? "Validation Successful" : "Invalid API Key",
        description: isValid 
          ? `${integration.name} API key is valid and has been saved`
          : `The provided ${integration.name} API key is not valid or doesn't have proper access`,
        variant: isValid ? "default" : "destructive"
      });
    } catch (error) {
      console.error('Validation error:', error);
      
      // Check if this is a CORS error or network issue
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isCorsError = errorMessage.includes('Failed to fetch') || 
                         errorMessage.includes('CORS') || 
                         errorMessage.includes('Network');

      if (isCorsError) {
        // For CORS errors, save the key but mark it as needing verification
        setIntegrations(prev => prev.map(i => 
          i.id === integration.id 
            ? { ...i, status: 'saved' }
            : i
        ));
        
        toast({
          title: "API Key Saved",
          description: `${integration.name} API key saved. Validation blocked by browser security - key will be verified when used.`
        });
      } else {
        setIntegrations(prev => prev.map(i => 
          i.id === integration.id 
            ? { ...i, status: 'error' }
            : i
        ));
        
        toast({
          title: "Validation Error",
          description: "Failed to validate the API key",
          variant: "destructive"
        });
      }
    } finally {
      setValidatingId(null);
    }
  };

  const openApiKeyPage = (type: string) => {
    const url = getApiKeyUrl(type);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'saved':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Settings className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'connected': return 'Validated';
      case 'saved': return 'Saved';
      case 'error': return 'Error';
      default: return 'Not Connected';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'bg-green-500';
      case 'saved': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">AI Service Integrations</CardTitle>
        <CardDescription className="text-gray-300">
          Connect your AI providers with automatic validation
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {integrations.map((integration) => (
          <div key={integration.id} className="space-y-3 p-4 bg-white/5 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {getStatusIcon(integration.status)}
                <span className="text-white font-medium">{integration.name}</span>
              </div>
              <Badge className={getStatusColor(integration.status)}>
                {getStatusText(integration.status)}
              </Badge>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor={`${integration.id}-key`} className="text-gray-300">
                API Key
              </Label>
              <div className="flex gap-2">
                <Input
                  id={`${integration.id}-key`}
                  type="password"
                  value={integration.apiKey}
                  onChange={(e) => updateApiKey(integration.id, e.target.value)}
                  placeholder={`Enter your ${integration.name} API key`}
                  className="bg-white/10 border-white/20 text-white flex-1"
                  disabled={validatingId === integration.id}
                />
                <Button
                  onClick={() => validateAndSaveApiKey(integration)}
                  disabled={validatingId === integration.id || !integration.apiKey.trim()}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {validatingId === integration.id ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Validating...
                    </>
                  ) : (
                    'Save & Validate'
                  )}
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  {integration.status === 'saved' 
                    ? 'API key saved. Will be validated when used in practice.'
                    : 'API key will be validated before saving to ensure it\'s working correctly.'
                  }
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
                  onClick={() => openApiKeyPage(integration.type)}
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Get {integration.name} API Key
                </Button>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default AIIntegrationsCard;
