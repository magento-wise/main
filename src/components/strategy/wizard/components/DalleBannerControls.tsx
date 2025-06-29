
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Sparkles, Download, RefreshCw, Loader2 } from 'lucide-react';
import { validateOpenAIApiKey } from '@/utils/apiValidation';
import { toast } from '@/hooks/use-toast';

interface DalleBannerControlsProps {
  apiKey: string;
  onApiKeyChange: (value: string) => void;
  sampleTitle: string;
  onSampleTitleChange: (value: string) => void;
  sampleCategory: string;
  onSampleCategoryChange: (value: string) => void;
  onGenerate: () => void;
  onDownload: () => void;
  onReset: () => void;
  isGenerating: boolean;
  hasGeneratedImage: boolean;
  disabled?: boolean;
}

const DalleBannerControls: React.FC<DalleBannerControlsProps> = ({
  apiKey,
  onApiKeyChange,
  sampleTitle,
  onSampleTitleChange,
  sampleCategory,
  onSampleCategoryChange,
  onGenerate,
  onDownload,
  onReset,
  isGenerating,
  hasGeneratedImage,
  disabled = false
}) => {
  const [isValidatingKey, setIsValidatingKey] = React.useState(false);

  const handleApiKeyBlur = async () => {
    if (!apiKey || !apiKey.trim()) return;

    setIsValidatingKey(true);
    try {
      const isValid = await validateOpenAIApiKey(apiKey.trim());
      if (!isValid) {
        toast({
          title: "Invalid API Key",
          description: "The provided OpenAI API key is not valid or doesn't have proper access.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error validating API key:', error);
    } finally {
      setIsValidatingKey(false);
    }
  };

  const isProcessing = isGenerating || isValidatingKey;

  return (
    <div className="space-y-4">
      {/* API Key Input */}
      <div>
        <Label className="text-white">OpenAI API Key</Label>
        <div className="relative">
          <Input
            type="password"
            value={apiKey}
            onChange={(e) => onApiKeyChange(e.target.value)}
            onBlur={handleApiKeyBlur}
            placeholder="sk-..."
            className="bg-white/10 border-white/20 text-white"
            disabled={isProcessing}
          />
          {isValidatingKey && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
            </div>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-1">
          Your API key will be validated automatically. It is not stored permanently.
        </p>
      </div>

      {/* Article Info Display (Read-only when using existing articles) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label className="text-white">Article Title</Label>
          <Input
            value={sampleTitle}
            onChange={(e) => onSampleTitleChange(e.target.value)}
            className="bg-white/10 border-white/20 text-white"
            readOnly={sampleTitle !== '' && disabled}
            placeholder={disabled ? "Select an article above" : "Enter article title"}
            disabled={isProcessing}
          />
        </div>
        <div>
          <Label className="text-white">Category</Label>
          <Input
            value={sampleCategory}
            onChange={(e) => onSampleCategoryChange(e.target.value)}
            className="bg-white/10 border-white/20 text-white"
            readOnly={sampleCategory !== '' && disabled}
            placeholder={disabled ? "Category from selected article" : "Enter category"}
            disabled={isProcessing}
          />
        </div>
      </div>

      {/* Generation Controls */}
      <div className="flex gap-2">
        <Button
          onClick={onGenerate}
          disabled={isProcessing || !apiKey.trim() || (!sampleTitle && disabled)}
          className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {isGenerating ? 'Generating...' : 'Generate Banner for Article'}
        </Button>
        {hasGeneratedImage && (
          <>
            <Button
              onClick={onDownload}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isProcessing}
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              onClick={onReset}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isProcessing}
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </>
        )}
      </div>

      {disabled && !sampleTitle && (
        <p className="text-sm text-yellow-400">
          Please select an article from the dropdown above to generate a banner.
        </p>
      )}
    </div>
  );
};

export default DalleBannerControls;
