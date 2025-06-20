
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Image, Settings } from 'lucide-react';
import { useAutomaticBannerGeneration } from '@/hooks/useAutomaticBannerGeneration';
import { Badge } from '@/components/ui/badge';

const AutomaticBannerControls: React.FC = () => {
  const { 
    isGenerating, 
    generateBannersForExistingArticles,
    checkMissingBanners 
  } = useAutomaticBannerGeneration();

  const handleGenerateBanners = async () => {
    await generateBannersForExistingArticles(10);
  };

  const handleCheckMissing = async () => {
    await checkMissingBanners();
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <Image className="w-5 h-5 mr-2" />
            Automatic Banner Generation
          </div>
          <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/20">
            AI-Powered
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-gray-300">
          Generate custom banners for your articles using AI based on your brand settings and article content.
        </div>
        
        <div className="flex gap-3">
          <Button
            onClick={handleGenerateBanners}
            disabled={isGenerating}
            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            {isGenerating ? 'Generating...' : 'Generate Missing Banners'}
          </Button>
          
          <Button
            onClick={handleCheckMissing}
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <Settings className="w-4 h-4 mr-2" />
            Check & Auto-Generate
          </Button>
        </div>
        
        <div className="text-xs text-gray-400">
          Banners are generated using your banner settings and article content. 
          Make sure your OpenAI API key is configured in integrations.
        </div>
      </CardContent>
    </Card>
  );
};

export default AutomaticBannerControls;
