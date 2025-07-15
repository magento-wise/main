import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  CheckCircle, 
  Image, 
  Loader, 
  RefreshCw, 
  ExternalLink,
  Sparkles,
  Send
} from 'lucide-react';

interface ArticleApprovalActionsProps {
  article: {
    id: string;
    title: string;
    workflow_stage: string;
    final_approval_at?: string;
    featured_image_url?: string;
    customer_id: string;
  };
  userId: string;
  onUpdate?: () => void;
}

const ArticleApprovalActions: React.FC<ArticleApprovalActionsProps> = ({
  article,
  userId,
  onUpdate
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handleFinalApproval = async () => {
    setIsProcessing(true);
    try {
      // Update article to set final approval timestamp only
      const { error } = await supabase
        .from('articles')
        .update({
          final_approval_at: new Date().toISOString()
        })
        .eq('id', article.id);

      if (error) throw error;

      toast({
        title: "Article Approved",
        description: "Article approved successfully.",
        variant: "default"
      });

      onUpdate?.();
    } catch (error) {
      console.error('Final approval failed:', error);
      toast({
        title: "Approval Failed",
        description: "Failed to approve article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBannerApproval = async () => {
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'publishing' // This will move to publishing queue
        })
        .eq('id', article.id);

      if (error) throw error;

      toast({
        title: "Banner Approved",
        description: "Article moved to publishing queue successfully.",
        variant: "default"
      });

      onUpdate?.();
    } catch (error) {
      console.error('Banner approval failed:', error);
      toast({
        title: "Banner Approval Failed",
        description: "Failed to approve banner. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMoveToPublishing = async () => {
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'publishing'
        })
        .eq('id', article.id);

      if (error) throw error;

      toast({
        title: "Moved to Publishing Queue",
        description: "Article has been moved to the publishing queue successfully.",
        variant: "default"
      });

      onUpdate?.();
    } catch (error) {
      console.error('Move to publishing failed:', error);
      toast({
        title: "Move Failed",
        description: "Failed to move article to publishing queue. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegenerateBanner = async () => {
    setIsProcessing(true);
    try {
      // Reset banner status and regenerate
      const { error: updateError } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'generating_banner',
          featured_image_url: null
        })
        .eq('id', article.id);

      if (updateError) throw updateError;

      // Trigger banner regeneration
      const { error: bannerError } = await supabase.functions.invoke('auto-banner-generation', {
        body: {
          articleId: article.id,
          userId: userId,
          customerId: article.customer_id
        }
      });

      if (bannerError) throw bannerError;

      toast({
        title: "Banner Regeneration Started",
        description: "A new banner is being generated for this article.",
        variant: "default"
      });

      onUpdate?.();
    } catch (error) {
      console.error('Banner regeneration failed:', error);
      toast({
        title: "Regeneration Failed",
        description: "Failed to regenerate banner. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStageDisplay = () => {
    switch (article.workflow_stage) {
      case 'awaiting_final_approval':
        return {
          badge: <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/20">Awaiting Final Approval</Badge>,
          action: article.featured_image_url ? (
            <Button
              onClick={handleMoveToPublishing}
              disabled={isProcessing}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isProcessing ? (
                <><Loader className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
              ) : (
                <><Send className="w-4 h-4 mr-2" /> Move to Publishing Queue</>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleFinalApproval}
              disabled={isProcessing}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {isProcessing ? (
                <><Loader className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
              ) : (
                <><CheckCircle className="w-4 h-4 mr-2" /> Approve Article</>
              )}
            </Button>
          )
        };

      case 'generating_banner':
        return {
          badge: <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/20 animate-pulse">Generating Banner...</Badge>,
          action: (
            <div className="flex items-center space-x-2 text-blue-400">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span className="text-sm">AI is creating your banner...</span>
            </div>
          )
        };

      case 'awaiting_banner_approval':
        return {
          badge: <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/20">Banner Ready for Review</Badge>,
          action: (
            <div className="flex space-x-2">
              {article.featured_image_url && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(article.featured_image_url, '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View Banner
                </Button>
              )}
              <Button
                onClick={handleRegenerateBanner}
                variant="outline"
                size="sm"
                disabled={isProcessing}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Regenerate
              </Button>
              <Button
                onClick={handleBannerApproval}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {isProcessing ? (
                  <><Loader className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                ) : (
                  <><CheckCircle className="w-4 h-4 mr-2" /> Approve Banner</>
                )}
              </Button>
            </div>
          )
        };

      case 'publishing':
        return {
          badge: <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/20">In Publishing Queue</Badge>,
          action: (
            <div className="flex items-center space-x-2 text-indigo-400">
              <Loader className="w-4 h-4 animate-spin" />
              <span className="text-sm">Queued for publishing...</span>
            </div>
          )
        };

      default:
        return {
          badge: <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/20">{article.workflow_stage}</Badge>,
          action: null
        };
    }
  };

  const stageInfo = getStageDisplay();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-300">Current Stage:</h4>
        {stageInfo.badge}
      </div>
      
      {stageInfo.action && (
        <div className="flex justify-end">
          {stageInfo.action}
        </div>
      )}

      {article.featured_image_url && (
        <div className="mt-4 border border-white/10 rounded-lg overflow-hidden">
          <img 
            src={article.featured_image_url} 
            alt={`Banner for ${article.title}`}
            className="w-full h-32 object-cover"
          />
          <div className="p-2 bg-black/20">
            <p className="text-xs text-gray-400">Generated banner preview</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArticleApprovalActions;