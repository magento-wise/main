import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  ImageIcon, 
  RefreshCw, 
  AlertTriangle, 
  Loader2,
  Download,
  ZoomIn,
  Eye
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useArticleBanners, ArticleBanner } from '@/hooks/useArticleBanners';
import { useBannerSettings } from '@/hooks/useBannerSettings';
import { EnhancedDalleBannerService } from '@/services/EnhancedDalleBannerService';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ArticleBannerThumbnailProps {
  articleId: string;
  articleTitle: string;
  articleContent: string;
  articleCategory?: string;
  customerId: string;
  onBannerGenerated?: () => void;
}

export const ArticleBannerThumbnail = ({ 
  articleId, 
  articleTitle, 
  articleContent, 
  articleCategory = '',
  customerId,
  onBannerGenerated 
}: ArticleBannerThumbnailProps) => {
  const { user } = useAuth();
  const [showFullSize, setShowFullSize] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [userTokenBalance, setUserTokenBalance] = useState(0);
  const [latestBanner, setLatestBanner] = useState<ArticleBanner | null>(null);
  
  const { loading, getArticleBanner, createArticleBanner } = useArticleBanners();
  const bannerSettings = (useBannerSettings(customerId) as any)?.settings || {};

  // Fetch banner for this article
  useEffect(() => {
    const fetchBanner = async () => {
      if (articleId) {
        const banner = await getArticleBanner(articleId);
        setLatestBanner(banner);
      }
    };
    fetchBanner();
  }, [articleId, getArticleBanner]);
  
  // Fetch user token balance
  useEffect(() => {
    const fetchTokenBalance = async () => {
      if (!user?.id) return;
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('token_balance')
        .eq('id', user.id)
        .single();
        
      if (profile) {
        setUserTokenBalance(profile.token_balance || 0);
      }
    };
    
    fetchTokenBalance();
  }, [user?.id]);

  const generateBanner = async () => {
    if (!user?.id || !bannerSettings) {
      toast.error('User settings not available');
      return;
    }

    // Check token balance (estimated cost: 20 tokens)
    const estimatedCost = 20;
    if (userTokenBalance < estimatedCost) {
      toast.error(`Insufficient tokens. Need ${estimatedCost} tokens for banner generation.`);
      return;
    }

    setIsGenerating(true);
    
    try {
      // Get OpenAI API key from secrets
      const { data: secrets } = await supabase.functions.invoke('get-secrets', {
        body: { keys: ['OPENAI_API_KEY'] }
      });
      
      if (!secrets?.OPENAI_API_KEY) {
        toast.error('OpenAI API key not configured');
        return;
      }

      const bannerService = new EnhancedDalleBannerService(secrets.OPENAI_API_KEY);
      
      const articleData = {
        id: articleId,
        title: articleTitle,
        category: articleCategory,
        content: articleContent,
        topic: articleCategory,
        excerpt: articleContent.substring(0, 200)
      };

      const result = await bannerService.generateBannerWithUserSettings(
        articleData,
        bannerSettings
      );

      if (result) {
        // Create banner record in database
        const bannerRecord = await createArticleBanner(articleId, {
          banner_url: result.imageUrl,
          banner_prompt: result.bannerPrompt,
          ai_service_used: 'dalle',
          generation_status: 'completed',
          generation_completed_at: new Date().toISOString(),
          banner_width: 1536,
          banner_height: 1024,
          file_format: 'png'
        });

        // Deduct tokens
        await supabase.from('token_transactions').insert({
          user_id: user.id,
          transaction_type: 'usage',
          amount: -estimatedCost,
          balance_after: userTokenBalance - estimatedCost,
          description: `Banner generation for article: ${articleTitle}`,
          metadata: {
            article_id: articleId,
            service_used: 'dalle',
            banner_id: bannerRecord?.id
          }
        });

        // Record AI service usage
        await supabase.from('ai_service_usage').insert({
          user_id: user.id,
          service_name: 'DALL-E',
          usage_type: 'image_generation',
          content_type: 'banner',
          content_id: articleId,
          tokens_consumed: estimatedCost,
          cost_usd: estimatedCost * 0.05,
          metadata: {
            article_title: articleTitle,
            banner_prompt: result.bannerPrompt
          }
        });

        setUserTokenBalance(prev => prev - estimatedCost);
        toast.success('Banner generated successfully!');
        
        // Refresh banner data
        const updatedBanner = await getArticleBanner(articleId);
        setLatestBanner(updatedBanner);
        
        onBannerGenerated?.();
      }
    } catch (error) {
      console.error('Banner generation failed:', error);
      toast.error('Failed to generate banner');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateBanner = () => {
    const estimatedCost = 20;
    if (userTokenBalance < estimatedCost) {
      toast.error(`Not enough tokens. Need ${estimatedCost} tokens to regenerate banner.`);
      return;
    }
    
    generateBanner();
  };

  const downloadBanner = () => {
    if (latestBanner?.banner_url) {
      const link = document.createElement('a');
      link.href = latestBanner.banner_url;
      link.download = `banner-${articleTitle.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
      link.click();
    }
  };

  if (loading) {
    return (
      <div className="w-24 h-16 bg-white/5 rounded-lg flex items-center justify-center">
        <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
      </div>
    );
  }

  // No banner exists
  if (!latestBanner) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-24 h-16 bg-white/5 rounded-lg border border-white/10 flex items-center justify-center">
          <span className="text-gray-400 text-lg">🎨</span>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={generateBanner}
          disabled={isGenerating || userTokenBalance < 20}
          className="border-white/20 text-white hover:bg-white/10"
        >
          {isGenerating ? (
            <Loader2 className="w-3 h-3 animate-spin mr-1" />
          ) : null}
          Generate
        </Button>
      </div>
    );
  }

  // Banner exists
  return (
    <>
      <div className="flex items-center gap-2">
        {/* Thumbnail */}
        <div 
          className="relative w-24 h-16 rounded-lg overflow-hidden cursor-pointer group border border-white/10 hover:border-white/20 transition-colors"
          onClick={() => setShowFullSize(true)}
        >
          <img 
            src={latestBanner.banner_url} 
            alt={`Banner for ${articleTitle}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
            <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          
          {/* Status indicator */}
          {latestBanner.generation_status === 'completed' && (
            <Badge className="absolute -top-1 -right-1 bg-green-600 text-white text-xs px-1">✓</Badge>
          )}
          {latestBanner.generation_status === 'failed' && (
            <Badge className="absolute -top-1 -right-1 bg-red-600 text-white text-xs px-1">!</Badge>
          )}
        </div>

        {/* Review button */}
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowFullSize(true)}
          className="border-white/20 text-white hover:bg-white/10"
          title="Review banner"
        >
          <Eye className="w-3 h-3" />
        </Button>

        {/* Regenerate button */}
        <Button
          size="sm"
          variant="outline"
          onClick={handleRegenerateBanner}
          disabled={isGenerating || userTokenBalance < 20}
          className="border-white/20 text-white hover:bg-white/10"
          title={userTokenBalance < 20 ? 'Insufficient tokens' : 'Regenerate banner (20 tokens)'}
        >
          {isGenerating ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <RefreshCw className="w-3 h-3" />
          )}
        </Button>

        {userTokenBalance < 20 && (
          <div title="Insufficient tokens">
            <AlertTriangle className="w-4 h-4 text-yellow-500" />
          </div>
        )}
      </div>

      {/* Full-size modal */}
      <Dialog open={showFullSize} onOpenChange={setShowFullSize}>
        <DialogContent className="max-w-4xl bg-black/90 border-white/20">
          <DialogHeader>
            <DialogTitle className="text-white">Banner Preview</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <img 
                src={latestBanner.banner_url} 
                alt={`Banner for ${articleTitle}`}
                className="w-full h-auto rounded-lg"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-300">
                <p>Generated: {new Date(latestBanner.created_at || '').toLocaleString()}</p>
                <p>Service: {latestBanner.ai_service_used}</p>
                <p>Size: {latestBanner.banner_width}x{latestBanner.banner_height}px</p>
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
                    setShowFullSize(false);
                    handleRegenerateBanner();
                  }}
                  disabled={isGenerating || userTokenBalance < 20}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Regenerate (20 tokens)
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};