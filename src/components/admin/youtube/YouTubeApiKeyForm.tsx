
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

interface YouTubeApiKeyFormProps {
  onSave: (apiKey: string) => void;
  isValidating: boolean;
  isSaving: boolean;
  buttonText?: string;
  buttonClassName?: string;
}

export const YouTubeApiKeyForm = ({ 
  onSave, 
  isValidating, 
  isSaving, 
  buttonText = 'Save API Key',
  buttonClassName = 'bg-green-600 hover:bg-green-700'
}: YouTubeApiKeyFormProps) => {
  const [apiKey, setApiKey] = useState('');

  const handleSave = () => {
    onSave(apiKey);
    setApiKey('');
  };

  const isProcessing = isSaving || isValidating;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="md:col-span-2 space-y-2">
        <Label htmlFor="youtube-api-key" className="text-white">YouTube API Key</Label>
        <Input
          id="youtube-api-key"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="AIzaSy..."
          className="bg-white/10 border-white/20 text-white"
          disabled={isProcessing}
        />
        <p className="text-xs text-gray-400">
          API key will be validated before saving to ensure it's working correctly.
        </p>
      </div>
      <div className="flex items-end">
        <Button 
          onClick={handleSave} 
          disabled={isProcessing || !apiKey.trim()}
          className={`w-full text-white ${buttonClassName}`}
        >
          {isValidating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Validating...
            </>
          ) : isSaving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            buttonText
          )}
        </Button>
      </div>
    </div>
  );
};
