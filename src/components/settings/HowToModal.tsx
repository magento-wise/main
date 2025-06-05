
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ExternalLink } from 'lucide-react';

interface IntegrationType {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

interface HowToModalProps {
  integration: IntegrationType;
  isOpen: boolean;
  onClose: () => void;
}

const getInstructions = (integrationId: string) => {
  const instructions = {
    openai: {
      title: 'How to get your OpenAI API Key',
      steps: [
        'Go to the OpenAI Platform website',
        'Sign in to your OpenAI account or create one',
        'Navigate to the API section',
        'Click on "View API keys" or "Create new secret key"',
        'Copy your API key and paste it in the field above'
      ],
      link: 'https://platform.openai.com/api-keys',
      linkText: 'Go to OpenAI API Keys'
    },
    anthropic: {
      title: 'How to get your Anthropic API Key',
      steps: [
        'Visit the Anthropic Console',
        'Sign in to your Anthropic account',
        'Go to the API Keys section',
        'Create a new API key',
        'Copy the key and use it in the integration form'
      ],
      link: 'https://console.anthropic.com/',
      linkText: 'Go to Anthropic Console'
    },
    gemini: {
      title: 'How to get your Google Gemini API Key',
      steps: [
        'Go to Google AI Studio',
        'Sign in with your Google account',
        'Navigate to API keys section',
        'Create a new API key',
        'Copy the generated key for use in this integration'
      ],
      link: 'https://aistudio.google.com/app/apikey',
      linkText: 'Go to Google AI Studio'
    }
  };

  return instructions[integrationId as keyof typeof instructions] || instructions.openai;
};

const HowToModal = ({ integration, isOpen, onClose }: HowToModalProps) => {
  const instructions = getInstructions(integration.id);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <integration.icon className="w-5 h-5" />
            {instructions.title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <ol className="space-y-2 text-sm text-gray-300">
            {instructions.steps.map((step, index) => (
              <li key={index} className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-purple-600 text-white rounded-full flex items-center justify-center text-xs">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/10 text-white hover:bg-white/5"
            >
              Close
            </Button>
            <Button
              asChild
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
            >
              <a href={instructions.link} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                {instructions.linkText}
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default HowToModal;
