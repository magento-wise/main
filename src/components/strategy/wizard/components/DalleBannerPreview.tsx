
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Image, Download, RefreshCw, Settings, Eye } from 'lucide-react';
import useDalleBannerGeneration from '@/hooks/useDalleBannerGeneration';
import DalleBannerSettings from './DalleBannerSettings';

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
          {/* API Key Input */}
          <div>
            <Label className="text-white">OpenAI API Key</Label>
            <Input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="bg-white/10 border-white/20 text-white"
            />
            <p className="text-xs text-gray-400 mt-1">
              Required for DALL-E banner generation. Your key is not stored.
            </p>
          </div>

          {/* Sample Article Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Sample Article Title</Label>
              <Input
                value={sampleTitle}
                onChange={(e) => setSampleTitle(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
            <div>
              <Label className="text-white">Category</Label>
              <Input
                value={sampleCategory}
                onChange={(e) => setSampleCategory(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>

          {/* Generation Controls */}
          <div className="flex gap-2">
            <Button
              onClick={handleGeneratePreview}
              disabled={isGenerating || !apiKey.trim()}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {isGenerating ? 'Generating...' : 'Generate Preview Banner'}
            </Button>
            {generatedImageUrl && (
              <>
                <Button
                  onClick={downloadImage}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <Download className="w-4 h-4" />
                </Button>
                <Button
                  onClick={resetGeneration}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>

          {/* Status */}
          {generationStatus && (
            <div className="text-center text-gray-300 text-sm">
              {generationStatus}
            </div>
          )}

          {/* Generated Image Preview */}
          {generatedImageUrl && (
            <div className="border border-white/20 rounded-lg overflow-hidden">
              <img
                src={generatedImageUrl}
                alt="Generated banner"
                className="w-full h-auto"
                style={{ maxHeight: '400px', objectFit: 'contain' }}
              />
            </div>
          )}

          {!generatedImageUrl && !isGenerating && (
            <div className="border border-dashed border-white/20 rounded-lg p-8 text-center">
              <Image className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">
                Generated banner will appear here
              </p>
            </div>
          )}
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
