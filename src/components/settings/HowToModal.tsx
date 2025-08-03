
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ExternalLink, Copy } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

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

const getInstructionsForIntegration = (integrationId: string) => {
  const instructions = {
    openai: {
      steps: [
        'Go to the OpenAI Platform website',
        'Sign in to your account or create a new one',
        'Navigate to the API Keys section',
        'Click "Create new secret key"',
        'Copy the generated API key',
        'Paste it in the API Key field above'
      ],
      url: 'https://platform.openai.com/api-keys',
      note: 'Keep your API key secure and never share it publicly. OpenAI charges based on usage.'
    },
    anthropic: {
      steps: [
        'Visit the Anthropic Console',
        'Sign in to your account',
        'Go to the API Keys section',
        'Click "Create Key"',
        'Copy the generated API key',
        'Paste it in the API Key field above'
      ],
      url: 'https://console.anthropic.com/account/keys',
      note: 'Your API key should start with "sk-ant-". Anthropic charges based on usage.'
    },
    gemini: {
      steps: [
        'Go to Google AI Studio',
        'Sign in with your Google account',
        'Navigate to the API key section',
        'Click "Create API key"',
        'Copy the generated API key',
        'Paste it in the API Key field above'
      ],
      url: 'https://aistudio.google.com/app/apikey',
      note: 'Google Gemini offers free tier usage. Check their pricing for higher usage limits.'
    },
    deepseek: {
      steps: [
        'Visit the DeepSeek Platform',
        'Create an account or sign in',
        'Go to API Keys section',
        'Generate a new API key',
        'Copy the key',
        'Paste it in the API Key field above'
      ],
      url: 'https://platform.deepseek.com/api_keys',
      note: 'DeepSeek offers competitive pricing for AI inference. Check their documentation for details.'
    },
    xai: {
      steps: [
        'Go to the xAI Console',
        'Sign in to your account',
        'Navigate to API Keys',
        'Create a new API key',
        'Copy the generated key',
        'Paste it in the API Key field above'
      ],
      url: 'https://console.x.ai/team/api-keys',
      note: 'xAI Grok provides real-time AI capabilities. Ensure you have sufficient credits.'
    }
  };

  return instructions[integrationId] || instructions.openai;
};

const HowToModal = ({ integration, isOpen, onClose }: HowToModalProps) => {
  const instructions = getInstructionsForIntegration(integration.id);

  const openApiKeyPage = () => {
    window.open(instructions.url, '_blank', 'noopener,noreferrer');
  };

  const copyUrlToClipboard = () => {
    navigator.clipboard.writeText(instructions.url);
    toast({
      title: "URL Copied",
      description: "The API key URL has been copied to your clipboard"
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <integration.icon className="w-5 h-5 mr-2" />
            How to get {integration.name} API Key
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3">
            <h4 className="font-medium text-gray-200">Step-by-step instructions:</h4>
            <ol className="space-y-2">
              {instructions.steps.map((step, index) => (
                <li key={index} className="flex items-start text-sm text-gray-300">
                  <span className="bg-purple-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs mr-3 mt-0.5 flex-shrink-0">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
            <p className="text-sm text-blue-200">{instructions.note}</p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={openApiKeyPage}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Open {integration.name} Console
            </Button>
            <Button
              onClick={copyUrlToClipboard}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>

          <div className="text-xs text-gray-400 p-2 bg-white/5 rounded">
            <strong>URL:</strong> {instructions.url}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default HowToModal;
