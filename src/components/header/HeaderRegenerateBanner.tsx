import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, Loader2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
interface HeaderRegenerateBannerProps {
  selectedArticleId?: string;
  onRegenerate?: () => void;
}
export const HeaderRegenerateBanner: React.FC<HeaderRegenerateBannerProps> = ({
  selectedArticleId,
  onRegenerate
}) => {
  const {
    user
  } = useAuth();
  const {
    toast
  } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [userTokenBalance, setUserTokenBalance] = useState(0);
  const [hasAwaitingBannerArticles, setHasAwaitingBannerArticles] = useState(false);
  useEffect(() => {
    if (user) {
      fetchUserTokenBalance();
      checkAwaitingBannerArticles();
    }
  }, [user]);
  const fetchUserTokenBalance = async () => {
    if (!user) return;
    try {
      const {
        data: profile
      } = await supabase.from('profiles').select('token_balance').eq('id', user.id).single();
      if (profile) {
        setUserTokenBalance(profile.token_balance || 0);
      }
    } catch (error) {
      console.error('Error fetching token balance:', error);
    }
  };
  const checkAwaitingBannerArticles = async () => {
    if (!user) return;
    try {
      const {
        data: customer
      } = await supabase.from('customers').select('id').eq('user_id', user.id).single();
      if (customer) {
        const {
          data: articles
        } = await supabase.from('articles').select('id').eq('customer_id', customer.id).eq('workflow_stage', 'awaiting_banner_approval').limit(1);
        setHasAwaitingBannerArticles((articles?.length || 0) > 0);
      }
    } catch (error) {
      console.error('Error checking awaiting banner articles:', error);
    }
  };
  const handleRegenerateBanner = async () => {
    const estimatedCost = 20;
    if (userTokenBalance < estimatedCost) {
      toast({
        title: "Insufficient Tokens",
        description: `Need ${estimatedCost} tokens to regenerate banner.`,
        variant: "destructive"
      });
      return;
    }
    if (!hasAwaitingBannerArticles && !selectedArticleId) {
      toast({
        title: "No Articles Available",
        description: "No articles are currently awaiting banner approval.",
        variant: "destructive"
      });
      return;
    }
    setIsGenerating(true);
    try {
      // Get the article to regenerate banner for
      let articleId = selectedArticleId;
      if (!articleId) {
        // Get the first article awaiting banner approval
        const {
          data: customer
        } = await supabase.from('customers').select('id').eq('user_id', user.id).single();
        if (customer) {
          const {
            data: articles
          } = await supabase.from('articles').select('id').eq('customer_id', customer.id).eq('workflow_stage', 'awaiting_banner_approval').limit(1);
          if (articles && articles.length > 0) {
            articleId = articles[0].id;
          }
        }
      }
      if (!articleId) {
        throw new Error('No article found for banner regeneration');
      }

      // Get customer ID first
      const { data: customer } = await supabase.from('customers').select('id').eq('user_id', user.id).single();
      if (!customer) {
        throw new Error('Customer not found');
      }

      // Call the auto-banner-generation edge function
      const { data, error } = await supabase.functions.invoke('auto-banner-generation', {
        body: {
          articleId,
          userId: user.id,
          customerId: customer.id
        }
      });

      if (error) {
        console.error('Banner generation error:', error);
        throw new Error(`Banner generation failed: ${error.message || 'Unknown error'}`);
      }
      toast({
        title: "Banner Regeneration Started",
        description: "A new banner is being generated. You'll be notified when it's ready.",
        variant: "default"
      });

      // Refresh token balance and article status
      await fetchUserTokenBalance();
      await checkAwaitingBannerArticles();
      if (onRegenerate) {
        onRegenerate();
      }
    } catch (error) {
      console.error('Banner regeneration failed:', error);
      toast({
        title: "Regeneration Failed",
        description: "Failed to regenerate banner. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };
  const isDisabled = isGenerating || userTokenBalance < 20 || !hasAwaitingBannerArticles && !selectedArticleId;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRegenerateBanner}
          disabled={isDisabled}
          className="bg-white/10 text-white border-white/20 hover:bg-white/20"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Regenerate Banner
            </>
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {isDisabled && userTokenBalance < 20 ? (
          <p>Insufficient tokens (need 20)</p>
        ) : isDisabled && !hasAwaitingBannerArticles && !selectedArticleId ? (
          <p>No articles awaiting banner approval</p>
        ) : (
          <p>Generate new banner for articles awaiting approval (20 tokens)</p>
        )}
      </TooltipContent>
    </Tooltip>
  );
};