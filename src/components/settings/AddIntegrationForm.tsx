
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, HelpCircle, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import HowToModal from './HowToModal';
import { getApiKeyValidator } from '@/utils/apiValidation';

interface IntegrationType {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

interface AddIntegrationFormProps {
  integration: IntegrationType;
  onBack: () => void;
  onClose: () => void;
  onIntegrationAdded: (integration: { name: string; type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'youtube' | 'resend'; apiKey: string }) => void;
}

const AddIntegrationForm = ({ integration, onBack, onClose, onIntegrationAdded }: AddIntegrationFormProps) => {
  const [name, setName] = useState(integration.name);
  const [apiKey, setApiKey] = useState('');
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !apiKey.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in both the name and API key fields.",
        variant: "destructive"
      });
      return;
    }

    setIsValidating(true);
    
    try {
      // Validate API key if validator is available
      const validator = getApiKeyValidator(integration.id);
      if (validator) {
        console.log(`Validating ${integration.name} API key...`);
        const isValid = await validator(apiKey.trim());
        
        if (!isValid) {
          toast({
            title: "Invalid API Key",
            description: `The provided ${integration.name} API key is not valid or doesn't have proper access.`,
            variant: "destructive"
          });
          return;
        }
        
        console.log(`${integration.name} API key validation successful`);
      }

      setIsLoading(true);
      
      // Simulate API call - replace with actual integration logic
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Add the integration to the parent component
      onIntegrationAdded({
        name: name.trim(),
        type: integration.id as 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'youtube' | 'resend',
        apiKey: apiKey.trim()
      });
      
      toast({
        title: "Integration Added",
        description: `${name} has been successfully connected to your account.`
      });
      
      onClose();
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: "Failed to connect the integration. Please check your API key and try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setIsValidating(false);
    }
  };

  const isProcessing = isLoading || isValidating;

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-gray-400 hover:text-white p-1"
            disabled={isProcessing}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <integration.icon className="w-5 h-5" />
          <span className="font-medium">{integration.name}</span>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name" className="text-gray-300">
            Integration Name
          </Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-slate-800 border-white/10 text-white"
            placeholder={`My ${integration.name} Integration`}
            disabled={isProcessing}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="apiKey" className="text-gray-300">
              API Key
            </Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsHowToOpen(true)}
              className="text-blue-400 hover:text-blue-300 text-xs p-1"
              disabled={isProcessing}
            >
              <HelpCircle className="w-3 h-3 mr-1" />
              How to get API key
            </Button>
          </div>
          <Input
            id="apiKey"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="bg-slate-800 border-white/10 text-white"
            placeholder="Enter your API key"
            disabled={isProcessing}
          />
          {getApiKeyValidator(integration.id) && (
            <p className="text-xs text-gray-400">
              API key will be validated before saving to ensure it's working correctly.
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="flex-1 border-white/10 text-white hover:bg-white/5"
            disabled={isProcessing}
          >
            Back
          </Button>
          <Button
            type="submit"
            disabled={isProcessing}
            className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isValidating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Validating...
              </>
            ) : isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Connecting...
              </>
            ) : (
              'Connect'
            )}
          </Button>
        </div>
      </form>

      <HowToModal 
        integration={integration}
        isOpen={isHowToOpen}
        onClose={() => setIsHowToOpen(false)}
      />
    </>
  );
};

export default AddIntegrationForm;
