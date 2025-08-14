import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { FileText, DollarSign, Timer, TrendingUp, CheckCircle, CheckCircle2, Inbox, Search, Eye, Zap, Sparkles, Clock, Image, Send, Play, Edit, User, ExternalLink, MoreVertical, Image as ImageIcon, List, Grid3X3, Star, Trash2, RefreshCw, Settings, ChevronDown, ChevronUp, Info, X, Plus, Download, Palette, Lightbulb } from 'lucide-react';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useDirectApiGeneration } from '@/hooks/useDirectApiGeneration';
import { NewSuggestionsTab } from '@/components/NewSuggestionsTab';
import { ProcessingIndicator } from '@/components/ui/ProcessingIndicator';
import { useBackgroundProcessingStatus } from '@/hooks/useBackgroundProcessingStatus';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { createSafeHTML } from '@/utils/htmlSanitizer';
import { cn } from '@/lib/utils';
import ArticleGenerationProgress from '@/components/ArticleGenerationProgress';
import { formatVideoDuration } from '@/utils/timeFormat';
import { StageActionButtons } from '@/components/content-dashboard/StageActionButtons';
import CustomInstructionsCard from '@/components/content-dashboard/CustomInstructionsCard';
import CustomInstructionsIndicator from '@/components/content-dashboard/CustomInstructionsIndicator';
import { PublishingModal } from '@/components/publishing/PublishingModal';
import ArticleBannerPreview from '@/components/articles/ArticleBannerPreview';
import { SystemHealthIndicator } from '@/components/dashboard/SystemHealthIndicator';
import MonitoringStrip from '@/components/dashboard/MonitoringStrip';
import PublishingQueueTab from '@/components/dashboard/PublishingQueueTab';
import { BannerGenerationDebug } from '@/components/debug/BannerGenerationDebug';
import { YouTubeKeyAccessDebugger } from '@/components/debug/YouTubeKeyAccessDebugger';
import { NewSuggestionsDiagnostic } from '@/components/debug/NewSuggestionsDiagnostic';
import { ArticlePipelineDiagnostic } from '@/components/debug/ArticlePipelineDiagnostic';
import { ManualStuckArticleFix } from '@/components/debug/ManualStuckArticleFix';
import CustomerArticleSummary from '@/components/debug/CustomerArticleSummary';
import { PipelineDebug } from '@/components/debug/PipelineDebug';
import { FixStuckArticles } from '@/components/debug/FixStuckArticles';
import { BackgroundJobIndicator } from '@/components/debug/BackgroundJobIndicator';
import { LiveProcessingIndicator } from '@/components/debug/ProcessingIndicator';
import { PipelineStageIndicator } from '@/components/debug/PipelineStageIndicator';
import { ArticleStatusDebugger } from '@/components/debug/ArticleStatusDebugger';
// ArticlePipelineDebugTable moved to dedicated page
// YouTubeChannelMonitoringTable moved to ArticlePipelineDebug page

// Custom CSS for pipeline animations
const pipelineStyles = `
  @keyframes flowPulse {
    0%, 100% { opacity: 0.4; }
    50% { opacity: 1; }
  }
  .flow-dot {
    animation: flowPulse 2s ease-in-out infinite;
  }
  .flow-arrow {
    animation: flowPulse 2s ease-in-out infinite;
    animation-delay: 0.8s;
  }
`;

// Utility function to format published date and time  
const formatPublishedDateTime = (dateString: string | null): string => {
  if (!dateString) return 'Not published';
  const date = new Date(dateString);
  const formattedDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  const formattedTime = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  return `${formattedDate} at ${formattedTime}`;
};

// Utility function to detect RTL languages
const detectRTL = (text: string): boolean => {
  const rtlPattern = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  return rtlPattern.test(text);
};

// Utility function to get text direction based on content
const getTextDirection = (text: string): 'ltr' | 'rtl' => {
  return detectRTL(text) ? 'rtl' : 'ltr';
};
interface UserStats {
  totalArticles: number;
  approvedArticles: number;
  pendingArticles: number;
  moneySaved: number;
  timeSaved: number;
  successRate: number;
  thisMonthCount: number;
  weeklyImprovement: number;
}
type StageType = 'new_suggestions' | 'draft' | 'processing' | 'awaiting_final_approval' | 'generating_banner' | 'publishing' | 'published';
interface Stage {
  id: StageType;
  title: string;
  description: string;
  icon: React.ElementType;
  bgColor: string;
  borderColor: string;
  textColor: string;
}
// Stage color mapping with dynamic backgrounds
const stageColors = {
  new_suggestions: {
    bg: 'bg-gradient-to-br from-yellow-800/5 to-yellow-900/5',
    border: 'border-yellow-400',
    text: 'text-yellow-400',
    card: 'border-yellow-400/50 bg-yellow-500/10',
    active: 'bg-yellow-500/20 border-yellow-500',
    mainBg: 'bg-gradient-to-br from-yellow-900 via-yellow-800 to-yellow-900'
  },
  draft: {
    bg: 'bg-gradient-to-br from-gray-800/5 to-gray-900/5',
    border: 'border-gray-400',
    text: 'text-gray-400',
    card: 'border-gray-400/50 bg-gray-500/10',
    active: 'bg-gray-500/20 border-gray-500',
    mainBg: 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
  },
  processing: {
    bg: 'bg-gradient-to-br from-slate-800/5 to-slate-900/5',
    border: 'border-slate-400',
    text: 'text-slate-400',
    card: 'border-slate-400/50 bg-slate-500/10',
    active: 'bg-slate-500/20 border-slate-500',
    mainBg: 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900'
  },
  awaiting_final_approval: {
    bg: 'bg-gradient-to-br from-green-800/5 to-emerald-900/5',
    border: 'border-green-400',
    text: 'text-green-400',
    card: 'border-green-400/50 bg-green-500/10',
    active: 'bg-green-500/20 border-green-500',
    mainBg: 'bg-gradient-to-br from-green-900 via-green-800 to-emerald-900'
  },
  generating_banner: {
    bg: 'bg-gradient-to-br from-orange-800/5 to-amber-900/5',
    border: 'border-orange-400',
    text: 'text-orange-400',
    card: 'border-orange-400/50 bg-orange-500/10',
    active: 'bg-orange-500/20 border-orange-500',
    mainBg: 'bg-gradient-to-br from-orange-900 via-orange-800 to-amber-900'
  },
  publishing: {
    bg: 'bg-gradient-to-br from-blue-800/5 to-indigo-900/5',
    border: 'border-blue-400',
    text: 'text-blue-400',
    card: 'border-blue-400/50 bg-blue-500/10',
    active: 'bg-blue-500/20 border-blue-500',
    mainBg: 'bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900'
  },
  published: {
    bg: 'bg-gradient-to-br from-teal-800/5 to-cyan-900/5',
    border: 'border-teal-400',
    text: 'text-teal-400',
    card: 'border-teal-400/50 bg-teal-500/10',
    active: 'bg-teal-500/20 border-teal-500',
    mainBg: 'bg-gradient-to-br from-teal-900 via-teal-800 to-cyan-900'
  }
};
// Clean 4-Stage Content Production Pipeline  
const stages: Stage[] = [{
  id: 'new_suggestions',
  title: 'New Suggestions',
  description: 'Fresh article ideas and topic suggestions ready for development',
  icon: Lightbulb,
  bgColor: 'bg-yellow-50',
  borderColor: 'border-yellow-400',
  textColor: 'text-yellow-600'
}, {
  id: 'processing',
  title: 'Processing',
  description: 'Generating full articles from approved suggestions',
  icon: RefreshCw,
  bgColor: 'bg-purple-50',
  borderColor: 'border-purple-400',
  textColor: 'text-purple-600'
}, {
  id: 'awaiting_final_approval',
  title: 'Awaiting Final Approval',
  description: 'Full articles generated by AI with banners, ready for user review and publishing',
  icon: CheckCircle2,
  bgColor: 'bg-amber-50',
  borderColor: 'border-amber-400',
  textColor: 'text-amber-600'
}, {
  id: 'publishing',
  title: 'Publishing Queue',
  description: 'Fully approved articles ready for WordPress publishing',
  icon: Send,
  bgColor: 'bg-green-50',
  borderColor: 'border-green-400',
  textColor: 'text-green-600'
}, {
  id: 'published',
  title: 'Recently Published',
  description: 'Successfully published articles (last 2-3 months)',
  icon: CheckCircle,
  bgColor: 'bg-emerald-50',
  borderColor: 'border-emerald-400',
  textColor: 'text-emerald-600'
}];

// Enhanced Channel Removal Dialog Component
interface EnhancedChannelRemovalDialogProps {
  channelName: string;
  onRemove: () => void;
  isRemoving: boolean;
  getAwaitingReviewCount: (channelName: string) => Promise<number>;
}
const EnhancedChannelRemovalDialog: React.FC<EnhancedChannelRemovalDialogProps> = ({
  channelName,
  onRemove,
  isRemoving,
  getAwaitingReviewCount
}) => {
  const [awaitingReviewCount, setAwaitingReviewCount] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  // Load awaiting review count when dialog opens
  useEffect(() => {
    if (isOpen && awaitingReviewCount === null) {
      getAwaitingReviewCount(channelName).then(setAwaitingReviewCount);
    }
  }, [isOpen, channelName, awaitingReviewCount, getAwaitingReviewCount]);
  const handleRemove = () => {
    onRemove();
    setIsOpen(false);
  };
  return <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        
      </AlertDialogTrigger>
      <AlertDialogContent className="bg-slate-800 border-slate-700 max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white flex items-center gap-2">
            <span className="text-red-400">⚠️</span>
            Remove Channel: {channelName}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-slate-300 space-y-3">
            <div className="bg-slate-700/50 p-3 rounded-lg border border-slate-600">
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                  <span>Stop monitoring this channel for new videos</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
                  <span>
                    Remove {awaitingReviewCount !== null ? awaitingReviewCount : '...'} articles currently in 'Awaiting Review' from this channel
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span>Articles already approved will continue processing normally</span>
                </div>
              </div>
            </div>
            
            <div className="bg-red-900/20 border border-red-700/50 p-3 rounded-lg">
              <p className="text-red-300 text-sm font-medium">
                ⚠️ This action cannot be undone
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-slate-700 text-white border-slate-600 hover:bg-slate-600" disabled={isRemoving}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleRemove} disabled={isRemoving || awaitingReviewCount === null} className="bg-red-600 hover:bg-red-700 text-white">
            {isRemoving ? 'Removing...' : 'Remove Channel & Clear Pending'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>;
};
const AuthorityDashboard = () => {
  const {
    user
  } = useAuth();
  const navigate = useNavigate();

  // Banner generation hook
  const {
    generateBannerForArticle,
    generatingArticles
  } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      toast({
        title: "Banner Generated",
        description: "Article banner has been generated successfully"
      });
      // Real-time subscriptions will handle data updates automatically
    }
  });
  const [stats, setStats] = useState<UserStats>({
    totalArticles: 0,
    approvedArticles: 0,
    pendingArticles: 0,
    moneySaved: 0,
    timeSaved: 0,
    successRate: 0,
    thisMonthCount: 0,
    weeklyImprovement: 0
  });
  const [customerId, setCustomerId] = useState<string>('');
  const [customerData, setCustomerData] = useState<any>(null);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeStage, setActiveStage] = useState<StageType>('new_suggestions');

  // Background processing status
  const processingStatus = useBackgroundProcessingStatus();
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [removingChannel, setRemovingChannel] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [animationStep, setAnimationStep] = useState<'idle' | 'initial' | 'transition' | 'complete'>('idle');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectAnimationStep, setRejectAnimationStep] = useState<'idle' | 'initial' | 'fadeOut' | 'complete'>('idle');
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [reviewArticle, setReviewArticle] = useState<any>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [viewingArticle, setViewingArticle] = useState<any>(null);
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());
  const [removeConfirmItem, setRemoveConfirmItem] = useState<string | null>(null);

  // Publishing states
  const [publishingModal, setPublishingModal] = useState<{
    isOpen: boolean;
    type: 'schedule' | 'settings' | null;
    item: any;
  }>({
    isOpen: false,
    type: null,
    item: null
  });

  // Banner view state
  const [bannerViewModal, setBannerViewModal] = useState<{
    isOpen: boolean;
    article: any;
  }>({
    isOpen: false,
    article: null
  });

  // Inject custom styles for pipeline animations
  useEffect(() => {
    const styleElement = document.createElement('style');
    styleElement.textContent = pipelineStyles;
    document.head.appendChild(styleElement);
    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);

  // Toggle function for expanding/collapsing card details
  const toggleCardExpansion = (cardId: string) => {
    setExpandedCards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(cardId)) {
        newSet.delete(cardId);
      } else {
        newSet.add(cardId);
      }
      return newSet;
    });
  };

  // Real-time data hook
  const {
    articles,
    articlePreviews,
    loading: realtimeLoading,
    refetch
  } = useRealtimeData(customerId);

  // Calculate user stats from real data
  const calculateUserStats = (articles: any[], previews: any[]) => {
    const approved = articles.filter(a => a.status === 'published');
    const thisMonth = articles.filter(a => new Date(a.created_at).getMonth() === new Date().getMonth());
    return {
      totalArticles: articles.length,
      approvedArticles: approved.length,
      pendingArticles: previews.filter(p => p.status === 'pending').length,
      moneySaved: approved.length * 25,
      timeSaved: Math.round(articles.length * 2.5),
      successRate: articles.length > 0 ? Math.round(approved.length / articles.length * 100) : 0,
      thisMonthCount: thisMonth.length,
      weeklyImprovement: 15 // Calculate from recent performance
    };
  };
  useEffect(() => {
    const getUserData = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const {
          data: customer
        } = await supabase.from('customers').select('id, full_name, strategy_settings').eq('user_id', user.id).single();
        if (customer) {
          setCustomerId(customer.id);
          setUserName(customer.full_name || user.email?.split('@')[0] || 'User');
          // Store customer data for language access
          setCustomerData(customer);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    getUserData();
  }, [user]);

  // Update stats when real-time data changes
  useEffect(() => {
    if (articles && articlePreviews) {
      const newStats = calculateUserStats(articles, articlePreviews);
      setStats(newStats);
    }
  }, [articles, articlePreviews]);

  // Helper function to get articles by stage
  const getArticlesByStage = (stage: StageType) => {
    console.log(`🔍 Getting articles for stage: ${stage}`);
    console.log('🔍 Available data:', {
      articlePreviews: articlePreviews?.length || 0,
      articles: articles?.length || 0
    });
    
    // Debug: Log all preview statuses
    if (articlePreviews && articlePreviews.length > 0) {
      const statusCounts = articlePreviews.reduce((acc, preview) => {
        acc[preview.status] = (acc[preview.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      console.log('🔍 Preview status counts:', statusCounts);
    }

    // Pipeline stages show stage-specific data only (search functionality removed)

    // Otherwise, return items for the specific stage
    let stageItems: any[] = [];
    switch (stage) {
      case 'new_suggestions':
        // New Suggestions - pending article previews
        const pendingPreviews = articlePreviews?.filter(item => item.status === 'pending') || [];
        console.log('🔍 New Suggestions - pending previews found:', pendingPreviews.length);
        console.log('🔍 Pending previews:', pendingPreviews.map(p => ({ id: p.id, title: p.video_title, status: p.status })));
        stageItems = pendingPreviews;
        break;
      case 'processing':
        // Stage 1: Processing & Generation - includes previews awaiting approval only
        const previewItems = articlePreviews?.filter(item => (item.status === 'awaiting_review' || item.status === 'processing' || item.status === 'pending') && !item.approved_at && !item.moved_to_generation_at && item.status !== 'rejected') || [];
        // Articles that are queued_for_generation without content should stay here briefly, but move to awaiting_final_approval when content is ready
        const generationItems = articles?.filter(a => a.workflow_stage === 'queued_for_generation' && !a.content || a.workflow_stage === 'generating_full_article' || a.status === 'generating') || [];
        stageItems = [...previewItems, ...generationItems];
        console.log('Processing items found:', stageItems.length, stageItems);
        break;
      case 'awaiting_final_approval':
        // Stage 2: Awaiting Final Approval - articles with content ready for final approval
        stageItems = articles?.filter(a => {
          const isAwaitingFinalApproval = (a.workflow_stage === 'awaiting_final_approval' || a.workflow_stage === 'awaiting_banner_approval') && a.status !== 'rejected';
          const isGeneratedWithContent = a.workflow_stage === 'queued_for_generation' && a.content;
          const isContentReadyForApproval = a.content && !a.final_approval_at && (a.workflow_stage === 'full_generation' || a.workflow_stage === 'draft');
          console.log(`Article ${a.id}: stage=${a.workflow_stage}, status=${a.status}, has_content=${!!a.content}, final_approval=${!!a.final_approval_at}`);
          console.log(`  - isAwaitingFinalApproval: ${isAwaitingFinalApproval}`);
          console.log(`  - isGeneratedWithContent: ${isGeneratedWithContent}`);
          console.log(`  - isContentReadyForApproval: ${isContentReadyForApproval}`);
          return isAwaitingFinalApproval || isGeneratedWithContent || isContentReadyForApproval;
        }) || [];
        console.log(`Final awaiting_final_approval items:`, stageItems.length, stageItems.map(a => ({
          id: a.id,
          stage: a.workflow_stage,
          status: a.status
        })));
        break;
      case 'publishing':
        // Stage 3: Publishing Queue - articles ready for publishing
        stageItems = articles?.filter(a => a.workflow_stage === 'queued_for_publishing' || a.workflow_stage === 'publishing') || [];
        break;
      case 'published':
        // Stage 5: Recently Published - articles that are published
        stageItems = articles?.filter(a => a.status === 'published') || [];
        break;
      default:
        stageItems = [];
    }

    // Return stage items (search functionality removed)
    return stageItems;
  };

  // Helper function to get article count by stage
  const getArticleCountByStage = (stage: StageType) => {
    console.log(`🔢 Calculating count for stage: ${stage}, articles: ${articles?.length}, previews: ${articlePreviews?.length}`);

    // Pipeline stages show consistent counts (search functionality removed)

    // Otherwise, return count for the specific stage
    let stageItems: any[] = [];
    switch (stage) {
      case 'new_suggestions':
        // New Suggestions - pending article previews
        stageItems = articlePreviews?.filter(item => item.status === 'pending') || [];
        break;
      case 'processing':
        // Stage 1: Processing & Generation - includes previews awaiting approval only
        const previewItems = articlePreviews?.filter(item => (item.status === 'awaiting_review' || item.status === 'processing' || item.status === 'pending') && !item.approved_at && !item.moved_to_generation_at && item.status !== 'rejected') || [];
        // Articles that are queued_for_generation without content should stay here briefly, but move to awaiting_final_approval when content is ready
        const generationItems = articles?.filter(a => a.workflow_stage === 'queued_for_generation' && !a.content || a.workflow_stage === 'generating_full_article' || a.status === 'generating') || [];
        stageItems = [...previewItems, ...generationItems];
        break;
      case 'awaiting_final_approval':
        // Stage 2: Awaiting Final Approval - articles with content ready for final approval
        stageItems = articles?.filter(a => (a.workflow_stage === 'awaiting_final_approval' || a.workflow_stage === 'awaiting_banner_approval') || a.workflow_stage === 'queued_for_generation' && a.content || a.content && !a.final_approval_at && (a.workflow_stage === 'full_generation' || a.workflow_stage === 'draft')) || [];
        break;
      case 'publishing':
        // Stage 3: Publishing Queue - articles ready for publishing
        stageItems = articles?.filter(a => a.workflow_stage === 'queued_for_publishing' || a.workflow_stage === 'publishing') || [];
        break;
      case 'published':
        // Stage 5: Recently Published - articles that are published
        stageItems = articles?.filter(a => a.status === 'published') || [];
        break;
      default:
        stageItems = [];
    }
    console.log(`🔢 Stage ${stage} count: ${stageItems.length}`, {
      stageItems: stageItems.length,
      filtered: stageItems.length
    });
    return stageItems.length;
  };

  // Pre-removal analysis: Count articles in "Awaiting Review" from this channel
  const getChannelAwaitingReviewCount = async (channelName: string) => {
    try {
      const {
        data: awaitingReviewArticles,
        error
      } = await supabase.from('article_previews').select('id').eq('status', 'pending').eq('user_id', user?.id);
      if (error) throw error;
      return awaitingReviewArticles?.length || 0;
    } catch (error) {
      console.error('Error counting awaiting review articles:', error);
      return 0;
    }
  };

  // Enhanced channel removal with secure deletion
  const handleRemoveChannel = async (channelName: string) => {
    if (!channelName) {
      toast({
        title: "Error",
        description: "Channel name is required to remove channel",
        variant: "destructive"
      });
      return;
    }
    setRemovingChannel(channelName);
    try {
      // Step 1: Find the channel by name and user_id
      let {
        data: channels,
        error: findError
      } = await supabase.from('youtube_channels').select('id, channel_id, title, channel_url').eq('title', channelName).eq('user_id', customerId);
      if (findError) throw findError;
      if (!channels || channels.length === 0) {
        // Try finding by channel_id if title doesn't match
        const {
          data: channelsById,
          error: findByIdError
        } = await supabase.from('youtube_channels').select('id, channel_id, title, channel_url').eq('channel_id', channelName).eq('user_id', customerId);
        if (findByIdError) throw findByIdError;
        if (!channelsById || channelsById.length === 0) {
          throw new Error(`Channel "${channelName}" not found in your account`);
        }
        channels = channelsById;
      }
      const channel = channels[0];

      // Step 2: Use the simple deletion function
      const { data: deletionResult, error: deletionError } = await supabase.rpc('simple_delete_channel', {
        p_channel_id: channel.id,
        p_user_id: user?.id
      });

      if (deletionError) throw deletionError;

      if (!deletionResult?.success) {
        throw new Error(deletionResult?.error || 'Failed to delete channel');
      }

      // Step 3: Show success message
      toast({
        title: "Channel removed successfully",
        description: `"${deletionResult.channel_title || channelName}" has been removed from your account.`
      });

      // Real-time subscriptions will handle data updates automatically
    } catch (error: any) {
      console.error('Error removing channel:', error);
      
      // User-friendly error messages
      const errorMessage = error.message.includes('access denied') 
        ? 'You do not have permission to delete this channel'
        : error.message.includes('not found')
        ? 'Channel not found or already deleted'
        : `Failed to remove channel: ${error.message}`;
      
      toast({
        title: "Error removing channel",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setRemovingChannel(null);
    }
  };

  // Use the direct API generation hook
  const {
    generateArticle,
    isGenerating,
    generatingArticleId
  } = useDirectApiGeneration();

  // Handle manual article generation retry using direct API calls
  const handleViewArticle = async (articleId: string) => {
    try {
      const {
        data: article,
        error
      } = await supabase.from('articles').select('*').eq('id', articleId).single();
      if (error) {
        console.error('Error fetching article:', error);
        toast({
          title: "Error",
          description: "Failed to load article content",
          variant: "destructive"
        });
        return;
      }
      setViewingArticle(article);
    } catch (error) {
      console.error('Error viewing article:', error);
      toast({
        title: "Error",
        description: "Failed to load article",
        variant: "destructive"
      });
    }
  };

  // Enhanced approval handler with UI feedback and database update
  const handleApproval = async (articleId: string) => {
    if (processingActions.has(articleId)) return; // Prevent multiple simultaneous approvals

    setProcessingActions(prev => new Set(prev).add(articleId));
    console.log('🎯 Starting approval process for article:', articleId);
    try {
      // Find the article in the current stage
      const article = getArticlesByStage(activeStage).find(a => a.id === articleId);
      if (!article) {
        throw new Error('Article not found in current stage');
      }
      console.log('🎯 Found article to approve:', article);

      // Handle different approval types based on current stage
      if (activeStage === 'processing') {
        // Use unified approval service
        const { ApprovalService } = await import('@/services/ApprovalService');
        
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          throw new Error('User not authenticated');
        }
        
        // Get user_id from article
        const { data: articleData } = await supabase
          .from('articles')
          .select('user_id')
          .eq('id', articleId)
          .single();
        
        if (!articleData) {
          throw new Error('Article not found');
        }
        
        const result = await ApprovalService.approvePreview({
          previewId: articleId,
          userId: user.id,
          autoGenerate: true
        });
        
        if (!result.success) {
          throw new Error(result.message);
        }
        console.log('🎯 Article preview approved successfully via RPC function');
        toast({
          title: "Preview Approved! 🎉",
          description: "Article will be automatically moved to generation stage.",
          duration: 3000
        });
      } else if (activeStage === 'awaiting_final_approval') {
        // Approve full article and trigger banner generation, then move to publishing queue
        const {
          error: approvalError
        } = await supabase.from('articles').update({
          final_approval_at: new Date().toISOString(),
          workflow_stage: 'queued_for_publishing'
        }).eq('id', articleId);
        if (approvalError) throw approvalError;
        console.log('🎯 Article finally approved successfully');
        toast({
          title: "Article Approved! 🎉",
          description: "Banner generation has been triggered and article moved to publishing queue.",
          duration: 5000
        });
      }
      console.log('🔧 DEBUG: Approval process completed successfully');
      console.log('🔧 DEBUG: Page location after approval:', window.location.href);
      // Real-time subscriptions will handle data updates automatically
    } catch (error) {
      console.error('🎯 Error in approval process:', error);
      toast({
        title: "Approval Failed",
        description: error instanceof Error ? error.message : "Failed to approve article. Please try again.",
        variant: "destructive"
      });
    } finally {
      // Remove from processing set
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(articleId);
        return newSet;
      });
    }
  };

  // Action handler for StageActionButtons
  const handleStageAction = async (action: string, itemId: string) => {
    console.log('🔧 DEBUG: Authority Dashboard stage action:', action, 'for item:', itemId);
    console.log('🔧 DEBUG: Current page location:', window.location.href);
    switch (action) {
      case 'approve':
      case 'approve_article':
        console.log('🔧 DEBUG: Executing approve action');
        await handleApproval(itemId);
        break;
      case 'preview':
      case 'review_article':
        console.log('🔧 DEBUG: Executing preview action');
        const article = getArticlesByStage(activeStage).find(a => a.id === itemId);
        if (article) {
          setReviewArticle(article);
        }
        break;
      case 'reject':
      case 'reject_article':
        console.log('🔧 DEBUG: Executing reject action');
        // Handle rejection
        await handleRejection(itemId);
        break;
      case 'view_banner':
        console.log('🔧 DEBUG: Executing view_banner action');
        // Handle banner viewing
        const bannerArticle = getArticlesByStage(activeStage).find(a => a.id === itemId);
        if (bannerArticle) {
          setBannerViewModal({
            isOpen: true,
            article: bannerArticle
          });
        }
        break;
      case 'regenerate_article':
        // Handle article regeneration
        if (!user) {
          toast({
            title: "Authentication Required",
            description: "Please log in to regenerate articles.",
            variant: "destructive"
          });
          return;
        }
        const articleToRegenerateContent = getArticlesByStage(activeStage).find(a => a.id === itemId);
        if (!articleToRegenerateContent) {
          toast({
            title: "Article Not Found",
            description: "Could not find the article to regenerate.",
            variant: "destructive"
          });
          return;
        }
        setProcessingActions(prev => new Set(prev).add(itemId));

        // Show initial toast with processing indicator
        toast({
          title: 'Regenerating Article',
          description: 'Please wait while we regenerate your article with improved AI...',
          duration: 3000
        });
        try {
          // Call the regenerate-article edge function
          const {
            data,
            error
          } = await supabase.functions.invoke('regenerate-article', {
            body: {
              articleId: itemId,
              userId: user.id,
              customerId: customerId
            }
          });
          if (error) {
            console.error('Article regeneration failed:', error);
            toast({
              title: "Regeneration Failed",
              description: error.message || "Failed to regenerate article. Please try again.",
              variant: "destructive"
            });
          } else if (data?.success) {
            toast({
              title: "✅ Article Regenerated Successfully!",
              description: "Your article has been regenerated with improved content and is ready for review.",
              duration: 5000
            });
            // Real-time subscriptions will handle data updates automatically
          } else {
            throw new Error(data?.error || 'Regeneration failed');
          }
        } catch (error: any) {
          console.error('Article regeneration failed:', error);
          toast({
            title: "Regeneration Failed",
            description: error.message || "Failed to regenerate article. Please try again.",
            variant: "destructive"
          });
        } finally {
          setProcessingActions(prev => {
            const newSet = new Set(prev);
            newSet.delete(itemId);
            return newSet;
          });
        }
        break;
      case 'regenerate':
      case 'regenerate_banner':
        // Handle banner regeneration
        if (!user) {
          toast({
            title: "Authentication Required",
            description: "Please log in to regenerate banners.",
            variant: "destructive"
          });
          return;
        }
        const articleToRegenerate = getArticlesByStage(activeStage).find(a => a.id === itemId);
        if (!articleToRegenerate) {
          toast({
            title: "Article Not Found",
            description: "Could not find the article to regenerate banner for.",
            variant: "destructive"
          });
          return;
        }
        setProcessingActions(prev => new Set(prev).add(itemId));
        try {
          // Call the auto-banner-generation edge function
          const {
            data,
            error
          } = await supabase.functions.invoke('auto-banner-generation', {
            body: {
              articleId: itemId,
              userId: user.id,
              customerId: customerId
            }
          });
          if (error) {
            console.error('Banner regeneration failed:', error);
            toast({
              title: "Regeneration Failed",
              description: error.message || "Failed to regenerate banner. Please try again.",
              variant: "destructive"
            });
          } else {
            toast({
              title: "Banner Regeneration Started",
              description: "Your banner is being regenerated. This may take a moment."
            });

            // Real-time subscriptions will handle data updates automatically
          }
        } catch (error: any) {
          console.error('Banner regeneration failed:', error);
          toast({
            title: "Regeneration Failed",
            description: "Failed to regenerate banner. Please try again.",
            variant: "destructive"
          });
        } finally {
          setProcessingActions(prev => {
            const newSet = new Set(prev);
            newSet.delete(itemId);
            return newSet;
          });
        }
        break;
      case 'publish_now':
        await handlePublishNow(itemId);
        break;
      case 'schedule':
        const scheduleItem = getArticlesByStage(activeStage).find(a => a.id === itemId);
        if (scheduleItem) {
          setPublishingModal({
            isOpen: true,
            type: 'schedule',
            item: scheduleItem
          });
        }
        break;
      case 'publishing_settings':
        const settingsItem = getArticlesByStage(activeStage).find(a => a.id === itemId);
        if (settingsItem) {
          setPublishingModal({
            isOpen: true,
            type: 'settings',
            item: settingsItem
          });
        }
        break;
      case 'remove_from_queue':
        await handleRemoveFromQueue(itemId);
        break;
      default:
        console.log('Unhandled action:', action);
    }
  };

  // Handle rejection
  const handleRejection = async (articleId: string) => {
    if (processingActions.has(articleId)) return;
    setProcessingActions(prev => new Set(prev).add(articleId));
    try {
      if (activeStage === 'processing') {
        const {
          error
        } = await supabase.from('article_previews').update({
          status: 'rejected',
          rejected_at: new Date().toISOString()
        }).eq('id', articleId);
        if (error) throw error;
        toast({
          title: "Article Rejected",
          description: "Article moved to Rejected Bin (from New Suggestions)"
        });

        // Immediately refetch data for instant UI update
        refetch();
      } else if (activeStage === 'awaiting_final_approval') {
        // Get current article stage before rejection
        const {
          data: currentArticle
        } = await supabase.from('articles').select('workflow_stage').eq('id', articleId).single();

        // For final approval stage, update the articles table
        const {
          error
        } = await supabase.from('articles').update({
          status: 'rejected',
          workflow_stage: 'rejected',
          rejected_at: new Date().toISOString(),
          rejected_from_stage: currentArticle?.workflow_stage || 'awaiting_final_approval'
        }).eq('id', articleId);
        if (error) throw error;
        toast({
          title: "Article Rejected",
          description: `Article moved to Rejected Bin (from ${currentArticle?.workflow_stage || 'Final Approval'})`
        });

        // Immediately refetch data for instant UI update
        refetch();
      } else if (activeStage === 'publishing') {
        // Get current article stage before rejection
        const {
          data: currentArticle
        } = await supabase.from('articles').select('workflow_stage').eq('id', articleId).single();

        // For publishing stage, update the articles table
        const {
          error
        } = await supabase.from('articles').update({
          status: 'rejected',
          workflow_stage: 'rejected',
          rejected_at: new Date().toISOString(),
          rejected_from_stage: 'publishing_queue'
        }).eq('id', articleId);
        if (error) throw error;
        toast({
          title: "Article Rejected",
          description: "Article moved to Rejected Bin (from Publishing Queue)"
        });

        // Immediately refetch data for instant UI update
        refetch();
      }

      // Immediately refetch data instead of waiting for real-time subscriptions
      refetch();

      // Real-time subscriptions will handle data updates automatically
    } catch (error) {
      console.error('Error rejecting article:', error);
      toast({
        title: "Rejection Failed",
        description: "Failed to reject article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(articleId);
        return newSet;
      });
    }
  };
  const handlePublishNow = async (itemId: string) => {
    setProcessingActions(prev => new Set(prev).add(itemId));
    try {
      // Get article data
      const {
        data: article
      } = await supabase.from('articles').select('*').eq('id', itemId).single();
      if (!article) throw new Error('Article not found');

      // Get customer's WordPress credentials
      const {
        data: customer
      } = await supabase.from('customers').select('wordpress_url, wordpress_username, wordpress_password').eq('user_id', article.user_id).single();
      if (!customer?.wordpress_url) {
        toast({
          title: "WordPress not configured",
          description: "Please configure your WordPress connection in settings first.",
          variant: "destructive"
        });
        return;
      }

      // Call WordPress publishing edge function
      const {
        data,
        error
      } = await supabase.functions.invoke('publish-to-wordpress', {
        body: {
          articleId: itemId
        }
      });
      if (error) throw error;
      if (data.success) {
        toast({
          title: "Published successfully!",
          description: `Article has been published to ${customer.wordpress_url}`
        });

        // Real-time subscriptions will handle data updates automatically
      } else {
        throw new Error(data.error || 'Publishing failed');
      }
    } catch (error: any) {
      console.error('Publishing error:', error);
      toast({
        title: "Publishing failed",
        description: error.message || 'An unexpected error occurred',
        variant: "destructive"
      });
    } finally {
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };
  const handleRemoveFromQueue = async (itemId: string) => {
    setRemoveConfirmItem(itemId);
  };
  const confirmRemoveFromQueue = async () => {
    if (!removeConfirmItem) return;
    try {
      const {
        error
      } = await supabase.from('articles').update({
        workflow_stage: 'publishing'
      }).eq('id', removeConfirmItem);
      if (error) throw error;
      toast({
        title: "Removed from queue",
        description: "Article has been moved back to banner approval stage"
      });
      // Real-time subscriptions will handle data updates automatically
    } catch (error: any) {
      console.error('Remove error:', error);
      toast({
        title: "Error",
        description: error.message || 'Failed to remove from queue',
        variant: "destructive"
      });
    } finally {
      setRemoveConfirmItem(null);
    }
  };
  const handleManualGeneration = async (articleId: string, previewId?: string) => {
    if (!user?.id) {
      toast({
        title: "Authentication Error",
        description: "User not authenticated. Please refresh and try again.",
        variant: "destructive"
      });
      return;
    }
    await generateArticle(articleId, previewId, user.id, () => {
      // Real-time subscriptions will handle data updates automatically
    });
  };

  // Handle article deletion
  const handleDeleteArticle = async (articleId: string, title: string) => {
    try {
      console.log('Deleting article:', articleId);

      // Delete the article
      const {
        error: deleteError
      } = await supabase.from('articles').delete().eq('id', articleId);
      if (deleteError) {
        console.error('Error deleting article:', deleteError);
        toast({
          title: "Delete Failed",
          description: deleteError.message || "Failed to delete article.",
          variant: "destructive"
        });
        return;
      }
      toast({
        title: "Article Deleted",
        description: `"${title}" has been successfully deleted.`
      });

      // Real-time subscriptions will handle data updates automatically
    } catch (error) {
      console.error('Exception during article deletion:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while deleting the article.",
        variant: "destructive"
      });
    }
  };

  // Handle approval with animation sequence
  const handleApproveWithAnimation = async (item: any) => {
    console.log('🔍 Starting handleApproveWithAnimation for item:', item.id);
    const itemId = item.id;
    setApprovingId(itemId);
    try {
      // Step 1: Initial Animation (0.5 seconds)
      setAnimationStep('initial');

      // Wait for initial animation
      await new Promise(resolve => setTimeout(resolve, 500));

      // Step 2: Stage Transition Animation (1 second)
      setAnimationStep('transition');

      // Wait for transition animation
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Step 3: Card Transition (0.5 seconds)
      setAnimationStep('complete');

      // Use unified approval service
      const { ApprovalService } = await import('@/services/ApprovalService');
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      // Get user_id from item
      const { data: previewData } = await supabase
        .from('article_previews')
        .select('user_id')
        .eq('id', itemId)
        .single();
      
      if (!previewData) {
        throw new Error('Preview not found');
      }
      
      const result = await ApprovalService.approvePreview({
        previewId: itemId,
        userId: user.id,
        autoGenerate: true
      });
      
      if (!result.success) {
        throw new Error(result.message);
      }

      // Immediately trigger a data refetch to ensure UI updates
      if (refetch) {
        refetch();
      }

      // Add a small delay to allow real-time subscriptions to process
      await new Promise(resolve => setTimeout(resolve, 500));

      // Show success message
      toast({
        title: "Preview Approved! 🎉",
        description: "Article has been moved to generation stage and will appear in 'Awaiting Final Approval' shortly.",
        variant: "default"
      });

      // Wait for card transition animation
      await new Promise(resolve => setTimeout(resolve, 500));

      // Real-time subscriptions will handle data updates automatically
    } catch (error: any) {
      console.error('Error approving article:', error);
      toast({
        title: "Error approving article",
        description: error.message || "Failed to approve article. Please try again.",
        variant: "destructive"
      });
    } finally {
      // Reset animation state
      setTimeout(() => {
        setApprovingId(null);
        setAnimationStep('idle');
      }, 100);
    }
  };

  // Handle rejection with animation sequence
  const handleRejectWithAnimation = async (item: any) => {
    const itemId = item.id;
    setRejectingId(itemId);
    try {
      // Step 1: Initial shake/scale animation (0.3 seconds)
      setRejectAnimationStep('initial');

      // Wait for initial animation
      await new Promise(resolve => setTimeout(resolve, 300));

      // Step 2: Fade out and slide animation (0.5 seconds)
      setRejectAnimationStep('fadeOut');

      // Wait for fade out animation
      await new Promise(resolve => setTimeout(resolve, 500));

      // Determine which table to update based on item properties
      let currentStage = 'New Suggestions';
      let error: any;

      // If item has workflow_stage, it's an article, not a preview
      if (item.workflow_stage) {
        currentStage = item.workflow_stage === 'awaiting_final_approval' ? 'Final Approval' : item.workflow_stage === 'publishing' ? 'Publishing' : 'Unknown';

        // Update articles table
        const result = await supabase.from('articles').update({
          status: 'rejected',
          workflow_stage: 'rejected',
          // Add this to properly move article out of publishing queue
          rejected_at: new Date().toISOString(),
          rejected_from_stage: item.workflow_stage
        }).eq('id', itemId);
        error = result.error;
      } else {
        // Update article_previews table
        const result = await supabase.from('article_previews').update({
          status: 'rejected',
          rejected_at: new Date().toISOString()
        }).eq('id', itemId);
        error = result.error;
      }
      if (error) throw error;

      // Show success message
      toast({
        title: "Article Rejected",
        description: `Article moved to Rejected Bin (from ${currentStage})`,
        variant: "destructive"
      });

      // Step 3: Complete animation
      setRejectAnimationStep('complete');

      // Force immediate data refetch to update UI
      if (refetch) {
        refetch();
      }

      // Real-time subscriptions will handle data updates automatically
    } catch (error: any) {
      console.error('Error rejecting article:', error);
      toast({
        title: "Error rejecting article",
        description: error.message || "Failed to reject article. Please try again.",
        variant: "destructive"
      });
    } finally {
      // Reset animation state
      setTimeout(() => {
        setRejectingId(null);
        setRejectAnimationStep('idle');
      }, 100);
    }
  };
  if (loading || realtimeLoading) {
    return <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-400 border-t-transparent mx-auto mb-4"></div>
          <p className="text-xl text-white font-semibold">Loading Dashboard...</p>
        </div>
      </div>;
  }
  return (
    <TooltipProvider>
      <div className="min-h-screen transition-all duration-300 p-6 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="w-full space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Content Dashboard</h1>
            <p className="text-xl text-blue-100">Welcome back, {userName}</p>
          </div>
          <div className="flex items-center gap-4">
            <SystemHealthIndicator />
            
            <Button onClick={() => navigate('/channels')} variant="outline" className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20">
              <Zap className="w-5 h-5 mr-2" />
              Manage Channels
            </Button>
          </div>
        </div>


        {/* Stats Overview - Pipeline Status Cards */}
        

        
        {/* System Monitoring Strip */}
        <MonitoringStrip />

        {/* Section 2: Stage Navigation */}
        <div className="bg-white/10 backdrop-blur-md border-white/20 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Content Pipeline</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stages.map((stage, index) => {
              const Icon = stage.icon;
              const count = getArticleCountByStage(stage.id);
              const isActive = activeStage === stage.id;
              const colors = stageColors[stage.id];
              const isLastStage = index === stages.length - 1;
              return <div key={`${stage.id}-${count}-${articles?.length}-${articlePreviews?.length}`} className="relative">
                  <button onClick={() => setActiveStage(stage.id)} className={`
                      w-full h-24 p-4 rounded-lg border-2 transition-all duration-200 text-left hover:scale-102 flex flex-col justify-between
                      ${isActive ? `${colors.active} shadow-lg scale-105` : `bg-white/5 ${colors.border} hover:bg-white/10`}
                    `}>
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className={`w-4 h-4 ${isActive ? colors.text : 'text-white/60'}`} />
                      <span className={`font-medium text-sm ${isActive ? colors.text : 'text-white/80'}`}>
                        {stage.title}
                      </span>
                      {count > 0 && <span className={`text-xs px-2 py-1 rounded-full ${isActive ? 'bg-white/30' : 'bg-white/20'} ${isActive ? colors.text : 'text-white'}`}>
                          {count}
                        </span>}
                    </div>
                    <p className={`text-xs italic ${isActive ? colors.text : 'text-white/60'}`}>
                      {stage.description}
                    </p>
                  </button>
                  
                  {/* Processing Indicator */}
                  <ProcessingIndicator 
                    isProcessing={stage.id === 'processing' ? processingStatus.generating_full_article : processingStatus[stage.id as keyof typeof processingStatus]} 
                    size="sm" 
                    className="absolute top-2 right-2" 
                  />
                  {/* Pipeline Stage Indicator - Only for owner */}
                  <PipelineStageIndicator stage={stage.id} />
                </div>;
            })}
          </div>
        </div>

        {/* Search Section */}

        {/* Section 3: Content Display */}
        <div className="bg-white/10 backdrop-blur-md border-white/20 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <span>{stages.find(s => s.id === activeStage)?.title}</span>
            </h2>
            <div className="flex gap-2">
              <Button onClick={async () => {
                // Trigger data refetch
                refetch();

                // Force refresh missing YouTube thumbnails by trying different resolutions
                const allItems = [...(articles || []).map(a => ({
                  ...a,
                  type: 'article'
                })), ...(articlePreviews || []).map(p => ({
                  ...p,
                  type: 'preview'
                }))];

                // Find items with video_id but missing or broken thumbnails
                const itemsWithMissingThumbnails = allItems.filter(item => item.video_id && (!item.featured_image_url || item.featured_image_url === null));

                // Enhanced thumbnail refresh with better feedback
                if (itemsWithMissingThumbnails.length > 0) {
                  toast({
                    title: "Refreshing Data",
                    description: `Content dashboard refreshed. Found ${itemsWithMissingThumbnails.length} items with missing thumbnails. Attempting to fix...`,
                  });

                  // Improved thumbnail refresh logic
                  setTimeout(() => {
                    const images = document.querySelectorAll('img[src*="youtube.com"]');
                    let fixedCount = 0;
                    
                    images.forEach((img: any) => {
                      const videoId = img.src.match(/\/vi\/([^\/]+)\//)?.[1];
                      if (videoId) {
                        // Try different YouTube thumbnail qualities: maxresdefault, hqdefault, mqdefault, sddefault
                        const qualities = ['maxresdefault', 'hqdefault', 'mqdefault', 'sddefault'];
                        const currentQuality = img.src.match(/\/([^.]+)\.jpg/)?.[1];
                        const currentIndex = qualities.indexOf(currentQuality);
                        const nextQuality = qualities[currentIndex + 1] || qualities[0];
                        
                        // Test if the new quality works before updating
                        const newUrl = `https://img.youtube.com/vi/${videoId}/${nextQuality}.jpg`;
                        const testImg = document.createElement('img');
                        testImg.onload = () => {
                          img.src = newUrl;
                          fixedCount++;
                        };
                        testImg.onerror = () => {
                          // Try next quality if this one fails
                          const nextIndex = (currentIndex + 2) % qualities.length;
                          const fallbackUrl = `https://img.youtube.com/vi/${videoId}/${qualities[nextIndex]}.jpg`;
                          img.src = fallbackUrl;
                        };
                        testImg.src = newUrl;
                      }
                    });

                    // Show final results after a delay
                    setTimeout(() => {
                      toast({
                        title: "Thumbnail Refresh Complete",
                        description: `Attempted to fix ${itemsWithMissingThumbnails.length} missing thumbnails. Check the Thumbnail Manager in DevTools for detailed results.`,
                      });
                    }, 2000);
                  }, 500);
                } else {
                  toast({
                    title: "Refreshing Data",
                    description: "Content dashboard refreshed. All thumbnails look good!"
                  });
                }
              }} variant="outline" size="sm" className="border-white/30 text-white hover:bg-white/10">
                <RefreshCw className="w-4 h-4" />
              </Button>
              <div className="flex bg-white/10 rounded-lg p-1">
                <Button onClick={() => setViewMode('list')} variant={viewMode === 'list' ? 'default' : 'ghost'} size="sm" className={`
                    ${viewMode === 'list' ? 'bg-white/20 text-white' : 'text-white/70 hover:text-white hover:bg-white/10'}
                  `}>
                  <List className="w-4 h-4" />
                </Button>
                <Button onClick={() => setViewMode('grid')} variant={viewMode === 'grid' ? 'default' : 'ghost'} size="sm" className={`
                    ${viewMode === 'grid' ? 'bg-white/20 text-white' : 'text-white/70 hover:text-white hover:bg-white/10'}
                  `}>
                  <Grid3X3 className="w-4 h-4" />
                </Button>
              </div>
                <Button onClick={() => navigate('/dashboard')} variant="outline" className="border-white/30 text-white hover:bg-white/10" size="sm">
                  <Eye className="w-4 h-4 mr-2" />
                  View All
                </Button>
                               </div>
          </div>
          
          {/* Articles Block Area - Only this section changes color */}
          <div className={`backdrop-blur-md border-white/20 rounded-lg p-4 mt-4 ${activeStage === 'new_suggestions' ? 'bg-white/10' : stageColors[activeStage]?.mainBg || 'bg-white/10'} transition-all duration-300`}>
          {activeStage === 'new_suggestions' ? <NewSuggestionsTab viewMode={viewMode} /> : activeStage === 'publishing' ? <PublishingQueueTab viewMode={viewMode} /> : <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-7 5xl:grid-cols-8 gap-4' : 'space-y-4'}`}>
              {getArticlesByStage(activeStage).length === 0 ? <div className="col-span-full">
                <div className="text-center py-12">
                  <Search className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                   <h3 className="text-lg font-medium text-white mb-2">
                     No articles in this stage
                   </h3>
                    <p className="text-slate-400 mb-4">
                      There are currently no articles in the {stages.find(s => s.id === activeStage)?.title} stage.
                    </p>
                </div>
              </div> : getArticlesByStage(activeStage).map((item, index) => {
                const stageConfig = stages.find(s => s.id === activeStage);
                const itemStage = activeStage;
                const itemStageConfig = stages.find(s => s.id === itemStage);
                return <Card key={item.id || index} className={`bg-slate-800/90 relative ${activeStage === 'processing' ? 'border-blue-500/50 shadow-lg shadow-blue-500/20' : activeStage === 'awaiting_final_approval' ? 'border-green-500/50 shadow-lg shadow-green-500/20' : activeStage === 'published' ? 'border-emerald-500/50 shadow-lg shadow-emerald-500/20' : 'border-white/10'} group hover:shadow-lg hover:shadow-${activeStage === 'processing' ? 'blue' : activeStage === 'awaiting_final_approval' ? 'green' : activeStage === 'published' ? 'emerald' : 'white'}-500/30 transition-all duration-200 ${approvingId === item.id ? animationStep === 'initial' ? 'border-green-400 shadow-green-400/50 shadow-lg' : animationStep === 'transition' ? 'border-green-400 shadow-green-400/50 shadow-lg' : animationStep === 'complete' ? 'animate-fade-out' : '' : ''} ${approvingId === item.id && animationStep === 'complete' ? 'animate-[slideOut_0.5s_ease-in-out_forwards] opacity-0 translate-x-full' : ''} ${rejectingId === item.id ? rejectAnimationStep === 'initial' ? 'border-red-400 shadow-red-400/50 shadow-lg animate-pulse' : rejectAnimationStep === 'fadeOut' ? 'animate-[fadeOutSlideUp_0.5s_ease-in-out_forwards] opacity-0 -translate-y-4 scale-95' : rejectAnimationStep === 'complete' ? 'hidden' : '' : ''}`} style={{
                  transition: approvingId === item.id && animationStep === 'complete' || rejectingId === item.id && rejectAnimationStep === 'fadeOut' ? 'all 0.5s ease-in-out' : 'all 0.2s ease-in-out'
                }}>
                    {/* Channel Management Icon - Top Right Corner */}
                   {item.channel_name && <div className="absolute top-3 right-3 z-10">
                       <Tooltip>
                         <TooltipTrigger asChild>
                            
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Regenerate Banner</p>
                         </TooltipContent>
                       </Tooltip>
                     </div>}
                   
                   <CardContent className="p-6">
                      {/* Removed stage indicator for search results */}
                      {false && <div className="mb-4">
                         <Badge className={`${itemStageConfig?.bgColor || 'bg-gray-600'} ${itemStageConfig?.textColor || 'text-white'} text-xs`}>
                           {itemStageConfig?.icon && <itemStageConfig.icon className="w-3 h-3 mr-1" />}
                           {itemStageConfig?.title || 'Unknown Stage'}
                         </Badge>
                       </div>}
                    <div className={`${viewMode === 'list' ? 'grid grid-cols-1 lg:grid-cols-12 gap-4' : 'space-y-4'} items-start`}>
                      
                       {/* Thumbnail - Banner or YouTube */}
                       {item.video_id && <div className={`${viewMode === 'list' ? 'lg:col-span-2' : 'w-full'} relative`}>
                           <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-800">
                               <img src={item.featured_image_url ? item.featured_image_url : `https://img.youtube.com/vi/${item.video_id}/maxresdefault.jpg`} alt={item.featured_image_url ? `Generated banner for ${item.video_title || item.suggested_title || item.title}` : item.video_title || item.suggested_title || item.title} className="w-full h-full object-cover" onError={e => {
                            // Enhanced fallback hierarchy: banner -> youtube (multiple qualities) -> placeholder
                            const target = e.currentTarget as HTMLImageElement;
                            if (item.featured_image_url && target.src === item.featured_image_url) {
                              // If banner fails, try highest quality YouTube thumbnail first
                              target.src = `https://img.youtube.com/vi/${item.video_id}/maxresdefault.jpg`;
                            } else if (target.src.includes('maxresdefault')) {
                              // If maxres fails, try high quality
                              target.src = `https://img.youtube.com/vi/${item.video_id}/hqdefault.jpg`;
                            } else if (target.src.includes('hqdefault')) {
                              // If hq fails, try medium quality
                              target.src = `https://img.youtube.com/vi/${item.video_id}/mqdefault.jpg`;
                            } else if (target.src.includes('mqdefault')) {
                              // If mq fails, try standard quality
                              target.src = `https://img.youtube.com/vi/${item.video_id}/sddefault.jpg`;
                            } else {
                              // Final fallback to placeholder
                              target.src = 'https://images.unsplash.com/photo-1721322800607-8c38375eef04?w=480&h=360&fit=crop';
                            }
                          }} />
                                {/* Gray-black gradient overlay on 50% of height for YouTube thumbnails */}
                                {!item.featured_image_url && <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-900/40 to-black/80"></div>}
                                {/* Banner indicator for stages with banner */}
                                 {activeStage === 'awaiting_final_approval' && item.featured_image_url && <div className="absolute top-2 right-2">
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-2 py-1 h-auto"
                                      onClick={async (e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        console.log('🎨 Generating banner for article:', item.id);
                                        await generateBannerForArticle(item.id, customerId);
                                      }}
                                      disabled={generatingArticles.has(item.id)}
                                    >
                                      {generatingArticles.has(item.id) ? (
                                        <>
                                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                                          Generating...
                                        </>
                                      ) : (
                                        <>
                                          <Palette className="w-3 h-3 mr-1" />
                                          Generate Banner
                                        </>
                                      )}
                                    </Button>
                                  </div>}
                                {/* Play button overlay - only for YouTube thumbnails */}
                                {(activeStage !== 'awaiting_final_approval' || !item.featured_image_url) && <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
                                   <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                                     <Play className="w-6 h-6 text-white ml-1" />
                                   </div>
                                 </div>}
                              
                              {/* Banner Generation Icon - only for "awaiting_final_approval" stage */}
                              {activeStage === 'awaiting_final_approval' && <div className="absolute top-2 left-2">
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>{generatingArticles.has(item.id) ? 'Generating banner...' : 'Generate post banner'}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </div>}
                              
                              {/* Banner Generation Progress Indicator */}
                              {generatingArticles.has(item.id) && <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                  <div className="bg-white/90 backdrop-blur-sm rounded-lg p-3 flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-purple-600/30 border-t-purple-600 rounded-full animate-spin" />
                                    <span className="text-sm font-medium text-gray-900">Generating banner...</span>
                                  </div>
                                </div>}
                           </div>
                         </div>}
                      
                      {/* Content */}
                      <div className={`${viewMode === 'list' && item.video_id ? 'lg:col-span-10' : 'flex-1'}`}>
                        <div className="flex items-center gap-3 mb-3">
                          <div className={`w-2 h-2 rounded-full ${activeStage === 'processing' ? 'bg-blue-400 animate-pulse' : activeStage === 'awaiting_final_approval' ? 'bg-green-400' : activeStage === 'published' ? 'bg-emerald-400' : 'bg-gray-400'}`} />
                           <Badge variant="outline" className={`${activeStage === 'processing' ? 'text-blue-400 border-blue-600 bg-blue-900/30' : activeStage === 'awaiting_final_approval' ? 'text-green-400 border-green-600 bg-green-900/30' : activeStage === 'published' ? 'text-emerald-400 border-emerald-600 bg-emerald-900/30' : 'text-gray-400 border-gray-600 bg-gray-900/30'}`}>
                             {activeStage === 'processing' ? 'Processing & Generation' : activeStage === 'awaiting_final_approval' ? 'Final Review' : activeStage === 'published' ? 'Published' : 'Active'}
                           </Badge>
                           <CustomInstructionsIndicator articleId={item.id} customerId={customerId || ''} userId={user?.id || ''} />
                          <span className="text-xs text-slate-400">
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        
                        <h4 className={`text-white font-semibold ${viewMode === 'grid' ? 'text-lg' : 'text-xl'} mb-2 line-clamp-2`} style={{
                          direction: getTextDirection(item.suggested_title || item.title || item.video_title || 'Processing...')
                        }}>
                          {/* Always show the generated/suggested title first, fallback to video title */}
                          {item.suggested_title || item.title || item.video_title || 'Processing...'}
                        </h4>
                        
                         {/* Original Video Information - Enhanced */}
                        {activeStage === 'processing' && item.video_title && <div className="mb-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
                            <div className="flex items-center gap-2 mb-2">
                              <Play className="w-4 h-4 text-slate-400" />
                              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Original Video</span>
                            </div>
                            <h5 className="text-sm font-medium text-slate-200 mb-1 line-clamp-2" style={{
                            direction: getTextDirection(item.video_title)
                          }}>
                              {item.video_title}
                            </h5>
                            <div className="flex items-center gap-3 text-xs text-slate-400">
                              <span>{item.channel_name}</span>
                              {item.video_duration && <span>
                                  <span>•</span>
                                  <span>Duration: {formatVideoDuration(item.video_duration)}</span>
                                </span>}
                              <span>•</span>
                              
                            </div>
                          </div>}
                        
                        {/* Summary - Enhanced with full content and RTL support */}
                        <div className="mb-3">
                          <p className={`text-slate-300 text-sm ${viewMode === 'grid' ? expandedCards.has(item.id) ? 'line-clamp-none' : 'line-clamp-3' : expandedCards.has(item.id) ? 'line-clamp-none' : 'line-clamp-4'}`} style={{
                            direction: getTextDirection(item.summary || item.excerpt || item.content?.substring(0, 200) + '...' || 'Processing video content...')
                          }}>
                            {/* Always show summary first, then fallback to other content */}
                            {item.summary || item.excerpt || item.content?.substring(0, 200) + '...' || 'Processing video content...'}
                          </p>
                          
                          {/* Expand/Collapse toggle for summary */}
                          {item.summary && item.summary.length > 150 && <button onClick={() => toggleCardExpansion(item.id)} className="flex items-center gap-1 mt-2 text-xs text-blue-400 hover:text-blue-300 transition-colors">
                              {expandedCards.has(item.id) ? <span className="flex items-center gap-1">
                                  <ChevronUp className="w-3 h-3" />
                                  <span>Show Less</span>
                                </span> : <span className="flex items-center gap-1">
                                  <ChevronDown className="w-3 h-3" />
                                  <span>Show More</span>
                                </span>}
                            </button>}
                        </div>

                        {/* Strategic Information - Enhanced with RTL support - Show for all stages that have the data */}
                        {(item.strategic_fit || item.strategic_value) && <div className="mb-4 space-y-2">
                            {item.strategic_fit && <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                                <span className="text-xs font-medium text-blue-400">Strategic Fit:</span>
                                <span className="text-sm text-slate-300" style={{
                              direction: getTextDirection(item.strategic_fit)
                            }}>
                                  {item.strategic_fit}
                                </span>
                              </div>}
                            {item.strategic_value && <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-green-400"></div>
                                <span className="text-xs font-medium text-green-400">Strategic Value:</span>
                                <span className="text-sm text-slate-300" style={{
                              direction: getTextDirection(item.strategic_value)
                            }}>
                                  {item.strategic_value}
                                </span>
                              </div>}
                          </div>}
                        
                        
                        
                         {/* Generation Progress for articles being generated */}
                         {activeStage === 'processing' && item.status === 'generating_full_article' && <div className="mb-4">
                             <ArticleGenerationProgress articleId={item.id} customerId={customerId} onComplete={() => {
                            console.log('Article generation completed:', item.id);
                            // Real-time subscriptions will handle data updates automatically
                          }} />
                           </div>}
                         
                          {/* New 2x3 Button Grid Layout */}
                           <div className="w-full">
                              {activeStage === 'processing' && item.status !== 'generating_full_article' ? <div className="grid grid-cols-3 gap-2 mb-2">
                                 {/* Icon buttons: Preview, Approve, Reject */}
                                 <Button onClick={() => {
                                   // For previews (article previews), show summary content
                                   if (item.summary) {
                                     setReviewArticle({
                                       ...item,
                                       title: item.video_title || item.title,
                                       content: item.summary
                                     });
                                   } else if (item.content) {
                                     // For articles in generation, show existing content
                                     setReviewArticle(item);
                                   } else {
                                     toast({
                                       title: "No Preview Available",
                                       description: "This item doesn't have content ready for preview yet.",
                                       variant: "destructive"
                                     });
                                   }
                                 }} size="sm" variant="outline" className="border-blue-400/50 text-blue-400 hover:bg-blue-500/10">
                                   <Eye className="w-4 h-4 mr-1" />
                                   Preview
                                 </Button>
                                 
                                 <Button onClick={() => handleApproveWithAnimation(item)} disabled={approvingId === item.id} className={`px-4 py-2 rounded-md transition-all duration-500 transform ${approvingId === item.id && animationStep === 'initial' ? 'bg-green-200 text-green-800 border-green-300 scale-105 shadow-lg shadow-green-400/50' : 'bg-green-100 hover:bg-green-200 text-green-800 hover:scale-102'}`} size="sm" style={{
                               backgroundColor: '#dcfce7',
                               color: '#166534',
                               borderRadius: '6px',
                               padding: '8px 16px',
                               transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                               transform: approvingId === item.id && animationStep === 'initial' ? 'scale(1.05)' : 'scale(1)'
                             }}>
                                   <CheckCircle2 className="w-4 h-4" />
                                 </Button>
                                 
                                 <Button onClick={() => handleRejectWithAnimation(item)} disabled={rejectingId === item.id || approvingId === item.id} size="sm" variant="ghost" style={{
                               backgroundColor: '#fecaca !important',
                               color: '#991b1b',
                               borderRadius: '6px',
                               padding: '8px 16px',
                               transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                               transform: rejectingId === item.id && rejectAnimationStep === 'initial' ? 'scale(1.05) rotate(-2deg)' : 'scale(1)'
                             }} className={`transition-all duration-300 hover:!bg-red-200 !bg-red-100 ${rejectingId === item.id && rejectAnimationStep === 'initial' ? 'shadow-lg shadow-red-400/50 animate-pulse' : ''}`}>
                                       <X className="w-4 h-4" />
                                     </Button>
              </div> : activeStage !== 'published' && <div className="grid grid-cols-2 gap-2 mb-2">
                                 {/* Approve and Reject buttons for processing stage */}
                                  {activeStage === 'processing' ? <div className="grid grid-cols-3 gap-2 col-span-2">
                                       <Button onClick={() => {
                                         // For previews (article previews), show summary content
                                         if (item.summary) {
                                           setReviewArticle({
                                             ...item,
                                             title: item.video_title || item.title,
                                             content: item.summary
                                           });
                                         } else if (item.content) {
                                           // For articles in generation, show existing content
                                           setReviewArticle(item);
                                         } else {
                                           toast({
                                             title: "No Preview Available",
                                             description: "This item doesn't have content ready for preview yet.",
                                             variant: "destructive"
                                           });
                                         }
                                       }} size="sm" variant="outline" className="border-blue-400/50 text-blue-400 hover:bg-blue-500/10">
                                         <Eye className="w-4 h-4 mr-1" />
                                         Preview
                                       </Button>
                                       
                                       <Button onClick={() => {
                                 toast({
                                   title: "Preview Approved",
                                   description: "Article preview has been approved"
                                 });
                               }} size="sm" variant="ghost" style={{
                                 backgroundColor: '#dcfce7 !important',
                                 color: '#166534',
                                 borderRadius: '6px',
                                 padding: '8px 16px'
                               }} className="transition-all duration-200 hover:!bg-green-200 !bg-green-50">
                                       <CheckCircle2 className="w-4 h-4" />
                                     </Button>
                                    
                                     <Button onClick={() => handleRejectWithAnimation(item)} disabled={rejectingId === item.id || approvingId === item.id} size="sm" variant="ghost" style={{
                                backgroundColor: '#fecaca !important',
                                color: '#991b1b',
                                borderRadius: '6px',
                                padding: '8px 16px',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                transform: rejectingId === item.id && rejectAnimationStep === 'initial' ? 'scale(1.05) rotate(-2deg)' : 'scale(1)'
                              }} className={`transition-all duration-300 hover:!bg-red-200 !bg-red-100 ${rejectingId === item.id && rejectAnimationStep === 'initial' ? 'shadow-lg shadow-red-400/50 animate-pulse' : ''}`}>
                                       <X className="w-4 h-4" />
                                     </Button>
                                    </div> : item.status === 'generating_full_article' || item.content ? <div className="col-span-2">
                              {activeStage === 'awaiting_final_approval' && item.content ? <div className="flex flex-wrap gap-2 w-full">
                                    <Button onClick={() => {
                                  setReviewArticle(item);
                                }} className="bg-amber-600 hover:bg-amber-700 flex-1 min-w-[120px]" size="sm">
                                      <FileText className="w-4 h-4 mr-2" />
                  Review
                                    </Button>
                                    <Button onClick={() => handleStageAction('regenerate_article', item.id)} disabled={processingActions.has(item.id)} variant="outline" size="sm" className="text-purple-400 border-purple-400/30 hover:bg-purple-500/10 flex-1 min-w-[140px]">
                                      {processingActions.has(item.id) ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                                      Regenerate
                                    </Button>
                                    <Button onClick={() => handleStageAction('approve_article', item.id)} disabled={processingActions.has(item.id)} className="bg-green-600 hover:bg-green-700 text-white flex-1 min-w-[120px]" size="sm">
                                      {processingActions.has(item.id) ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                                      {processingActions.has(item.id) ? 'Processing...' : 'Approve'}
                                    </Button>
                                    <Button onClick={() => handleRejectWithAnimation(item)} disabled={rejectingId === item.id || approvingId === item.id} size="sm" variant="ghost" className={`bg-red-100 text-red-700 hover:bg-red-200 transition-all duration-300 w-10 h-10 p-0 ${rejectingId === item.id && rejectAnimationStep === 'initial' ? 'shadow-lg shadow-red-400/50 animate-pulse scale-105 -rotate-2' : ''}`}>
                                      <X className="w-4 h-4" />
                                    </Button>
                                 </div> : <div className="flex gap-2">
                                   <Button onClick={() => {
                                  if (item.content) {
                                    setReviewArticle(item);
                                  } else {
                                    // Show a message that content is being generated
                                    console.log("Article is being generated. Please wait...");
                                  }
                                }} className="bg-amber-600 hover:bg-amber-700" size="sm" style={{
                                  borderRadius: '6px',
                                  padding: '8px 12px'
                                }}>
                                     <FileText className="w-4 h-4 mr-2" />
                                     {item.content ? 'Review Article' : 'Generating...'}
                                   </Button>
                                    
                                     {/* Note: Reject button not needed for non-publishing stages */}
                                 </div>}
                             </div> : <div className="col-span-2">
                                  {/* Stage Action Buttons Component */}
                                  <StageActionButtons item={item} stage={activeStage} onAction={handleStageAction} processingActions={processingActions} />
                                </div>}
                              </div>}
                             
                              {/* Bottom Row: Edit and More buttons - Hidden for published articles and processing stage */}
                              {activeStage !== 'published' && <div className="grid grid-cols-2 gap-2">
                                 {/* Add retry button for stuck generation articles */}
                                 {activeStage === 'processing' && item.status === 'generating' && <Button onClick={() => handleManualGeneration(item.id, item.generation_article_id || item.id)} size="sm" variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-50" disabled={isGenerating && generatingArticleId === item.id}>
                                     <RefreshCw className={cn("w-4 h-4 mr-1", isGenerating && generatingArticleId === item.id && "animate-spin")} />
                                     {isGenerating && generatingArticleId === item.id ? 'Generating...' : 'Retry'}
                                   </Button>}
                               
                               {/* Add delete button for generation stage articles */}
                               {activeStage === 'processing' && item.status === 'generating' && <Button onClick={() => handleDeleteArticle(item.id, item.title)} size="sm" variant="outline" className="border-red-300 text-red-700 hover:bg-red-50">
                                   <Trash2 className="w-4 h-4 mr-1" />
                                   Delete
                                 </Button>}
                               
                               <DropdownMenu>
                                 <DropdownMenuTrigger asChild>
                                  
                                </DropdownMenuTrigger>
                                  
                                </DropdownMenu>
                               </div>}
                             </div>
                           </div>
                         </div>
                         
                         {/* Animation Overlays */}
                          {approvingId === item.id && animationStep === 'transition' && <div className="absolute inset-0 pointer-events-none">
                              {/* Floating Arrow Animation */}
                              <div className="absolute inset-0 pointer-events-none">
                                <div className="relative w-full h-full">
                                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                                   <div className="animate-bounce">
                                     <div className="flex items-center text-green-400">
                                       <div className="w-8 h-0.5 bg-green-400 rounded-full animate-pulse"></div>
                                       <div className="ml-1 w-0 h-0 border-l-[6px] border-l-green-400 border-t-[3px] border-t-transparent border-b-[3px] border-b-transparent"></div>
                                     </div>
                                   </div>
                                 </div>
                               </div>
                             </div>
                             
                             {/* Text Overlay */}
                             <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center pointer-events-none">
                               <div className="text-center">
                                 <div className="bg-green-100 text-green-800 px-4 py-2 rounded-lg shadow-lg">
                                   <span className="font-medium">Moving to Article Generation...</span>
                                 </div>
                               </div>
                              </div>
                             </div>}
                          
                           {/* Custom Instructions Card - only for final approval stage */}
                           {activeStage === 'awaiting_final_approval' && <CustomInstructionsCard userId={user?.id || ''} customerId={customerId || ''} articleId={item.id} />}
                         </CardContent>
                      </Card>;
              }).filter(Boolean)}
             </div>}
        </div>
          </div>
      </div>
      </div>

      {/* Debug Components - Only for yacov@ygl.co.il - At Bottom */}
      {user?.email === 'yacov@ygl.co.il' && (
        <div className="mt-8 space-y-4">
          <ArticleStatusDebugger />
          <LiveProcessingIndicator />
          <FixStuckArticles />
          <PipelineDebug />
          <CustomerArticleSummary />
          <BannerGenerationDebug />
          <YouTubeKeyAccessDebugger />
          <NewSuggestionsDiagnostic />
          <ArticlePipelineDiagnostic />
          <ManualStuckArticleFix />
        </div>
      )}

      {/* Article Review Modal */}
      <Dialog open={!!reviewArticle} onOpenChange={() => setReviewArticle(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-3">
              <FileText className="w-5 h-5 text-amber-400" />
              {reviewArticle?.title}
              {reviewArticle?.channel_name && <span>
                  <span>•</span>
                  <span>Channel: {reviewArticle.channel_name}</span>
                </span>}
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              Review the generated article content before publishing.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="h-[60vh] mt-4">
            <div className="prose prose-slate prose-invert max-w-none">
              {reviewArticle?.content ? <div className="text-slate-300 leading-relaxed whitespace-pre-line" dangerouslySetInnerHTML={{ __html: createSafeHTML(reviewArticle.content?.replace(/\n\n/g, '</p><p>')?.replace(/^/, '<p>')?.replace(/$/, '</p>') || '') }} /> : <div className="text-center py-12 text-slate-400">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No content available yet.</p>
                  <p className="text-sm mt-2">The article is still being generated.</p>
                </div>}
            </div>
          </ScrollArea>

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-700">
            <Button variant="outline" size="sm" className="border-slate-600 text-slate-300 hover:bg-slate-700/50" onClick={() => setReviewArticle(null)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Article Viewing Modal */}
      <Dialog open={!!viewingArticle} onOpenChange={() => setViewingArticle(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {viewingArticle?.title || 'Article Content'}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh]">
            <div className="prose prose-slate prose-invert max-w-none">
              {viewingArticle?.content ? (
                <div className="text-slate-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: createSafeHTML(viewingArticle.content) }} />
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No content available yet.</p>
                  <p className="text-sm mt-2">The article is still being generated.</p>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="flex justify-between items-center gap-3 mt-6 pt-4 border-t border-slate-700">
            <div className="text-sm text-slate-400">
              {viewingArticle?.channel_name && <span>Channel: {viewingArticle.channel_name}</span>}
            </div>
            <Button variant="outline" size="sm" className="border-slate-600 text-slate-300 hover:bg-slate-700/50" onClick={() => setViewingArticle(null)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Publishing Modal */}
      <PublishingModal isOpen={publishingModal.isOpen} onClose={() => setPublishingModal({
      isOpen: false,
      type: null,
      item: null
    })} item={publishingModal.item} modalType={publishingModal.type} onPublish={() => {
      setPublishingModal({
        isOpen: false,
        type: null,
        item: null
      });
      // Real-time subscriptions will handle data updates automatically
    }} />

      {/* Banner View Modal */}
      <Dialog open={bannerViewModal.isOpen} onOpenChange={open => setBannerViewModal({
      isOpen: open,
      article: null
    })}>
        <DialogContent className="max-w-4xl bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 border-white/20">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Image className="w-5 h-5 text-purple-400" />
              Article Banner - {bannerViewModal.article?.title}
            </DialogTitle>
          </DialogHeader>
          
          {bannerViewModal.article && <div className="space-y-4">
              {bannerViewModal.article.featured_image_url ? <div className="relative">
                  <img src={bannerViewModal.article.featured_image_url} alt={`Banner for ${bannerViewModal.article.title}`} className="w-full h-auto rounded-lg border border-white/10" onError={e => {
              e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDQwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjQwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiMzNzM3MzciLz48dGV4dCB4PSIyMDAiIHk9IjEwMCIgZmlsbD0iIzk5OTk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSI+Tm8gSW1hZ2UgQXZhaWxhYmxlPC90ZXh0Pjwvc3ZnPgo=';
            }} />
                </div> : <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-white/20 rounded-lg">
                  <Image className="w-12 h-12 text-gray-400 mb-4" />
                  <p className="text-white text-lg font-medium mb-2">No Banner Generated</p>
                  <p className="text-gray-400 text-center mb-4">
                    This article doesn't have a banner yet. Generate one to see it here.
                  </p>
                  <ArticleBannerPreview articleId={bannerViewModal.article.id} articleTitle={bannerViewModal.article.title} articleSummary={bannerViewModal.article.excerpt || ''} channelName={bannerViewModal.article.channel_name} onBannerGenerated={() => {
              // Real-time subscriptions will handle data updates automatically
              setBannerViewModal({
                isOpen: false,
                article: null
              });
            }} />
                </div>}
            </div>}
        </DialogContent>
      </Dialog>

      {/* Remove from Queue Confirmation Dialog */}
      <AlertDialog open={!!removeConfirmItem} onOpenChange={() => setRemoveConfirmItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from Publishing Queue</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this article from the publishing queue? It will be moved back to the banner approval stage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemoveFromQueue}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
};

export default AuthorityDashboard;