
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Settings, FileText, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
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
  const { user } = useAuth();
  const [apiKey, setApiKey] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState<string>('');
  const [dalleSettings, setDALLESettings] = useState<DALLEBrandExtension>(defaultDALLESettings);
  const [showSettings, setShowSettings] = useState(false);

  // Fetch existing articles
  const { data: articles, isLoading: articlesLoading } = useQuery({
    queryKey: ['user-articles', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('articles')
        .select('id, title, category, excerpt, content')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data || [];
    },
    enabled: !!user
  });

  const selectedArticle = articles?.find(article => article.id === selectedArticleId);

  const {
    generateBanner,
    resetGeneration,
    isGenerating,
    generatedImageUrl,
    generationStatus,
    usageCount
  } = useDalleBannerGeneration({
    onGenerationComplete: (imageUrl) => {
      console.log('Banner generated for article:', selectedArticle?.title, imageUrl);
    },
    onGenerationError: (error) => {
      console.error('Generation error:', error);
    }
  });

  const handleGeneratePreview = async () => {
    if (!apiKey.trim() || !selectedArticle) {
      return;
    }

    const articleData = {
      title: selectedArticle.title,
      category: selectedArticle.category || 'general',
      content: selectedArticle.content || selectedArticle.excerpt || ''
    };

    await generateBanner(articleData, brandSettings, dalleSettings, apiKey);
  };

  const downloadImage = async () => {
    if (!generatedImageUrl || !selectedArticle) return;

    try {
      const response = await fetch(generatedImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `banner-${selectedArticle.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  // Show message if no articles exist
  if (!articlesLoading && (!articles || articles.length === 0)) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <AlertCircle className="w-5 h-5 mr-2 text-yellow-400" />
            Banner Preview Unavailable
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-300 mb-2">
            Banner preview is only available after you have generated at least one article.
          </p>
          <p className="text-sm text-gray-400">
            Please create some articles first, then return here to generate custom banners.
          </p>
        </CardContent>
      </Card>
    );
  }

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
          {articlesLoading ? (
            <div className="text-center py-4 text-gray-400">Loading articles...</div>
          ) : (
            <>
              {/* Article Selection */}
              <div>
                <label className="text-white text-sm font-medium mb-2 block">
                  Select Article for Banner Generation
                </label>
                <Select value={selectedArticleId} onValueChange={setSelectedArticleId}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue placeholder="Choose an article..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/20">
                    {articles?.map((article) => (
                      <SelectItem 
                        key={article.id} 
                        value={article.id}
                        className="text-white hover:bg-white/10"
                      >
                        <div className="flex flex-col items-start">
                          <span className="font-medium">{article.title}</span>
                          {article.category && (
                            <span className="text-xs text-gray-400">{article.category}</span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Show selected article details */}
              {selectedArticle && (
                <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                  <h4 className="text-white font-medium mb-1">Selected Article:</h4>
                  <p className="text-gray-300 text-sm">{selectedArticle.title}</p>
                  {selectedArticle.excerpt && (
                    <p className="text-gray-400 text-xs mt-1 line-clamp-2">
                      {selectedArticle.excerpt}
                    </p>
                  )}
                </div>
              )}

              <DalleBannerControls
                apiKey={apiKey}
                onApiKeyChange={setApiKey}
                sampleTitle={selectedArticle?.title || ''}
                onSampleTitleChange={() => {}} // Read-only for existing articles
                sampleCategory={selectedArticle?.category || ''}
                onSampleCategoryChange={() => {}} // Read-only for existing articles
                onGenerate={handleGeneratePreview}
                onDownload={downloadImage}
                onReset={resetGeneration}
                isGenerating={isGenerating}
                hasGeneratedImage={!!generatedImageUrl}
                disabled={!selectedArticleId}
              />

              <DalleBannerStatus
                generationStatus={generationStatus}
                generatedImageUrl={generatedImageUrl}
                isGenerating={isGenerating}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Advanced Settings */}
      {showSettings && articles && articles.length > 0 && (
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
