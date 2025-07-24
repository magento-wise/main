
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Sparkles, Download, RefreshCw, Loader2, Eye } from 'lucide-react';
import { validateOpenAIApiKey } from '@/utils/apiValidation';
import { toast } from '@/hooks/use-toast';

interface DalleBannerControlsProps {
  sampleTitle: string;
  onSampleTitleChange: (value: string) => void;
  sampleCategory: string;
  onSampleCategoryChange: (value: string) => void;
  onGenerate: () => void;
  onDownload: () => void;
  onReset: () => void;
  onReview: () => void;
  isGenerating: boolean;
  hasGeneratedImage: boolean;
  disabled?: boolean;
}

const DalleBannerControls: React.FC<DalleBannerControlsProps> = ({
  sampleTitle,
  onSampleTitleChange,
  sampleCategory,
  onSampleCategoryChange,
  onGenerate,
  onDownload,
  onReset,
  onReview,
  isGenerating,
  hasGeneratedImage,
  disabled = false
}) => {

  return (
    <div className="space-y-4">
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
            disabled={isGenerating}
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
            disabled={isGenerating}
          />
        </div>
      </div>

      {/* Generation Controls */}
      <div className="flex gap-2">
        <Button
          onClick={onGenerate}
          disabled={isGenerating || (!sampleTitle && disabled)}
          className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {isGenerating ? 'Generating...' : 'Generate Banner for Article'}
        </Button>
        {hasGeneratedImage && (
          <>
            <Button
              onClick={onReview}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isGenerating}
            >
              <Eye className="w-4 h-4" />
            </Button>
            <Button
              onClick={onDownload}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isGenerating}
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              onClick={onReset}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isGenerating}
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
