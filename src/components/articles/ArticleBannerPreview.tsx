import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sparkles, Image, Download, Eye, ZoomIn } from 'lucide-react';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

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
  const { user } = useAuth();
  const [existingBanner, setExistingBanner] = useState<any>(null);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      console.log('Banner generated successfully for article:', articleId);
      onBannerGenerated?.(bannerUrl);
      // Refresh banner data after generation
      loadExistingBanner();
    }
  });

  // Load existing banner for this article
  const loadExistingBanner = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('article_banners')
        .select('*')
        .eq('article_id', articleId)
        .eq('user_id', user.id)
        .eq('generation_status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error loading banner:', error);
      } else {
        setExistingBanner(data);
      }
    } catch (error) {
      console.error('Error loading existing banner:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExistingBanner();
  }, [articleId, user?.id]);

  const isGenerating = generatingArticles.has(articleId);
  
  const downloadBanner = () => {
    if (existingBanner?.banner_url) {
      const link = document.createElement('a');
      link.href = existingBanner.banner_url;
      link.download = `banner-${articleTitle.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
      link.click();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-purple-600/30 rounded-full flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
          </div>
          <div>
            <p className="text-white text-sm font-medium">Loading banner...</p>
            <p className="text-gray-400 text-xs">Checking for existing banner</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-purple-600/30 rounded-full flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <div>
            <p className="text-white text-sm font-medium">AI Banner Generation</p>
            <p className="text-gray-400 text-xs">
              {existingBanner ? 'Banner created - view or regenerate' : 'Generate custom banner for this article'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Show existing banner thumbnail and review button */}
          {existingBanner && (
            <>
              <div 
                className="relative w-12 h-8 rounded overflow-hidden cursor-pointer group border border-white/20 hover:border-white/40 transition-colors"
                onClick={() => setShowBannerModal(true)}
              >
                <img 
                  src={existingBanner.banner_url} 
                  alt={`Banner for ${articleTitle}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                  <ZoomIn className="w-3 h-3 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <Badge className="absolute -top-1 -right-1 bg-green-600 text-white text-[10px] px-1">✓</Badge>
              </div>
              
              <Button
                onClick={() => setShowBannerModal(true)}
                size="sm"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Eye className="w-3 h-3 mr-1" />
                Review
              </Button>
            </>
          )}
          
          {/* Generate/Regenerate button */}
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
                {existingBanner ? 'Regenerate' : 'Generate Banner'}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Banner Review Modal */}
      {existingBanner && (
        <Dialog open={showBannerModal} onOpenChange={setShowBannerModal}>
          <DialogContent className="max-w-4xl bg-black/90 border-white/20">
            <DialogHeader>
              <DialogTitle className="text-white">Banner Review - {articleTitle}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="relative">
                <img 
                  src={existingBanner.banner_url} 
                  alt={`Banner for ${articleTitle}`}
                  className="w-full h-auto rounded-lg border border-white/10"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-300 space-y-1">
                  <p><span className="text-white">Generated:</span> {new Date(existingBanner.created_at).toLocaleString()}</p>
                  <p><span className="text-white">Service:</span> {existingBanner.ai_service_used || 'DALL-E'}</p>
                  <p><span className="text-white">Size:</span> {existingBanner.banner_width || 1792}x{existingBanner.banner_height || 1024}px</p>
                  {existingBanner.banner_prompt && (
                    <p><span className="text-white">Prompt:</span> {existingBanner.banner_prompt.substring(0, 100)}...</p>
                  )}
                </div>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={downloadBanner}
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    <Download className="w-3 h-3 mr-1" />
                    Download
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowBannerModal(false);
                      generateBannerForArticle(articleId, articleTitle);
                    }}
                    disabled={isGenerating}
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    <Sparkles className="w-3 h-3 mr-1" />
                    Regenerate
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default ArticleBannerPreview;