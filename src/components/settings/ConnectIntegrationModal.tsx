
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Bot, Brain, Sparkles, Zap, Stars, ExternalLink, Mail, Youtube } from 'lucide-react';
import AddIntegrationForm from './AddIntegrationForm';

interface ConnectIntegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIntegrationAdded: (integration: { name: string; type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'youtube' | 'resend'; apiKey: string }) => void;
}

interface IntegrationType {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  apiKeyUrl: string;
}

const integrationTypes: IntegrationType[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    icon: Bot,
    description: 'Connect OpenAI API for GPT models and advanced AI capabilities',
    apiKeyUrl: 'https://platform.openai.com/api-keys'
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    icon: Brain,
    description: 'Integrate Claude AI for intelligent conversation and analysis',
    apiKeyUrl: 'https://console.anthropic.com/account/keys'
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    icon: Sparkles,
    description: 'Use Google Gemini for multimodal AI experiences',
    apiKeyUrl: 'https://aistudio.google.com/app/apikey'
  },
  {
    id: 'youtube',
    name: 'YouTube Data API',
    icon: Youtube,
    description: 'Connect YouTube Data API v3 for video monitoring and channel analytics',
    apiKeyUrl: 'https://console.cloud.google.com/apis/credentials'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: Zap,
    description: 'Connect DeepSeek AI for advanced reasoning and code generation',
    apiKeyUrl: 'https://platform.deepseek.com/api_keys'
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    icon: Stars,
    description: 'Integrate xAI Grok for real-time AI assistance',
    apiKeyUrl: 'https://console.x.ai/team/api-keys'
  },
  {
    id: 'resend',
    name: 'Resend',
    icon: Mail,
    description: 'Connect Resend for reliable email delivery and automation',
    apiKeyUrl: 'https://resend.com/api-keys'
  }
];

const ConnectIntegrationModal = ({ isOpen, onClose, onIntegrationAdded }: ConnectIntegrationModalProps) => {
  const [selectedIntegration, setSelectedIntegration] = useState<IntegrationType | null>(null);

  const handleIntegrationSelect = (integration: IntegrationType) => {
    setSelectedIntegration(integration);
  };

  const handleBack = () => {
    setSelectedIntegration(null);
  };

  const handleClose = () => {
    setSelectedIntegration(null);
    onClose();
  };

  const openApiKeyPage = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle>
            {selectedIntegration ? `Add A ${selectedIntegration.name}` : 'Connect An Integration'}
          </DialogTitle>
        </DialogHeader>

        {!selectedIntegration ? (
          <div className="space-y-4">
            <p className="text-gray-300 text-sm">
              Choose an AI service to integrate with your account
            </p>
            <div className="space-y-2">
              {integrationTypes.map((integration) => (
                <div key={integration.id} className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left h-auto p-4 border-white/10 hover:bg-white/5"
                    onClick={() => handleIntegrationSelect(integration)}
                  >
                    <integration.icon className="w-5 h-5 mr-3 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium text-white">{integration.name}</div>
                      <div className="text-sm text-gray-400">{integration.description}</div>
                    </div>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                    onClick={() => openApiKeyPage(integration.apiKeyUrl)}
                  >
                    <ExternalLink className="w-3 h-3 mr-2" />
                    Get {integration.name} API Key
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <AddIntegrationForm 
            integration={selectedIntegration}
            onBack={handleBack}
            onClose={handleClose}
            onIntegrationAdded={onIntegrationAdded}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ConnectIntegrationModal;
