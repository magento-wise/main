
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Sparkles, Download, RefreshCw } from 'lucide-react';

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
  return (
    <div className="space-y-4">
      {/* API Key Input */}
      <div>
        <Label className="text-white">OpenAI API Key</Label>
        <Input
          type="password"
          value={apiKey}
          onChange={(e) => onApiKeyChange(e.target.value)}
          placeholder="sk-..."
          className="bg-white/10 border-white/20 text-white"
        />
        <p className="text-xs text-gray-400 mt-1">
          Required for DALL-E banner generation. Your key is not stored.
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
          />
        </div>
      </div>

      {/* Generation Controls */}
      <div className="flex gap-2">
        <Button
          onClick={onGenerate}
          disabled={isGenerating || !apiKey.trim() || (!sampleTitle && disabled)}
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
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              onClick={onReset}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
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
