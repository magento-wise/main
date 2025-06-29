
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Bot, Brain, Sparkles, Zap, Stars } from 'lucide-react';
import AddIntegrationForm from './AddIntegrationForm';

interface ConnectIntegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIntegrationAdded: (integration: { name: string; type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai'; apiKey: string }) => void;
}

interface IntegrationType {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const integrationTypes: IntegrationType[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    icon: Bot,
    description: 'Connect OpenAI API for GPT models and advanced AI capabilities'
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    icon: Brain,
    description: 'Integrate Claude AI for intelligent conversation and analysis'
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    icon: Sparkles,
    description: 'Use Google Gemini for multimodal AI experiences'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: Zap,
    description: 'Connect DeepSeek AI for advanced reasoning and code generation'
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    icon: Stars,
    description: 'Integrate xAI Grok for real-time AI assistance'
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
                <Button
                  key={integration.id}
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
