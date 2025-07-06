import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Image, Download } from 'lucide-react';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';

interface ArticleBannerPreviewProps {
  articleId: string;
  articleTitle: string;
  articleSummary: string;
  channelName?: string;
  onBannerGenerated?: (bannerUrl: string) => void;
}

const ArticleBannerPreview: React.FC<ArticleBannerPreviewProps> = ({
  articleId,
  articleTitle,
  articleSummary,
  channelName,
  onBannerGenerated
}) => {
  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      console.log('Banner generated successfully for article:', articleId);
      onBannerGenerated?.(bannerUrl);
    }
  });

  const isGenerating = generatingArticles.has(articleId);

  return (
    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-purple-600/30 rounded-full flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-purple-400" />
        </div>
        <div>
          <p className="text-white text-sm font-medium">AI Banner Generation</p>
          <p className="text-gray-400 text-xs">Generate custom banner for this article</p>
        </div>
      </div>
      
      <Button
        onClick={() => generateBannerForArticle(articleId, articleTitle)}
        disabled={isGenerating}
        size="sm"
        className="bg-purple-600 hover:bg-purple-700 text-white"
      >
        {isGenerating ? (
          <>
            <Sparkles className="w-3 h-3 mr-1 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Sparkles className="w-3 h-3 mr-1" />
            Generate Banner
          </>
        )}
      </Button>
    </div>
  );
};

export default ArticleBannerPreview;