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
      // Call background processor for decoupled processing
      const { error } = await supabase.functions.invoke('article-workflow-processor', {
        body: {
          articleId: article.id,
          action: 'final_approval',
          userId: userId,
          customerId: article.customer_id
        }
      });

      if (error) throw error;

      toast({
        title: "Processing Started",
        description: "Article approval is being processed in the background.",
        variant: "default"
      });

      // Immediate UI update - optimistically remove from current stage
      onUpdate?.();
    } catch (error) {
      console.error('Final approval failed:', error);
      toast({
        title: "Approval Failed",
        description: "Failed to start approval process. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBannerApproval = async () => {
    setIsProcessing(true);
    try {
      const { error } = await supabase.functions.invoke('article-workflow-processor', {
        body: {
          articleId: article.id,
          action: 'banner_approval',
          userId: userId,
          customerId: article.customer_id
        }
      });

      if (error) throw error;

      toast({
        title: "Processing Started",
        description: "Banner approval is being processed in the background.",
        variant: "default"
      });

      onUpdate?.();
    } catch (error) {
      console.error('Banner approval failed:', error);
      toast({
        title: "Banner Approval Failed",
        description: "Failed to start banner approval process. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMoveToPublishing = async () => {
    setIsProcessing(true);
    try {
      const { error } = await supabase.functions.invoke('article-workflow-processor', {
        body: {
          articleId: article.id,
          action: 'move_to_publishing',
          userId: userId,
          customerId: article.customer_id
        }
      });

      if (error) throw error;

      toast({
        title: "Processing Started",
        description: "Article is being moved to publishing queue in the background.",
        variant: "default"
      });

      onUpdate?.();
    } catch (error) {
      console.error('Move to publishing failed:', error);
      toast({
        title: "Move Failed",
        description: "Failed to start move to publishing process. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegenerateBanner = async () => {
    setIsProcessing(true);
    try {
      const { error } = await supabase.functions.invoke('article-workflow-processor', {
        body: {
          articleId: article.id,
          action: 'regenerate_banner',
          userId: userId,
          customerId: article.customer_id
        }
      });

      if (error) throw error;

      toast({
        title: "Processing Started",
        description: "Banner regeneration is being processed in the background.",
        variant: "default"
      });

      onUpdate?.();
    } catch (error) {
      console.error('Banner regeneration failed:', error);
      toast({
        title: "Regeneration Failed",
        description: "Failed to start banner regeneration process. Please try again.",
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
          action: (
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleFinalApproval}
                disabled={isProcessing}
                variant="outline"
                size="sm"
                className="bg-white/10 text-white border-white/20 hover:bg-white/20"
              >
                {isProcessing ? (
                  <><Loader className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                ) : (
                  <><CheckCircle className="w-4 h-4 mr-2" /> Review</>
                )}
              </Button>
              <Button
                onClick={handleRegenerateBanner}
                variant="outline"
                size="sm"
                disabled={isProcessing}
                className="bg-white/10 text-white border-white/20 hover:bg-white/20"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Regenerate
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="bg-white/10 text-white border-white/20 hover:bg-white/20"
              >
                ✕
              </Button>
            </div>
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