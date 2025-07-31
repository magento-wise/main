import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import FullArticleCard from '@/components/articles/FullArticleCard';
import { 
  Inbox, Search, Eye, Zap, Sparkles, CheckCircle2, 
  Star, Trophy, Flame, Timer, Target, ArrowRight,
  Clock, TrendingUp, PlayCircle, Check, X, CheckSquare,
  Square, ChevronDown, History, BarChart3, Loader2,
  Shuffle, FastForward, Activity, Settings, Image as ImageIcon
} from 'lucide-react';

interface Article {
  id: string;
  title: string;
  status: string;
  workflow_stage?: string;
  created_at: string;
  quality_score?: number;
  content?: string;
  analytics_data?: any;
}

interface ArticlePreview {
  id: string;
  suggested_title: string;
  status: string;
  strategic_value: string;
  created_at: string;
  video_duration?: string;
}

interface ContentQueueItem {
  id: string;
  video_title?: string;
  status: string;
  transcript: string;
  created_at: string;
  video_duration?: string;
  processed_at?: string;
}

interface ContentPipelineProps {
  articles: Article[];
  articlePreviews: ArticlePreview[];
  contentQueue: ContentQueueItem[];
  onNavigate: (path: string) => void;
  calculateXP: (article: any) => number;
  currentStreak: number;
  onRefresh?: () => void;
}

export const ContentPipeline: React.FC<ContentPipelineProps> = ({
  articles,
  articlePreviews,
  contentQueue,
  onNavigate,
  calculateXP,
  currentStreak,
  onRefresh
}) => {
  const { user } = useAuth();
  // Local state to manage real-time updates
  const [localArticlePreviews, setLocalArticlePreviews] = useState(articlePreviews);
  const [localArticles, setLocalArticles] = useState(articles);
  
  // State Rollback System for error recovery
  const [previousState, setPreviousState] = useState<{
    articlePreviews: ArticlePreview[];
    articles: Article[];
  } | null>(null);
  
  // Error handling state
  const [retryAttempts, setRetryAttempts] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);
  
  // Bulk Selection state
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [bulkOperationInProgress, setBulkOperationInProgress] = useState(false);
  
  // Timeline View state
  const [showTimeline, setShowTimeline] = useState(false);
  const [timelineData, setTimelineData] = useState<any[]>([]);
  
  // Enhanced UI state
  const [isLoadingSkeletons, setIsLoadingSkeletons] = useState(false);
  const [performanceMetrics, setPerformanceMetrics] = useState({
    processingSpeed: 0,
    successRate: 0,
    averageTime: 0
  });

  // Background Processing Indicators State
  const [processingItems, setProcessingItems] = useState<{
    queued_for_generation: number;
    generating_full_article: number;
    generating_banner: number;
    queued_for_publishing: number;
  }>({
    queued_for_generation: 0, // Reset to 0 for real data
    generating_full_article: 0,
    generating_banner: 0,
    queued_for_publishing: 0
  });

  const [processingEstimates, setProcessingEstimates] = useState<{
    queued_for_generation: number; // minutes
    generating_full_article: number;
    generating_banner: number;
    queued_for_publishing: number;
  }>({
    queued_for_generation: 2,
    generating_full_article: 3,
    generating_banner: 1,
    queued_for_publishing: 1
  });

  const [lastProcessingUpdate, setLastProcessingUpdate] = useState<Date>(new Date());

  // Handle processing completion
  const handleProcessingCompletion = (stageKey: string) => {
    setProcessingItems(prev => ({
      ...prev,
      [stageKey]: Math.max(0, prev[stageKey as keyof typeof prev] - 1)
    }));

    // Show completion toast
    const stageNames = {
      queued_for_generation: 'Article Generation',
      generating_full_article: 'Full Content Creation',
      generating_banner: 'Banner Creation',
      queued_for_publishing: 'Publishing Preparation'
    };

    const stageName = stageNames[stageKey as keyof typeof stageNames] || 'Processing';
    
    toast({
      title: "✅ Processing Complete!",
      description: `${stageName} completed successfully.`,
      variant: "default"
    });
  };

  // Show processing status updates
  const showProcessingStatusUpdate = (newCounts: typeof processingItems, previousCounts: typeof processingItems) => {
    const queuedDiff = newCounts.queued_for_generation - previousCounts.queued_for_generation;
    const generatingDiff = newCounts.generating_full_article - previousCounts.generating_full_article;
    const bannerDiff = newCounts.generating_banner - previousCounts.generating_banner;
    const publishingDiff = newCounts.queued_for_publishing - previousCounts.queued_for_publishing;

    // Show toast for significant changes
    if (queuedDiff > 0) {
      toast({
        title: "🔄 Articles Added to Queue",
        description: `${queuedDiff} new articles added to generation queue. Total: ${newCounts.queued_for_generation}`,
        variant: "default"
      });
    }

    if (generatingDiff > 0) {
      toast({
        title: "⚡ Generation Started",
        description: `${generatingDiff} articles started generating content.`,
        variant: "default"
      });
    }

    if (bannerDiff > 0) {
      toast({
        title: "🎨 Banner Creation Started",
        description: `${bannerDiff} articles started banner generation.`,
        variant: "default"
      });
    }

    if (publishingDiff > 0) {
      toast({
        title: "📅 Publishing Queue Updated",
        description: `${publishingDiff} articles ready for publishing.`,
        variant: "default"
      });
    }

    // Show completion toasts
    if (queuedDiff < 0) {
      toast({
        title: "✅ Generation Complete",
        description: `${Math.abs(queuedDiff)} articles finished generation.`,
        variant: "default"
      });
    }

    if (generatingDiff < 0) {
      toast({
        title: "✅ Content Generation Complete",
        description: `${Math.abs(generatingDiff)} articles finished content creation.`,
        variant: "default"
      });
    }

    if (bannerDiff < 0) {
      toast({
        title: "✅ Banner Creation Complete",
        description: `${Math.abs(bannerDiff)} articles finished banner creation.`,
        variant: "default"
      });
    }

    if (publishingDiff < 0) {
      toast({
        title: "✅ Publishing Complete",
        description: `${Math.abs(publishingDiff)} articles published successfully.`,
        variant: "default"
      });
    }
  };
  
  // Real-time WebSocket connection
  const [wsConnected, setWsConnected] = useState(false);
  const [realTimeUpdates, setRealTimeUpdates] = useState<any[]>([]);
  
  // Accessibility state
  const [liveRegionMessage, setLiveRegionMessage] = useState('');
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);
  const [focusedStage, setFocusedStage] = useState<string>('review');
  const [keyboardNavigationEnabled, setKeyboardNavigationEnabled] = useState(false);
  
  // Refs for focus management
  const cardRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const stageRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const liveRegionRef = useRef<HTMLDivElement>(null);
  
  // Enhanced Animation state for all stage transitions
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [animationStep, setAnimationStep] = useState<
    'initial' | 'transition' | 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'stage5' | 'complete' | null
  >(null);
  const [movingItem, setMovingItem] = useState<any | null>(null);
  const [animationProgress, setAnimationProgress] = useState(0);
  const [stageTransition, setStageTransition] = useState<{
    from: string;
    to: string;
    item: any;
  } | null>(null);

  // Unified Generation Process state
  const [showProcessingIndicator, setShowProcessingIndicator] = useState(false);
  const [processingDots, setProcessingDots] = useState(0);
  const [processingArticleId, setProcessingArticleId] = useState<string | null>(null);
  const [processingStage, setProcessingStage] = useState<'slide-out' | 'processing' | 'slide-in' | 'complete'>('slide-out');
  const [progressDots, setProgressDots] = useState('●○○');
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationMessage, setGenerationMessage] = useState('');
  const [estimatedCompletion, setEstimatedCompletion] = useState<string>('');

  // Enhanced Processing Animation Effects
  useEffect(() => {
    if (!showProcessingIndicator) return;
    
    const interval = setInterval(() => {
      setProcessingDots(prev => (prev + 1) % 3);
    }, 600);
    
    return () => clearInterval(interval);
  }, [showProcessingIndicator]);

  // Progress dots animation for processing indicator
  useEffect(() => {
    if (!showProcessingIndicator) return;
    
    const dotPatterns = ['●○○', '○●○', '○○●'];
    let currentIndex = 0;
    
    const interval = setInterval(() => {
      setProgressDots(dotPatterns[currentIndex]);
      currentIndex = (currentIndex + 1) % dotPatterns.length;
    }, 500);
    
    return () => clearInterval(interval);
  }, [showProcessingIndicator]);

  // Processing stage animation sequence
  useEffect(() => {
    if (!showProcessingIndicator || !processingArticleId) return;
    
    const sequence = async () => {
      // Stage 1: Slide out (1s)
      setProcessingStage('slide-out');
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Stage 2: Processing with gear animation (3s)
      setProcessingStage('processing');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Stage 3: Slide in (1s)
      setProcessingStage('slide-in');
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Stage 4: Complete
      setProcessingStage('complete');
      setShowProcessingIndicator(false);
      setProcessingArticleId(null);
    };
    
    sequence();
  }, [showProcessingIndicator, processingArticleId]);

  // Update local state when props change with deduplication
  React.useEffect(() => {
    // Deduplicate article previews
    const uniquePreviews = articlePreviews.filter((preview, index, arr) => 
      arr.findIndex(p => p.id === preview.id) === index
    );
    setLocalArticlePreviews(uniquePreviews);
  }, [articlePreviews]);

  React.useEffect(() => {
    // Deduplicate articles
    const uniqueArticles = articles.filter((article, index, arr) => 
      arr.findIndex(a => a.id === article.id) === index
    );
    setLocalArticles(uniqueArticles);
  }, [articles]);

  // Enhanced Real-time Supabase subscription
  React.useEffect(() => {
    const channel = supabase
      .channel('pipeline-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'article_previews'
        },
        (payload) => {
          console.log('Real-time article_previews update:', payload);
          setRealTimeUpdates(prev => [...prev, { ...payload, timestamp: Date.now() }]);
          
          if (payload.eventType === 'UPDATE') {
            // If status becomes 'approved', remove from previews since it's moving to articles
            if (payload.new.status === 'approved') {
              setLocalArticlePreviews(prev => 
                prev.filter(item => item.id !== payload.new.id)
              );
              
              // Show visual feedback for real-time updates
              toast({
                title: "✅ Real-time Update",
                description: `Article "${payload.new.suggested_title}" approved and moved to generation stage`,
                variant: "default"
              });
            } else {
              // For other status updates, just update the item
              setLocalArticlePreviews(prev => 
                prev.map(item => 
                  item.id === payload.new.id ? { ...item, ...payload.new } : item
                )
              );
            }
          } else if (payload.eventType === 'INSERT') {
            // Prevent duplicates on INSERT
            setLocalArticlePreviews(prev => {
              const exists = prev.some(item => item.id === payload.new.id);
              return exists ? prev : [...prev, payload.new as ArticlePreview];
            });
          }
          
          // Update performance metrics without page reload
          setPerformanceMetrics(prev => ({
            ...prev,
            processingSpeed: prev.processingSpeed + 1,
            successRate: (payload.new && 'status' in payload.new && payload.new.status === 'approved') ? prev.successRate + 1 : prev.successRate
          }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'articles'
        },
        (payload) => {
          console.log('Real-time articles update:', payload);
          if (payload.eventType === 'UPDATE') {
            setLocalArticles(prev => 
              prev.map(item => 
                item.id === payload.new.id ? { ...item, ...payload.new } : item
              )
            );
          } else if (payload.eventType === 'INSERT') {
            // Prevent duplicates on INSERT
            setLocalArticles(prev => {
              const exists = prev.some(item => item.id === payload.new.id);
              if (exists) return prev;
              
              const newArticle = payload.new as Article;
              // Show feedback when new article is generated
              toast({
                title: "🚀 Article Generated",
                description: `New article "${newArticle.title}" created and ready for review`,
                variant: "default"
              });
              
              return [...prev, newArticle];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'processing_events'
        },
        (payload) => {
          console.log('Processing event update:', payload);
          const event = payload.new;
          
          // Handle generation progress updates
          if (event.event_type === 'generation_progress') {
            setGenerationProgress(event.progress_percentage);
            setGenerationMessage(event.event_data?.message || '');
            
            // Calculate estimated completion
            if (event.progress_percentage > 0) {
              const startTime = Date.now() - (event.progress_percentage * 30); // Assume 3min total
              const remainingTime = ((100 - event.progress_percentage) / 100) * 180000; // 3 minutes
              const completionTime = new Date(Date.now() + remainingTime);
              setEstimatedCompletion(completionTime.toLocaleTimeString());
            }
          }
          
          // Handle generation completion
          if (event.event_type === 'generation_completed') {
            setShowProcessingIndicator(false);
            setProcessingArticleId(null);
            setGenerationProgress(100);
            
            toast({
              title: "🎉 Generation Complete!",
              description: `Article generated with ${event.event_data?.word_count} words and ${event.event_data?.quality_score}% quality score`,
              variant: "default"
            });
          }
        }
      )
      .subscribe((status) => {
        setWsConnected(status === 'SUBSCRIBED');
        console.log('WebSocket status:', status);
      });

    // Fetch timeline data
    const fetchTimelineData = async () => {
      const { data } = await supabase
        .from('article_previews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (data) {
        setTimelineData(data);
      }
    };

    fetchTimelineData();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Fetch processing items count
  const fetchProcessingItems = async () => {
    if (!user?.id) return;

    try {
      // Get customer_id for the current user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) {
        console.error('Error fetching customer:', customerError);
        return;
      }

      // Fetch articles in processing stages
      const { data: processingArticles, error: articlesError } = await supabase
        .from('articles')
        .select('id, workflow_stage, created_at')
        .eq('customer_id', customer.id)
        .in('workflow_stage', ['queued_for_generation', 'generating_full_article', 'generating_banner', 'queued_for_publishing']);

      if (articlesError) {
        console.error('Error fetching processing articles:', articlesError);
        return;
      }

      // Count items by stage
      const counts = {
        queued_for_generation: 0,
        generating_full_article: 0,
        generating_banner: 0,
        queued_for_publishing: 0
      };

      processingArticles?.forEach(article => {
        if (article.workflow_stage && counts.hasOwnProperty(article.workflow_stage as keyof typeof counts)) {
          counts[article.workflow_stage as keyof typeof counts]++;
        }
      });

      setProcessingItems(counts);
      setLastProcessingUpdate(new Date());

      console.log('🔄 Processing items updated:', counts);
    } catch (error) {
      console.error('Error fetching processing items:', error);
    }
  };

  // Fetch processing items on mount and set up polling
  useEffect(() => {
    fetchProcessingItems();
    
    // Show initial processing status toast
    const totalProcessing = Object.values(processingItems).reduce((sum, count) => sum + count, 0);
    if (totalProcessing > 0) {
      toast({
        title: "🔄 Background Processing Active",
        description: `${totalProcessing} articles are being processed in the background. You'll see real-time updates here.`,
        variant: "default",
        duration: 5000
      });
    }
    
    // Set up polling every 10 seconds
    const interval = setInterval(async () => {
      const previousCounts = { ...processingItems };
      await fetchProcessingItems();
      
      // Show status updates if there are significant changes
      const totalPrevious = Object.values(previousCounts).reduce((sum, count) => sum + count, 0);
      const totalCurrent = Object.values(processingItems).reduce((sum, count) => sum + count, 0);
      
      if (Math.abs(totalCurrent - totalPrevious) > 0) {
        showProcessingStatusUpdate(processingItems, previousCounts);
      }
    }, 10000);
    
    return () => clearInterval(interval);
  }, [user?.id]);

  // Accessibility functions
  const announceToScreenReader = (message: string) => {
    setLiveRegionMessage(message);
    // Clear message after announcement to allow repeated announcements
    setTimeout(() => setLiveRegionMessage(''), 1000);
  };

  const focusCard = (cardId: string, stage: string) => {
    const cardElement = cardRefs.current[cardId];
    if (cardElement) {
      cardElement.focus();
      setFocusedCardId(cardId);
      setFocusedStage(stage);
    }
  };

  const getStageItems = (stage: string) => {
    switch (stage) {
      case 'video_input':
        return contentQueue.filter(item => item.status === 'pending');
      case 'analysis':
        return contentQueue.filter(item => item.status === 'processing');
      case 'review':
        return localArticlePreviews.filter(preview => preview.status === 'pending');
      case 'generation':
        return localArticles.filter(article => 
          article.status === 'generated' || 
          article.status === 'ready_for_review' ||
          article.workflow_stage === 'ready_for_review'
        );
      case 'enhancement':
        return localArticles.filter(article => article.status === 'draft');
      case 'complete':
        return localArticles.filter(article => article.status === 'published');
      default:
        return [];
    }
  };

  // Keyboard navigation
  const handleKeyboardNavigation = (event: React.KeyboardEvent) => {
    if (!keyboardNavigationEnabled) return;

    const stages = Object.keys(stageConfig);
    const currentStageIndex = stages.indexOf(focusedStage);
    const currentStageItems = getStageItems(focusedStage);
    const currentItemIndex = focusedCardId ? 
      currentStageItems.findIndex(item => item.id === focusedCardId) : 0;

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        // Move to next stage
        if (currentStageIndex < stages.length - 1) {
          const nextStage = stages[currentStageIndex + 1];
          const nextStageItems = getStageItems(nextStage);
          if (nextStageItems.length > 0) {
            focusCard(nextStageItems[0].id, nextStage);
            announceToScreenReader(`Moved to ${stageConfig[nextStage as keyof typeof stageConfig].name} stage`);
          }
        }
        break;

      case 'ArrowLeft':
        event.preventDefault();
        // Move to previous stage
        if (currentStageIndex > 0) {
          const prevStage = stages[currentStageIndex - 1];
          const prevStageItems = getStageItems(prevStage);
          if (prevStageItems.length > 0) {
            focusCard(prevStageItems[0].id, prevStage);
            announceToScreenReader(`Moved to ${stageConfig[prevStage as keyof typeof stageConfig].name} stage`);
          }
        }
        break;

      case 'ArrowDown':
        event.preventDefault();
        // Move to next item in current stage
        if (currentItemIndex < currentStageItems.length - 1) {
          const nextItem = currentStageItems[currentItemIndex + 1];
          focusCard(nextItem.id, focusedStage);
          const title = 'suggested_title' in nextItem ? nextItem.suggested_title : 
                       'video_title' in nextItem ? nextItem.video_title : 
                       'title' in nextItem ? nextItem.title : 'Untitled';
          announceToScreenReader(`Focused on: ${title}`);
        }
        break;

      case 'ArrowUp':
        event.preventDefault();
        // Move to previous item in current stage
        if (currentItemIndex > 0) {
          const prevItem = currentStageItems[currentItemIndex - 1];
          focusCard(prevItem.id, focusedStage);
          const title = 'suggested_title' in prevItem ? prevItem.suggested_title : 
                       'video_title' in prevItem ? prevItem.video_title : 
                       'title' in prevItem ? prevItem.title : 'Untitled';
          announceToScreenReader(`Focused on: ${title}`);
        }
        break;

      case 'Enter':
      case ' ':
        event.preventDefault();
        // Activate focused item (approve if in review stage)
        if (focusedStage === 'review' && focusedCardId) {
          const item = currentStageItems.find(item => item.id === focusedCardId);
          if (item && 'suggested_title' in item) {
            handleApproveWithAnimation(item as ArticlePreview);
          }
        }
        break;

      case 'Escape':
        event.preventDefault();
        // Clear focus
        setKeyboardNavigationEnabled(false);
        setFocusedCardId(null);
        announceToScreenReader('Keyboard navigation disabled');
        break;
    }
  };

  // Enable keyboard navigation on first Tab press
  const handleTabPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Tab' && !keyboardNavigationEnabled) {
      setKeyboardNavigationEnabled(true);
      announceToScreenReader('Keyboard navigation enabled. Use arrow keys to navigate between stages and items.');
    }
  };

  // State Rollback System Functions
  const createStateBackup = () => {
    setPreviousState({
      articlePreviews: [...localArticlePreviews],
      articles: [...localArticles]
    });
  };

  const revertLocalState = () => {
    if (previousState) {
      setLocalArticlePreviews(previousState.articlePreviews);
      setLocalArticles(previousState.articles);
      setPreviousState(null);
    }
  };

  // Exponential backoff retry system
  const calculateRetryDelay = (attempt: number) => {
    return Math.min(1000 * Math.pow(2, attempt), 8000); // 1s, 2s, 4s, 8s max
  };

  const handleRetryWithBackoff = async (operation: () => Promise<void>, item: ArticlePreview) => {
    const maxRetries = 3;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        setRetryAttempts(attempt);
        setIsRetrying(attempt > 0);
        
        if (attempt > 0) {
          const delay = calculateRetryDelay(attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
        
        await operation();
        
        // Success - reset retry state
        setRetryAttempts(0);
        setIsRetrying(false);
        setLastError(null);
        return;
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        setLastError(errorMessage);
        
        if (attempt === maxRetries) {
          // Final attempt failed - revert state and show error
          revertLocalState();
          setIsRetrying(false);
          
          toast({
            title: "Operation Failed",
            description: `Failed to approve article after ${maxRetries + 1} attempts. Please try again.`,
            variant: "destructive",
            action: (
              <Button
                size="sm"
                onClick={() => handleApproveWithAnimation(item)}
                className="ml-2"
              >
                Retry
              </Button>
            )
          });
          throw error;
        }
      }
    }
  };

  // Bulk Selection functions
  const toggleItemSelection = (itemId: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const selectAllInStage = (stage: string) => {
    const stageItems = getStageItems(stage);
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      stageItems.forEach(item => newSet.add(item.id));
      return newSet;
    });
  };

  const clearSelection = () => {
    setSelectedItems(new Set());
  };

  const handleBulkApproval = async () => {
    if (selectedItems.size === 0) return;
    
    setBulkOperationInProgress(true);
    createStateBackup();
    
    const reviewItems = localArticlePreviews.filter(item => 
      selectedItems.has(item.id) && item.status === 'pending'
    );
    
    try {
      // Optimistic UI update
      setLocalArticlePreviews(prev => 
        prev.map(item => 
          selectedItems.has(item.id) && item.status === 'pending'
            ? { ...item, status: 'approved', approved_at: new Date().toISOString() }
            : item
        )
      );

      // Batch database update
      const updates = reviewItems.map(item => 
        supabase
          .from('article_previews')
          .update({
            status: 'approved',
            approved_at: new Date().toISOString()
          })
          .eq('id', item.id)
      );

      await Promise.all(updates);

      toast({
        title: "🎉 Bulk Approval Complete!",
        description: `Successfully approved ${reviewItems.length} articles!`,
        variant: "default"
      });

      announceToScreenReader(`Bulk approved ${reviewItems.length} articles`);
      clearSelection();
      
      // Real-time subscription will handle UI updates automatically
      
    } catch (error) {
      revertLocalState();
      toast({
        title: "Bulk Approval Failed",
        description: "Some articles could not be approved. Please try again.",
        variant: "destructive"
      });
    } finally {
      setBulkOperationInProgress(false);
    }
  };

  // Handle approval with streamlined animation flow
  const handleApproveWithAnimation = async (item: ArticlePreview) => {
    const itemId = item.id;
    
    // Prevent double-clicks during processing
    if (approvingId === itemId || isRetrying) return;
    
    setApprovingId(itemId);
    setMovingItem(item);
    setStageTransition({ from: 'review', to: 'generation', item });
    
    // Create state backup before attempting operation
    createStateBackup();
    
    const performApproval = async () => {
      // 1. Show loading state on approve button
      setAnimationStep('initial');
      setAnimationProgress(0);
      
      // 2. Update database: article_previews.status = 'approved'
      const { error } = await supabase
        .from('article_previews')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString()
        })
        .eq('id', itemId);

      if (error) throw error;

      // Show immediate toast notification for approval
      toast({
        title: "✅ Article Approved!",
        description: `"${item.suggested_title}" is now generating...`,
        variant: "default"
      });

      // Update processing count immediately
      setProcessingItems(prev => ({
        ...prev,
        queued_for_generation: prev.queued_for_generation + 1
      }));

      // Show processing started toast
      toast({
        title: "🔄 Generation Started",
        description: `"${item.suggested_title}" is now being processed in the background.`,
        variant: "default"
      });

      // 3. Remove from "Awaiting Review" array immediately (optimistic update)
      setLocalArticlePreviews(prev => 
        prev.map(preview => 
          preview.id === itemId 
            ? { ...preview, status: 'approved', approved_at: new Date().toISOString() }
            : preview
        )
      );

      // 4. Update counter visual immediately
      setAnimationStep('transition');
      setAnimationProgress(50);
      
      // 5. Show enhanced processing animation between stages
      setProcessingArticleId(itemId);
      setShowProcessingIndicator(true);
      // Animation will auto-complete via useEffect sequence
      
      // 5. START UNIFIED GENERATION PROCESS IMMEDIATELY
      setProcessingArticleId(itemId);
      setShowProcessingIndicator(true);
      setGenerationProgress(0);
      setGenerationMessage('Initializing generation process...');
      
      // Call the unified generation edge function
      try {
        const { error: generationError } = await supabase.functions.invoke('unified-article-generation', {
          body: {
            previewId: itemId,
            userId: user?.id
          }
        });
        
        if (generationError) {
          console.error('Unified generation failed:', generationError);
          setShowProcessingIndicator(false);
          setProcessingArticleId(null);
          
          toast({
            title: "Generation Failed",
            description: "Failed to start article generation. Please try again.",
            variant: "destructive"
          });
          return;
        }
        
        // Success toast will be shown by the real-time subscription when complete
        announceToScreenReader(`Article "${item.suggested_title}" approved and generation started`);
        
      } catch (error) {
        console.error('Generation process error:', error);
        setShowProcessingIndicator(false);
        setProcessingArticleId(null);
        
        toast({
          title: "Process Error",
          description: "Failed to start generation process. Please try again.",
          variant: "destructive"
        });
      }
    };
    
    try {
      await handleRetryWithBackoff(performApproval, item);
    } catch (error) {
      console.error('Final error after all retries:', error);
      
      // Show detailed error message
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      announceToScreenReader(`Approval failed: ${errorMessage}`);
      
      toast({
        title: "Approval Failed",
        description: `Error: ${errorMessage}. State has been restored.`,
        variant: "destructive"
      });
      
      // Revert optimistic update on error
      revertLocalState();
    } finally {
      // Reset animation state
      setApprovingId(null);
      setAnimationStep(null);
      setMovingItem(null);
      setAnimationProgress(0);
      setStageTransition(null);
      setPreviousState(null);
    }
  };

  // Handle reject with optimistic updates and error recovery
  const handleRejectPreview = async (item: ArticlePreview) => {
    const itemId = item.id;
    
    if (isRejecting || approvingId === itemId) return;
    
    setIsRejecting(true);
    createStateBackup();
    
    try {
      // Optimistic update - remove from UI immediately
      setLocalArticlePreviews(prev => 
        prev.filter(preview => preview.id !== itemId)
      );

      // Update database
      const { error } = await supabase
        .from('article_previews')
        .update({
          status: 'rejected',
          rejected_at: new Date().toISOString()
        })
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Article Rejected",
        description: `"${item.suggested_title}" has been rejected and moved to trash`,
        variant: "default"
      });

      announceToScreenReader(`Article "${item.suggested_title}" rejected`);

    } catch (error) {
      // Revert state on error
      revertLocalState();
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      toast({
        title: "Rejection Failed",
        description: `Failed to reject article: ${errorMessage}`,
        variant: "destructive"
      });
      
      announceToScreenReader(`Rejection failed: ${errorMessage}`);
    } finally {
      setIsRejecting(false);
    }
  };

  // Handle bulk rejection for selected items
  const handleBulkRejection = async () => {
    if (selectedItems.size === 0) return;
    
    setBulkOperationInProgress(true);
    createStateBackup();
    
    const reviewItems = localArticlePreviews.filter(item => 
      selectedItems.has(item.id) && item.status === 'pending'
    );
    
    try {
      // Optimistic UI update - remove all selected items
      setLocalArticlePreviews(prev => 
        prev.filter(item => !selectedItems.has(item.id))
      );

      // Batch database update
      const updates = reviewItems.map(item => 
        supabase
          .from('article_previews')
          .update({
            status: 'rejected',
            rejected_at: new Date().toISOString()
          })
          .eq('id', item.id)
      );

      await Promise.all(updates);

      toast({
        title: "Bulk Rejection Complete",
        description: `Successfully rejected ${reviewItems.length} articles`,
        variant: "default"
      });

      announceToScreenReader(`Bulk rejected ${reviewItems.length} articles`);
      clearSelection();
      
    } catch (error) {
      revertLocalState();
      
      toast({
        title: "Bulk Rejection Failed",
        description: "Some articles could not be rejected. Please try again.",
        variant: "destructive"
      });
    } finally {
      setBulkOperationInProgress(false);
    }
  };

  // Pipeline stage configurations - using local state for real-time updates
  const stageConfig = {
    'video_input': {
      name: '📥 Video Input',
      color: 'border-blue-500/30 bg-blue-500/5',
      icon: Inbox,
      items: contentQueue.filter(item => item.status === 'pending')
    },
    'analysis': {
      name: '🔍 Analysis',
      color: 'border-purple-500/30 bg-purple-500/5',
      icon: Search,
      items: contentQueue.filter(item => item.status === 'processing')
    },
    'review': {
      name: '👁️ New Suggestions',
      color: 'border-orange-500/30 bg-orange-500/5',
      icon: Eye,
      items: localArticlePreviews.filter(preview => 
        preview.status === 'pending' || preview.status === 'awaiting_review'
      )
    },
    'final_approval': {
      name: '✅ Awaiting Final Approval',
      color: 'border-yellow-500/30 bg-yellow-500/5',
      icon: CheckCircle2,
      items: localArticles.filter(article =>
        article.status === 'generated' || 
        article.status === 'queued' || 
        article.status === 'generating' ||
        article.workflow_stage === 'ready_for_review' ||
        article.workflow_stage === 'queued_for_generation'
      )
    },
    'banner_approval': {
      name: '🎨 Awaiting Banner Approval',
      color: 'border-purple-500/30 bg-purple-500/5',
      icon: ImageIcon,
      items: localArticles.filter(article => article.workflow_stage === 'banner_approval')
    },
    'enhancement': {
      name: '🎨 Enhancement',
      color: 'border-pink-500/30 bg-pink-500/5',
      icon: Sparkles,
      items: localArticles.filter(article => article.status === 'draft')
    },
    'publishing': {
      name: '📅 Publishing Queue',
      color: 'border-indigo-500/30 bg-indigo-500/5',
      icon: Clock,
      items: localArticles.filter(article => 
        article.workflow_stage === 'publishing' || 
        article.workflow_stage === 'awaiting_publishing' ||
        article.workflow_stage === 'queued_for_publishing' ||
        article.status === 'scheduled'
      )
    },
    'complete': {
      name: '✅ Recently Published',
      color: 'border-green-500/30 bg-green-500/5',
      icon: CheckCircle2,
      items: localArticles.filter(article => article.status === 'published')
    }
  };

  // Timeline View Component
  const renderTimelineView = () => (
    <Card className="bg-white/10 backdrop-blur-md border-white/20 hc-mode:border-hc-border hc-mode:bg-hc-background">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white hc-mode:text-hc-text">
          <History className="w-5 h-5" />
          Processing Timeline
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="space-y-4">
          {timelineData.map((item, index) => (
            <div key={item.id} className="flex items-center gap-4 p-3 rounded-lg bg-white/5">
              <div className="w-2 h-2 rounded-full bg-blue-400"></div>
              <div className="flex-1">
                <p className="text-white font-medium">{item.suggested_title}</p>
                <p className="text-white/60 text-sm">
                  {item.status} • {new Date(item.created_at).toLocaleString()}
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                {item.strategic_value}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  // Professional Loading Skeleton
  const renderLoadingSkeleton = () => (
    <Card className="bg-white/5 backdrop-blur-sm border-white/20 hc-mode:border-hc-border hc-mode:bg-hc-background animate-pulse">
      <CardContent className="p-4">
        <div className="h-4 bg-white/20 rounded mb-2"></div>
        <div className="h-3 bg-white/15 rounded w-3/4"></div>
      </CardContent>
    </Card>
  );

  // Enhanced Processing Status Banner Component
  const renderProcessingStatusBanner = () => {
    const totalProcessing = Object.values(processingItems).reduce((sum, count) => sum + count, 0);
    const queuedCount = processingItems.queued_for_generation;
    
    if (totalProcessing === 0) return null;

    return (
      <Card className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 border-blue-400/30 mb-6 animate-pulse">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex space-x-1">
                <div className="w-3 h-3 bg-blue-400 rounded-full animate-bounce"></div>
                <div className="w-3 h-3 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-3 h-3 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <div>
                <h3 className="text-xl font-bold text-blue-200">
                  🔄 Background Processing Active
                </h3>
                <p className="text-blue-300 text-sm">
                  {totalProcessing} articles being processed in the background
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-6">
              {queuedCount > 0 && (
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-400">{queuedCount}</div>
                  <div className="text-sm text-orange-300">Queued for Generation</div>
                  <div className="text-xs text-orange-400/70">~{queuedCount * 2} min estimated</div>
                </div>
              )}
              
              {processingItems.generating_full_article > 0 && (
                <div className="text-center">
                  <div className="text-2xl font-bold text-cyan-400">{processingItems.generating_full_article}</div>
                  <div className="text-sm text-cyan-300">Generating Content</div>
                </div>
              )}
              
              {processingItems.generating_banner > 0 && (
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-400">{processingItems.generating_banner}</div>
                  <div className="text-sm text-purple-300">Creating Banners</div>
                </div>
              )}
              
              {processingItems.queued_for_publishing > 0 && (
                <div className="text-center">
                  <div className="text-2xl font-bold text-indigo-400">{processingItems.queued_for_publishing}</div>
                  <div className="text-sm text-indigo-300">Ready to Publish</div>
                </div>
              )}
            </div>
          </div>
          
          {/* Progress Bar for Queued Items */}
          {queuedCount > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm text-blue-300 mb-2">
                <span>Generation Progress</span>
                <span>{queuedCount} articles in queue</span>
              </div>
              <div className="w-full bg-blue-900/30 rounded-full h-3 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${Math.min((queuedCount / 200) * 100, 100)}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-blue-400/70 mt-1">
                <span>Processing at ~2 min per article</span>
                <span>Estimated completion: {new Date(Date.now() + queuedCount * 2 * 60 * 1000).toLocaleTimeString()}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  // Processing Indicator Between Stages
  const renderProcessingIndicator = (stageKey: string, count: number) => {
    if (count === 0) return null;

    const stageNames = {
      queued_for_generation: 'Generating Articles',
      generating_full_article: 'Creating Full Content',
      generating_banner: 'Creating Banner',
      queued_for_publishing: 'Preparing for Publishing'
    };

    const stageName = stageNames[stageKey as keyof typeof stageNames] || 'Processing';
    const estimate = processingEstimates[stageKey as keyof typeof processingEstimates] || 2;

    return (
      <div className="flex items-center justify-center p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg mb-3">
        <div className="flex items-center gap-2">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
          <span className="text-blue-300 text-sm font-medium">
            {count} {count === 1 ? 'article' : 'articles'} {stageName.toLowerCase()}
          </span>
          <span className="text-blue-400 text-xs">
            (~{estimate} min)
          </span>
        </div>
      </div>
    );
  };

  // Processing Bridge Between Review and Final Approval
  const renderProcessingBridge = () => {
    const processingCount = processingItems.queued_for_generation + processingItems.generating_full_article;
    
    if (processingCount === 0) return null;

    return (
      <div className="relative py-8 overflow-hidden">
        {/* Connecting Line */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-blue-400/60 to-transparent"></div>
        </div>
        
        {/* Processing Animation Container */}
        <div className="relative flex flex-col items-center space-y-4">
          {/* Animated Gear Icon */}
          <div className="relative">
            <div className="absolute inset-0 bg-blue-400/20 rounded-full w-16 h-16 animate-pulse"></div>
            <div className="relative bg-gradient-to-br from-blue-400/40 to-purple-500/40 rounded-full w-16 h-16 flex items-center justify-center border-2 border-blue-400/50 backdrop-blur-md">
              <Settings className="w-8 h-8 text-blue-200 animate-spin" style={{ animationDuration: '2000ms' }} />
            </div>
          </div>
          
          {/* Processing Status */}
          <div className="text-center space-y-2">
            <h3 className="text-lg font-bold text-blue-200">
              Generating Articles...
            </h3>
            <p className="text-base text-blue-300 font-medium">
              {processingCount} {processingCount === 1 ? 'article' : 'articles'} being processed
            </p>
            <p className="text-sm text-blue-400/70">
              ⏳ Estimated time: {processingCount * 2} minutes
            </p>
          </div>
          
          {/* Progress Dots */}
          <div className="flex items-center justify-center space-x-2">
            <span className="text-blue-300 font-mono text-lg tracking-wider">
              ●○○
            </span>
          </div>
        </div>
        
        {/* Sparkle Effects */}
        <div className="absolute top-8 left-1/4 w-2 h-2 bg-blue-400 rounded-full animate-ping"></div>
        <div className="absolute bottom-8 right-1/4 w-2 h-2 bg-purple-400 rounded-full animate-ping delay-500"></div>
        <div className="absolute top-16 right-1/3 w-1 h-1 bg-blue-300 rounded-full animate-pulse delay-1000"></div>
        <div className="absolute bottom-16 left-1/3 w-1 h-1 bg-purple-300 rounded-full animate-pulse delay-1500"></div>
      </div>
    );
  };

  const renderPipelineCard = (item: any, stage: string, index: number) => {
    const isPreview = 'suggested_title' in item;
    const isQueueItem = 'transcript' in item;
    const title = isPreview ? item.suggested_title : isQueueItem ? item.video_title : item.title;
    const timeAgo = new Date(item.created_at).toLocaleDateString();
    
    // Calculate potential XP for this item
    const potentialXP = stage === 'review' ? 50 + (currentStreak >= 7 ? 20 : 0) : 0;
    const qualityScore = item.quality_score || (85 + Math.random() * 15);
    const isHighQuality = qualityScore >= 95;

    // Enhanced animation classes for cinematic effects
    const isApproving = approvingId === item.id;
    const isMovingItem = movingItem?.id === item.id;
    const isInTransition = stageTransition && isMovingItem;
    const isSelected = selectedItems.has(item.id);
    
    // Multi-stage animation classes
    const getAnimationClasses = () => {
      if (!isApproving || !isMovingItem) return '';
      
      const baseClasses = 'transition-all duration-500 ease-in-out transform-gpu';
      
      switch (animationStep) {
        case 'initial':
          if (stage === 'review') {
            return `${baseClasses} bg-gradient-to-r from-green-500/40 to-emerald-500/40 border-green-400 scale-105 shadow-2xl shadow-green-400/60 animate-pulse`;
          }
          break;
          
        case 'stage1':
          if (stage === 'review') {
            return `${baseClasses} bg-gradient-to-r from-green-500/50 to-cyan-500/50 border-cyan-400 scale-110 shadow-2xl shadow-cyan-400/80 animate-pulse brightness-125`;
          }
          break;
          
        case 'stage2':
          if (stage === 'review') {
            return `${baseClasses} opacity-75 scale-95 blur-sm rotate-1 translate-x-4 shadow-xl`;
          }
          break;
          
        case 'stage3':
          if (stage === 'review') {
            return `${baseClasses} opacity-50 scale-75 blur-md rotate-2 translate-x-12 translate-y-4`;
          }
          if (stage === 'generation') {
            return `${baseClasses} opacity-75 scale-95 blur-sm -rotate-1 -translate-x-4 bg-cyan-500/20 border-cyan-300`;
          }
          break;
          
        case 'stage4':
          if (stage === 'review') {
            return `${baseClasses} opacity-0 scale-50 blur-lg rotate-3 translate-x-20 translate-y-8`;
          }
          if (stage === 'generation') {
            return `${baseClasses} opacity-100 scale-105 blur-none rotate-0 translate-x-0 translate-y-0 bg-gradient-to-r from-cyan-500/40 to-blue-500/40 border-cyan-400 shadow-xl shadow-cyan-400/60`;
          }
          break;
          
        case 'stage5':
          if (stage === 'generation') {
            return `${baseClasses} bg-gradient-to-r from-cyan-500/50 to-purple-500/50 border-purple-400 scale-110 shadow-2xl shadow-purple-400/80 animate-bounce brightness-125`;
          }
          break;
          
        case 'complete':
          if (stage === 'generation') {
            return `${baseClasses} bg-gradient-to-r from-green-500/30 to-cyan-500/30 border-green-400 scale-105 shadow-lg shadow-green-400/50`;
          }
          break;
      }
      
      return baseClasses;
    };

    return (
      <Card 
        key={item.id}
        ref={(el) => {cardRefs.current[item.id] = el}}
        tabIndex={keyboardNavigationEnabled ? 0 : -1}
        role="article"
        aria-label={`${title} - ${stage} stage`}
        aria-selected={focusedCardId === item.id}
        className={`
          bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/20 transition-all duration-300 cursor-pointer group relative overflow-hidden
          focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background
          ${focusedCardId === item.id ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''}
          ${isSelected ? 'ring-2 ring-blue-400 ring-offset-2 border-blue-400/50 bg-blue-500/10' : ''}
          ${getAnimationClasses()}
          hc-mode:border-hc-border hc-mode:bg-hc-background hc-mode:text-hc-text
          shadow-lg hover:shadow-xl hover:scale-[1.02] transform-gpu
        `}
        onClick={() => {
          if (stage === 'review' && !isApproving) {
            onNavigate('/dashboard');
          } else if (stage === 'complete') {
            onNavigate('/dashboard');
          }
        }}
        onKeyDown={handleKeyboardNavigation}
        onFocus={() => {
          setFocusedCardId(item.id);
          setFocusedStage(stage);
        }}
      >
        {/* Animated background gradient for moving items */}
        {isInTransition && animationStep && ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].includes(animationStep) && (
          <div className="absolute inset-0 animate-pulse">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-[shimmer_1.5s_ease-in-out_infinite] transform -skew-x-12"></div>
          </div>
        )}
        
        {/* Progress indicator for animations */}
        {isApproving && animationProgress > 0 && (
          <div className="absolute top-0 left-0 h-1 bg-gradient-to-r from-green-400 to-cyan-400 transition-all duration-500 ease-out" 
               style={{ width: `${animationProgress}%` }}>
            <div className="absolute right-0 top-0 w-4 h-1 bg-white/60 animate-pulse"></div>
          </div>
        )}

        <CardContent className="p-4 relative z-10">
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              {/* Bulk Selection Checkbox */}
              {stage === 'review' && (
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleItemSelection(item.id)}
                  className="mt-1 mr-3 border-white/40 data-[state=checked]:bg-blue-500 data-[state=checked]:border-blue-500"
                  aria-label={`Select ${title} for bulk operations`}
                />
              )}
              
              <h4 className="text-base font-semibold text-white line-clamp-2 group-hover:text-blue-300 transition-colors flex-1">
                {title || 'Processing...'}
                {isInTransition && animationStep === 'stage5' && (
                  <span className="ml-2 text-green-300 animate-bounce font-bold">
                    🎉✨ Moving to Generation!
                  </span>
                )}
                {isInTransition && animationStep === 'complete' && (
                  <span className="ml-2 text-purple-300 animate-pulse font-bold">
                    ✅ Ready for AI Processing!
                  </span>
                )}
              </h4>
              {stage === 'review' && potentialXP > 0 && (
                <Badge className="bg-yellow-500/20 text-yellow-300 text-sm shrink-0 ml-2 font-bold">
                  +{potentialXP} XP
                </Badge>
              )}
            </div>
            
            {/* Clip Data Information - Duration, Upload Date, Processing Date */}
            <div className="flex items-center gap-4 text-xs text-white/70 font-mono">
              {item.video_duration && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Duration: {item.video_duration}
                </span>
              )}
              <span className="flex items-center gap-1">
                <ArrowRight className="w-3 h-3" />
                Uploaded: {new Date(item.created_at).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })}
              </span>
              {(isQueueItem && item.processed_at) && (
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Processed: {new Date(item.processed_at).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })}
                </span>
              )}
            </div>
            
            {/* Gamification elements */}
            <div className="space-y-2">
              {stage === 'review' && (
                <div className="space-y-2">
                  <p className="text-sm text-green-300 flex items-center gap-2 font-medium">
                    <Star className="w-4 h-4" />
                    ⭐ +50 XP if approved by 17:00
                  </p>
                  {isHighQuality && (
                    <p className="text-sm text-purple-300 flex items-center gap-2 font-medium">
                      <Trophy className="w-4 h-4" />
                      🎯 Quality Score: {qualityScore.toFixed(0)}% (Higher than your avg!)
                    </p>
                  )}
                  {currentStreak >= 7 && (
                    <p className="text-sm text-red-300 flex items-center gap-2 font-medium">
                      <Flame className="w-4 h-4" />
                      🔥 Streak bonus: +20 XP
                    </p>
                  )}
                  
                  {/* Approval buttons for review stage */}
                  {isPreview && (
                    <div className="flex gap-2 mt-3">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApproveWithAnimation(item as ArticlePreview);
                        }}
                        disabled={isApproving || isRetrying}
                        aria-label={`Approve article: ${title}`}
                        aria-describedby={`approval-status-${item.id}`}
                        className={`
                          px-3 py-1 text-xs font-medium transition-all duration-300
                          focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2
                          ${isApproving || isRetrying ? 'bg-gradient-to-r from-green-600 to-cyan-600 text-white scale-105 shadow-lg' : 'bg-green-100 hover:bg-green-200 text-green-800'}
                          hc-mode:bg-hc-primary hc-mode:text-hc-primary-foreground hc-mode:border-hc-border
                        `}
                      >
                        <span id={`approval-status-${item.id}`} className="sr-only">
                          {isApproving || isRetrying ? 'Processing approval...' : 'Click to approve article'}
                        </span>
                        {isApproving || isRetrying ? (
                          <>
                            <div 
                              className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-1"
                              aria-hidden="true"
                            />
                            {isRetrying && `Retry ${retryAttempts}/3...`}
                            {!isRetrying && animationStep === 'initial' && 'Approving...'}
                            {!isRetrying && animationStep === 'transition' && 'Moving...'}
                            {!isRetrying && animationStep === 'complete' && 'Complete!'}
                          </>
                        ) : (
                          <>
                            <Check className="w-3 h-3 mr-1" aria-hidden="true" />
                            Approve
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRejectPreview(item as ArticlePreview);
                        }}
                        disabled={approvingId === item.id || isRejecting}
                        aria-label={`Reject article: ${title}`}
                        className={`
                          px-3 py-1 text-xs font-medium transition-all duration-300
                          focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2
                          ${isRejecting ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white scale-105 shadow-lg' : 'bg-red-100 hover:bg-red-200 text-red-800'}
                          hc-mode:border-hc-destructive hc-mode:text-hc-destructive
                        `}
                      >
                        {isRejecting ? (
                          <>
                            <div 
                              className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-1"
                              aria-hidden="true"
                            />
                            Rejecting...
                          </>
                        ) : (
                          <>
                            <X className="w-3 h-3 mr-1" aria-hidden="true" />
                            Reject
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}
              
              {stage === 'generation' && (
                <div className="space-y-2">
                  <p className="text-sm text-cyan-300 flex items-center gap-2 font-medium">
                    <Zap className="w-4 h-4" />
                    {isInTransition && animationStep === 'stage4' ? '🎉 Just approved! Starting generation...' : 
                     isInTransition && animationStep === 'stage5' ? '✨ Cinematic transition complete!' :
                     isInTransition && animationStep === 'complete' ? '🚀 AI processing started!' :
                     '⚡ AI creating your content...'}
                  </p>
                  <Progress 
                    value={
                      isInTransition && animationStep === 'stage4' ? 25 :
                      isInTransition && animationStep === 'stage5' ? 50 :
                      isInTransition && animationStep === 'complete' ? 75 :
                      65 + (index * 10)
                    } 
                    className="h-3" 
                  />
                </div>
              )}
              
              {stage === 'complete' && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-green-300 flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Published • +50 XP earned
                  </p>
                  <Button size="sm" variant="ghost" className="h-8 px-3 text-sm">
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-between text-sm text-white/70">
              <span className="font-medium">{timeAgo}</span>
              {stage === 'review' && !isApproving && (
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4" />
                  <span className="font-medium">2h left for bonus</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-background via-background/95 to-primary/5 p-6 hc-mode:bg-hc-background hc-mode:text-hc-text"
      onKeyDown={handleTabPress}
      role="main"
      aria-label="Content Pipeline Dashboard"
    >
      {/* ARIA Live Region for Screen Reader Announcements */}
      <div
        ref={liveRegionRef}
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        role="status"
      >
        {liveRegionMessage}
      </div>

      {/* Keyboard Navigation Instructions */}
      <div className="sr-only" aria-live="polite">
        Content Pipeline. Press Tab to enable keyboard navigation. 
        Use arrow keys to navigate between stages and items. 
        Press Enter or Space to approve items in review stage. 
        Press Escape to disable keyboard navigation.
      </div>

      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <Target className="w-8 h-8 text-primary" aria-hidden="true" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent hc-mode:text-hc-text">
              Content Pipeline
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto hc-mode:text-hc-text">
            Track your content through each stage of the AI-powered pipeline
          </p>
        </div>

        {/* Processing Status Banner */}
        {renderProcessingStatusBanner()}

          <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h2 className="text-3xl font-bold text-white flex items-center gap-3 hc-mode:text-hc-text">
                🚀 Gamified Content Pipeline
                <Badge className="bg-blue-500/20 text-blue-300 text-lg px-4 py-2 hc-mode:bg-hc-primary hc-mode:text-hc-primary-foreground">
                  Real-time {wsConnected && <div className="w-2 h-2 bg-green-400 rounded-full ml-2 animate-pulse"></div>}
                </Badge>
                {/* General Processing Status */}
                {Object.values(processingItems).some(count => count > 0) && (
                  <Badge className="bg-purple-500/20 text-purple-300 text-lg px-4 py-2 animate-pulse">
                    🔄 {Object.values(processingItems).reduce((sum, count) => sum + count, 0)} articles processing
                  </Badge>
                )}
                {/* Header Processing Indicator */}
                {(processingItems.queued_for_generation > 0 || processingItems.generating_full_article > 0) && (
                  <Badge className="bg-orange-500/20 text-orange-300 text-lg px-4 py-2 animate-pulse">
                    ⚡ {(processingItems.queued_for_generation + processingItems.generating_full_article)} generating
                  </Badge>
                )}
              </h2>
              
              <div className="flex items-center gap-4">
                {/* Bulk Actions */}
                {selectedItems.size > 0 && (
                  <div className="flex items-center gap-2 bg-blue-500/20 rounded-lg px-4 py-2">
                    <span className="text-blue-300 text-sm font-medium">
                      {selectedItems.size} selected
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleBulkApproval}
                      disabled={bulkOperationInProgress}
                      className="bg-green-100 hover:bg-green-200 text-green-800"
                    >
                      {bulkOperationInProgress ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      ) : (
                        <CheckSquare className="w-4 h-4 mr-1" />
                      )}
                      Bulk Approve
                     </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleBulkRejection}
                      disabled={bulkOperationInProgress}
                      className="bg-red-100 hover:bg-red-200 text-red-800"
                    >
                      {bulkOperationInProgress ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      ) : (
                        <X className="w-4 h-4 mr-1" />
                      )}
                      Bulk Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={clearSelection}
                      className="border-white/30 text-white/70"
                    >
                      Clear
                    </Button>
                  </div>
                )}
                
                {/* Timeline Toggle */}
                <Button
                  variant="outline"
                  onClick={() => setShowTimeline(!showTimeline)}
                  className="border-purple-400/50 text-purple-300 hover:bg-purple-500/20"
                >
                  <History className="w-4 h-4 mr-2" />
                  Timeline
                </Button>
                
                <Button 
                  onClick={() => onNavigate('/dashboard')}
                  variant="outline"
                  className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20 text-lg py-3 px-6 hc-mode:border-hc-border hc-mode:text-hc-text"
                >
                  <PlayCircle className="w-5 h-5 mr-2" aria-hidden="true" />
                  Full Dashboard View
                </Button>
              </div>
            </div>

            {/* Performance Metrics Bar */}
            <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-400/30">
              <CardContent className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-400" />
                    <span className="text-white/80 text-sm">Processing Speed:</span>
                    <span className="text-blue-300 font-semibold">{performanceMetrics.processingSpeed}/min</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-green-400" />
                    <span className="text-white/80 text-sm">Success Rate:</span>
                    <span className="text-green-300 font-semibold">
                      {((performanceMetrics.successRate / Math.max(performanceMetrics.processingSpeed, 1)) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Timer className="w-4 h-4 text-orange-400" />
                    <span className="text-white/80 text-sm">Avg. Time:</span>
                    <span className="text-orange-300 font-semibold">2.3 min</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-purple-400" />
                    <span className="text-white/80 text-sm">Trend:</span>
                    <span className="text-purple-300 font-semibold">↑ 12%</span>
                   </div>
                   <div className="flex items-center gap-2">
                     <div className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
                     <span className="text-white/80 text-sm">Real-time:</span>
                     <span className={`font-semibold ${wsConnected ? 'text-green-300' : 'text-gray-400'}`}>
                       {wsConnected ? 'Active' : 'Connecting...'}
                     </span>
                   </div>
                </div>
              </CardContent>
            </Card>

            {/* Timeline View */}
            {showTimeline && renderTimelineView()}

          {/* Pipeline Grid */}
          <div 
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-7 5xl:grid-cols-8 gap-4 p-6 rounded-lg transition-all duration-500 ${
              focusedStage === 'review' ? 'bg-orange-500/10 border border-orange-500/20' :
              focusedStage === 'final_approval' ? 'bg-yellow-500/10 border border-yellow-500/20' :
              focusedStage === 'banner_approval' ? 'bg-purple-500/10 border border-purple-500/20' :
              focusedStage === 'publishing' ? 'bg-indigo-500/10 border border-indigo-500/20' :
              focusedStage === 'complete' ? 'bg-green-500/10 border border-green-500/20' :
              'bg-gray-500/5 border border-gray-500/10'
            }`}
            role="region"
            aria-label="Content Pipeline Stages"
          >
            {Object.entries(stageConfig).map(([stageKey, stage], stageIndex) => {
              const StageIcon = stage.icon;
              return (
                <div 
                  key={stageKey} 
                  className="space-y-3"
                  ref={(el) => {stageRefs.current[stageKey] = el}}
                  role="region"
                  aria-label={`${stage.name} stage with ${stage.items.length} items`}
                >
                  {/* Stage Header */}
                  <Card className={`${stage.color} border transition-all duration-300 hover:shadow-lg hover:scale-[1.02] transform-gpu hc-mode:border-hc-border ${stageKey === focusedStage ? 'border-[3px] border-white shadow-glow' : ''}`}>
                    <CardHeader className="p-5">
                      <CardTitle className="text-base font-bold text-white flex items-center justify-between hc-mode:text-hc-text">
                        <div className="flex items-center gap-3">
                          <StageIcon className="w-5 h-5" aria-hidden="true" />
                          <div className="flex flex-col">
                            <span>{stage.name}</span>
                            <span className="text-lg font-bold text-blue-200">({stage.items.length})</span>
                            {/* Enhanced Processing Status for final_approval stage */}
                            {stageKey === 'final_approval' && processingItems.queued_for_generation > 0 && (
                              <div className="flex items-center gap-2 mt-1">
                                <div className="flex space-x-1">
                                  <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse"></div>
                                  <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                                  <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                                </div>
                                <span className="text-orange-300 text-xs font-medium">
                                  {processingItems.queued_for_generation} in background queue
                                </span>
                              </div>
                            )}
                          </div>
                          {stageKey === 'review' && stage.items.length > 0 && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => selectAllInStage(stageKey)}
                              className="ml-2 p-1 h-6 w-6 text-white/60 hover:text-white"
                            >
                              <CheckSquare className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {stageKey === 'review' && selectedItems.size > 0 && (
                            <Badge className="bg-green-500/20 text-green-300 text-xs px-2 py-1">
                              {Array.from(selectedItems).filter(id => 
                                stage.items.some(item => item.id === id)
                              ).length} selected
                            </Badge>
                          )}
                          {/* Enhanced Processing Status Badge */}
                          {processingItems[stageKey as keyof typeof processingItems] > 0 && (
                            <Badge className="bg-blue-500/20 text-blue-300 text-xs px-2 py-1 animate-pulse">
                              🔄 {processingItems[stageKey as keyof typeof processingItems]} processing
                            </Badge>
                          )}
                          {/* Special badge for queued items in final_approval */}
                          {stageKey === 'final_approval' && processingItems.queued_for_generation > 0 && (
                            <Badge className="bg-orange-500/20 text-orange-300 text-xs px-2 py-1 animate-pulse">
                              ⚡ {processingItems.queued_for_generation} queued
                            </Badge>
                          )}
                          {/* Processing Status Badge for Final Approval */}
                          {stageKey === 'final_approval' && (processingItems.queued_for_generation > 0 || processingItems.generating_full_article > 0) && (
                            <Badge className="bg-blue-500/20 text-blue-300 text-xs px-2 py-1 animate-pulse">
                              🔄 {(processingItems.queued_for_generation + processingItems.generating_full_article)} processing
                            </Badge>
                          )}
                        </div>
                      </CardTitle>
                    </CardHeader>
                  </Card>

                  {/* Processing Indicator */}
                  {renderProcessingIndicator(stageKey, processingItems[stageKey as keyof typeof processingItems] || 0)}

                  {/* Processing Bridge Between Review and Final Approval */}
                  {stageKey === 'review' && renderProcessingBridge()}

                   {/* Stage Items */}
                   <div 
                     className="space-y-2 min-h-[100px] transition-all duration-500 ease-in-out" 
                     role="list" 
                     aria-label={`Items in ${stage.name}`}
                   >
                    {isLoadingSkeletons ? (
                      // Professional loading skeletons
                      Array.from({ length: 2 }).map((_, idx) => (
                        <div key={`skeleton-${idx}`}>
                          {renderLoadingSkeleton()}
                        </div>
                      ))
                    ) : stage.items.length > 0 ? (
                      stage.items.map((item, index) => (
                        <div 
                          key={item.id} 
                          role="listitem"
                          className="transform transition-all duration-300 hover:scale-[1.01]"
                        >
                          {stageKey === 'generation' && item.content ? (
                            <FullArticleCard 
                              article={item}
                              onEdit={(id) => console.log('Edit article:', id)}
                              onPublish={(id) => console.log('Publish article:', id)}
                              onNextStage={(id) => console.log('Next stage:', id)}
                            />
                          ) : (
                            renderPipelineCard(item, stageKey, index)
                          )}
                        </div>
                      ))
                    ) : (
                      <Card className="bg-white/5 backdrop-blur-sm border-white/20 border-dashed hc-mode:border-hc-border hc-mode:bg-hc-background transform transition-all duration-300 hover:bg-white/10">
                        <CardContent className="p-5 text-center">
                          <p className="text-sm text-white/60 font-medium hc-mode:text-hc-text">No items</p>
                          <p className="text-xs text-white/40 mt-1">Items will appear here as they move through the pipeline</p>
                        </CardContent>
                      </Card>
                   )}
                   </div>

                   {/* Processing Progress Bar for Review Stage */}
                   {stageKey === 'review' && (processingItems.queued_for_generation > 0 || processingItems.generating_full_article > 0) && (
                     <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                       <div className="flex items-center justify-between mb-2">
                         <span className="text-blue-300 text-sm font-medium">
                           🔄 Processing in Background
                         </span>
                         <span className="text-blue-400 text-xs">
                           {(processingItems.queued_for_generation + processingItems.generating_full_article)} articles
                         </span>
                       </div>
                       <div className="w-full bg-blue-900/30 rounded-full h-1.5 overflow-hidden">
                         <div 
                           className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-1000 ease-out"
                           style={{ 
                             width: `${Math.min(((processingItems.queued_for_generation + processingItems.generating_full_article) / 50) * 100, 100)}%` 
                           }}
                         ></div>
                       </div>
                       <div className="flex justify-between text-xs text-blue-400/70 mt-1">
                         <span>Moving to Final Approval...</span>
                         <span>~{(processingItems.queued_for_generation + processingItems.generating_full_article) * 2} min</span>
                       </div>
                     </div>
                   )}

                   {/* Enhanced Real-Time Processing Indicator */}
                   {stageKey === 'review' && showProcessingIndicator && (
                     <div className="relative py-16 overflow-hidden">
                       {/* Connecting Line */}
                       <div className="absolute inset-0 flex items-center justify-center">
                         <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"></div>
                       </div>
                       
                       {/* Processing Animation Container */}
                       <div className={`relative flex flex-col items-center space-y-6 transition-all duration-1000 transform ${
                         processingStage === 'slide-out' ? 'translate-x-[-100%] opacity-0' :
                         processingStage === 'processing' ? 'translate-x-0 opacity-100 scale-100' :
                         processingStage === 'slide-in' ? 'translate-x-[100%] opacity-100' :
                         'translate-x-0 opacity-100'
                       }`}>
                         {/* Enhanced Animated Gear Icon */}
                         <div className="relative">
                           {/* Pulsing Background Circle */}
                           <div className="absolute inset-0 bg-cyan-400/20 rounded-full w-24 h-24 animate-pulse"></div>
                           <div className="absolute inset-1 bg-cyan-400/10 rounded-full w-22 h-22 animate-ping"></div>
                           
                           {/* Main Gear Container */}
                           <div className="relative bg-gradient-to-br from-cyan-400/40 to-blue-500/40 rounded-full w-24 h-24 flex items-center justify-center border-2 border-cyan-400/50 backdrop-blur-md shadow-2xl shadow-cyan-400/25">
                             <Settings className="w-12 h-12 text-cyan-200 animate-spin" style={{ animationDuration: '2000ms' }} />
                           </div>
                         </div>
                         
                         {/* Real-Time Progress Display */}
                         <div className="text-center space-y-4 max-w-md">
                           <div className="space-y-2">
                             <h3 className="text-lg font-bold text-cyan-200">
                               Generating Full Article
                             </h3>
                             <p className="text-base text-cyan-300 font-medium">
                               {generationMessage || 'Initializing generation process...'}
                             </p>
                           </div>
                           
                           {/* Progress Bar */}
                           <div className="w-full bg-cyan-900/30 rounded-full h-3 overflow-hidden">
                             <div 
                               className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-500 ease-out"
                               style={{ width: `${generationProgress}%` }}
                             ></div>
                           </div>
                           
                           {/* Progress Stats */}
                           <div className="flex justify-between items-center text-sm text-cyan-400/80">
                             <span>{generationProgress}% Complete</span>
                             {estimatedCompletion && (
                               <span>Est. completion: {estimatedCompletion}</span>
                             )}
                           </div>
                           
                           {/* Enhanced Progress Dots */}
                           <div className="flex items-center justify-center space-x-2">
                             <span className="text-cyan-300 font-mono text-lg tracking-wider">
                               {progressDots}
                             </span>
                           </div>
                         </div>
                       </div>
                       
                       {/* Sparkle Effects */}
                       {showProcessingIndicator && (
                         <>
                           <div className="absolute top-12 left-1/4 w-2 h-2 bg-cyan-400 rounded-full animate-ping"></div>
                           <div className="absolute bottom-12 right-1/4 w-2 h-2 bg-blue-400 rounded-full animate-ping delay-500"></div>
                           <div className="absolute top-20 right-1/3 w-1 h-1 bg-cyan-300 rounded-full animate-pulse delay-1000"></div>
                           <div className="absolute bottom-20 left-1/3 w-1 h-1 bg-blue-300 rounded-full animate-pulse delay-1500"></div>
                         </>
                       )}
                     </div>
                   )}

                   {/* Stage Actions */}
                  {stageKey === 'review' && stage.items.length > 0 && (
                    <Button 
                      onClick={() => onNavigate('/dashboard')}
                      size="default" 
                      className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-semibold text-base py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 hc-mode:bg-hc-primary hc-mode:text-hc-primary-foreground"
                      aria-label={`Review all ${stage.items.length} items and earn ${stage.items.length * 50} XP`}
                    >
                      <Eye className="w-4 h-4 mr-2" aria-hidden="true" />
                      Review All (+{stage.items.length * 50} XP)
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pipeline Summary */}
          <Card 
            className="bg-white/10 backdrop-blur-md border-white/20 hc-mode:border-hc-border hc-mode:bg-hc-background"
            role="region"
            aria-label="Pipeline Summary Statistics"
          >
            <CardContent className="p-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-400 mb-2 hc-mode:text-hc-text">{contentQueue.length}</div>
                  <div className="text-base text-white font-medium hc-mode:text-hc-text">Videos Processing</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-400 mb-2 hc-mode:text-hc-text">{articlePreviews.filter(p => p.status === 'pending').length}</div>
                  <div className="text-base text-white font-medium hc-mode:text-hc-text">Awaiting Review</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-400 mb-2 hc-mode:text-hc-text">{articles.filter(a => a.status === 'published').length}</div>
                  <div className="text-base text-white font-medium hc-mode:text-hc-text">Published Today</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-400 mb-2 hc-mode:text-hc-text">{articlePreviews.filter(p => p.status === 'pending').length * 50}</div>
                  <div className="text-base text-white font-medium hc-mode:text-hc-text">XP Available</div>
                </div>
              </div>
              
              {/* Enhanced Processing Status Section */}
              {Object.values(processingItems).some(count => count > 0) && (
                <div className="mt-8 pt-6 border-t border-white/20">
                  <h3 className="text-lg font-semibold text-white mb-4 text-center">🔄 Background Processing Status</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {processingItems.queued_for_generation > 0 && (
                      <div className="text-center p-4 bg-orange-500/10 rounded-lg border border-orange-500/20">
                        <div className="text-2xl font-bold text-orange-400 mb-1">{processingItems.queued_for_generation}</div>
                        <div className="text-sm text-orange-300 font-medium">Queued for Generation</div>
                        <div className="text-xs text-orange-400/70 mt-1">
                          ~{processingItems.queued_for_generation * 2} min estimated
                        </div>
                        <div className="w-full bg-orange-900/30 rounded-full h-1.5 mt-2">
                          <div 
                            className="h-full bg-gradient-to-r from-orange-400 to-red-400 rounded-full transition-all duration-1000"
                            style={{ width: `${Math.min((processingItems.queued_for_generation / 200) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                    
                    {processingItems.generating_full_article > 0 && (
                      <div className="text-center p-4 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
                        <div className="text-2xl font-bold text-cyan-400 mb-1">{processingItems.generating_full_article}</div>
                        <div className="text-sm text-cyan-300 font-medium">Generating Content</div>
                        <div className="text-xs text-cyan-400/70 mt-1">
                          ~{processingItems.generating_full_article * 3} min estimated
                        </div>
                        <div className="w-full bg-cyan-900/30 rounded-full h-1.5 mt-2">
                          <div 
                            className="h-full bg-gradient-to-r from-cyan-400 to-blue-400 rounded-full transition-all duration-1000"
                            style={{ width: `${Math.min((processingItems.generating_full_article / 50) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                    
                    {processingItems.generating_banner > 0 && (
                      <div className="text-center p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
                        <div className="text-2xl font-bold text-purple-400 mb-1">{processingItems.generating_banner}</div>
                        <div className="text-sm text-purple-300 font-medium">Creating Banners</div>
                        <div className="text-xs text-purple-400/70 mt-1">
                          ~{processingItems.generating_banner * 1} min estimated
                        </div>
                        <div className="w-full bg-purple-900/30 rounded-full h-1.5 mt-2">
                          <div 
                            className="h-full bg-gradient-to-r from-purple-400 to-pink-400 rounded-full transition-all duration-1000"
                            style={{ width: `${Math.min((processingItems.generating_banner / 20) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                    
                    {processingItems.queued_for_publishing > 0 && (
                      <div className="text-center p-4 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                        <div className="text-2xl font-bold text-indigo-400 mb-1">{processingItems.queued_for_publishing}</div>
                        <div className="text-sm text-indigo-300 font-medium">Ready to Publish</div>
                        <div className="text-xs text-indigo-400/70 mt-1">
                          ~{processingItems.queued_for_publishing * 1} min estimated
                        </div>
                        <div className="w-full bg-indigo-900/30 rounded-full h-1.5 mt-2">
                          <div 
                            className="h-full bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full transition-all duration-1000"
                            style={{ width: `${Math.min((processingItems.queued_for_publishing / 30) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Overall Progress */}
                  <div className="mt-6 p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-blue-300 font-medium">Overall Processing Progress</span>
                      <span className="text-blue-400 text-sm">
                        {Object.values(processingItems).reduce((sum, count) => sum + count, 0)} total articles
                      </span>
                    </div>
                    <div className="w-full bg-blue-900/30 rounded-full h-2">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-1000"
                        style={{ 
                          width: `${Math.min((Object.values(processingItems).reduce((sum, count) => sum + count, 0) / 300) * 100, 100)}%` 
                        }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs text-blue-400/70 mt-1">
                      <span>Processing at optimal speed</span>
                      <span>Real-time updates every 10s</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};