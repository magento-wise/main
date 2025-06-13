
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Settings } from 'lucide-react';
import useDalleBannerGeneration from '@/hooks/useDalleBannerGeneration';
import DalleBannerSettings from './DalleBannerSettings';
import DalleBannerControls from './DalleBannerControls';
import DalleBannerStatus from './DalleBannerStatus';

interface BrandSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  style: 'modern' | 'professional' | 'minimal' | 'creative' | 'tech' | 'corporate';
  industry: string;
  mood: 'energetic' | 'calm' | 'sophisticated' | 'playful' | 'authoritative';
  visualElements: string[];
  brandPersonality: string[];
}

interface DALLEBrandExtension {
  imageStyle: 'abstract' | 'geometric' | 'organic' | 'tech' | 'artistic';
  colorIntensity: 'subtle' | 'moderate' | 'vibrant';
  complexityLevel: 'simple' | 'moderate' | 'complex';
  preferredElements: string[];
  avoidElements: string[];
  inspirationKeywords: string[];
}

interface DalleBannerPreviewProps {
  brandSettings: BrandSettings;
}

const defaultDALLESettings: DALLEBrandExtension = {
  imageStyle: 'abstract',
  colorIntensity: 'moderate',
  complexityLevel: 'moderate',
  preferredElements: ['geometric shapes', 'abstract patterns'],
  avoidElements: ['text', 'people', 'logos'],
  inspirationKeywords: []
};

const DalleBannerPreview: React.FC<DalleBannerPreviewProps> = ({ brandSettings }) => {
  const [apiKey, setApiKey] = useState('');
  const [sampleTitle, setSampleTitle] = useState('Advanced Marketing Strategies for Business Growth');
  const [sampleCategory, setSampleCategory] = useState('marketing');
  const [dalleSettings, setDALLESettings] = useState<DALLEBrandExtension>(defaultDALLESettings);
  const [showSettings, setShowSettings] = useState(false);

  const {
    generateBanner,
    resetGeneration,
    isGenerating,
    generatedImageUrl,
    generationStatus,
    usageCount
  } = useDalleBannerGeneration({
    onGenerationComplete: (imageUrl) => {
      console.log('Banner generated:', imageUrl);
    },
    onGenerationError: (error) => {
      console.error('Generation error:', error);
    }
  });

  const handleGeneratePreview = async () => {
    if (!apiKey.trim()) {
      return;
    }

    const articleData = {
      title: sampleTitle,
      category: sampleCategory,
      content: 'Sample content for banner generation'
    };

    await generateBanner(articleData, brandSettings, dalleSettings, apiKey);
  };

  const downloadImage = async () => {
    if (!generatedImageUrl) return;

    try {
      const response = await fetch(generatedImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `banner-${sampleCategory}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Sparkles className="w-5 h-5 mr-2" />
              DALL-E Banner Preview
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/20">
                Generated: {usageCount}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSettings(!showSettings)}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Settings className="w-4 h-4 mr-1" />
                Settings
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <DalleBannerControls
            apiKey={apiKey}
            onApiKeyChange={setApiKey}
            sampleTitle={sampleTitle}
            onSampleTitleChange={setSampleTitle}
            sampleCategory={sampleCategory}
            onSampleCategoryChange={setSampleCategory}
            onGenerate={handleGeneratePreview}
            onDownload={downloadImage}
            onReset={resetGeneration}
            isGenerating={isGenerating}
            hasGeneratedImage={!!generatedImageUrl}
          />

          <DalleBannerStatus
            generationStatus={generationStatus}
            generatedImageUrl={generatedImageUrl}
            isGenerating={isGenerating}
          />
        </CardContent>
      </Card>

      {/* Advanced Settings */}
      {showSettings && (
        <DalleBannerSettings
          settings={dalleSettings}
          onSettingsChange={setDALLESettings}
          onPreviewGenerate={handleGeneratePreview}
          isGenerating={isGenerating}
        />
      )}
    </div>
  );
};

export default DalleBannerPreview;
