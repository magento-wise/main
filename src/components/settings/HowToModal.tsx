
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

const getInstructions = (integrationType: string) => {
  switch (integrationType) {
    case 'openai':
      return {
        steps: [
          'Go to OpenAI Platform (platform.openai.com)',
          'Sign in to your account or create one',
          'Navigate to API Keys section',
          'Click "Create new secret key"',
          'Copy the API key (it starts with "sk-")',
          'Paste it in the API Key field above'
        ],
        link: 'https://platform.openai.com/api-keys',
        linkText: 'OpenAI API Keys'
      };
    case 'anthropic':
      return {
        steps: [
          'Go to Anthropic Console (console.anthropic.com)',
          'Sign in to your account or create one',
          'Navigate to API Keys section',
          'Click "Create Key"',
          'Copy the API key',
          'Paste it in the API Key field above'
        ],
        link: 'https://console.anthropic.com/',
        linkText: 'Anthropic Console'
      };
    case 'gemini':
      return {
        steps: [
          'Go to Google AI Studio (aistudio.google.com)',
          'Sign in with your Google account',
          'Click "Get API key"',
          'Create a new API key or use existing one',
          'Copy the API key',
          'Paste it in the API Key field above'
        ],
        link: 'https://aistudio.google.com/app/apikey',
        linkText: 'Google AI Studio'
      };
    case 'deepseek':
      return {
        steps: [
          'Go to DeepSeek Platform (platform.deepseek.com)',
          'Sign in to your account or create one',
          'Navigate to API Keys section',
          'Click "Create API Key"',
          'Copy the API key',
          'Paste it in the API Key field above'
        ],
        link: 'https://platform.deepseek.com/',
        linkText: 'DeepSeek Platform'
      };
    case 'xai':
      return {
        steps: [
          'Go to xAI Console (console.x.ai)',
          'Sign in to your account or create one',
          'Navigate to API Keys section',
          'Click "Create new API key"',
          'Copy the API key',
          'Paste it in the API Key field above'
        ],
        link: 'https://console.x.ai/',
        linkText: 'xAI Console'
      };
    default:
      return {
        steps: ['Please refer to the provider documentation for API key instructions'],
        link: '',
        linkText: ''
      };
  }
};

const HowToModal = ({ integration, isOpen, onClose }: HowToModalProps) => {
  const instructions = getInstructions(integration.id);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle>How to get {integration.name} API Key</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <ol className="space-y-2 text-sm text-gray-300">
            {instructions.steps.map((step, index) => (
              <li key={index} className="flex">
                <span className="bg-purple-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs mr-3 flex-shrink-0 mt-0.5">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          {instructions.link && (
            <Button
              variant="outline"
              className="w-full border-white/10 text-white hover:bg-white/5"
              onClick={() => window.open(instructions.link, '_blank')}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Open {instructions.linkText}
            </Button>
          )}

          <Button
            onClick={onClose}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white"
          >
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default HowToModal;
