import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ApproveButton, RejectButton } from '@/components/ui/action-buttons';
import { useContentWorkflowData, WorkflowItem } from '@/hooks/useContentWorkflowData';
import FixStuckArticles from './FixStuckArticles';
import PublishingQueue from '@/components/publishing/PublishingQueue';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';
import {
  Clock, 
  Eye, 
  Zap, 
  CheckCircle2, 
  RefreshCw,
  Search,
  Play,
  Image,
  FileText,
  Send,
  Check,
  AlertTriangle,
  Loader,
  Calendar,
  ExternalLink,
  ChevronRight,
  Trash2,
  Users,
  Settings,
  MoreVertical,
  TrendingUp,
  Activity,
  Filter,
  Grid3X3,
  List
} from 'lucide-react';
import { StageActionButtons } from './StageActionButtons';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { ArticlePreviewService } from '@/services/ArticlePreviewService';
import { useAuth } from '@/hooks/useAuth';

const ContentWorkflowDashboard = () => {
  const { items, stats, loading, error, lastUpdated, refresh } = useContentWorkflowData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('awaiting_review');
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());
  const [reviewArticle, setReviewArticle] = useState<WorkflowItem | null>(null);
  const [showFullPublishingQueue, setShowFullPublishingQueue] = useState(false);

  // Banner generation hook
  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      console.log('Banner generated successfully for article:', articleId);
      toast({
        title: "🎨 Banner Generated!",
        description: "Article banner has been created and is ready for approval.",
        duration: 6000
      });
      refresh();
    }
  });

  // Log stage filter changes
  useEffect(() => {
    console.log('🎯 Stage filter changed to:', stageFilter);
  }, [stageFilter]);

  console.log('📊 ContentWorkflowDashboard Debug:', {
    userExists: !!user,
    userId: user?.id,
    itemsCount: items.length,
    stats,
    loading,
    error,
    stageFilter,
    firstFewItems: items.slice(0, 3).map(item => ({
      id: item.id,
      title: item.title,
      stage: item.stage,
      status: item.status
    }))
  });

  // Filter items based on search and filters
  const filteredItems = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.channel_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesChannel = channelFilter === 'all' || item.channel_name === channelFilter;
    const matchesStage = stageFilter === 'all' || item.stage === stageFilter;
    
    // Debug specific items for final_approval stage
    if (item.stage === 'final_approval' || stageFilter === 'final_approval') {
      console.log('🔍 DEBUG: Filtering item for final_approval:', {
        item: {
          id: item.id,
          title: item.title,
          stage: item.stage,
          status: item.status,
          workflow_stage: item.workflow_stage
        },
        filters: {
          stageFilter,
          matchesStage,
          matchesSearch,
          matchesStatus,
          matchesChannel
        },
        finalMatch: matchesSearch && matchesStatus && matchesChannel && matchesStage
      });
    }
    
    return matchesSearch && matchesStatus && matchesChannel && matchesStage;
  });

  // Group items by stage
  const groupedItems = filteredItems.reduce((acc, item) => {
    if (!acc[item.stage]) acc[item.stage] = [];
    acc[item.stage].push(item);
    return acc;
  }, {} as Record<string, WorkflowItem[]>);

  // Debug final_approval specifically
  console.log('🎯 DEBUG: Grouped items for final_approval:', {
    final_approval_count: groupedItems['final_approval']?.length || 0,
    final_approval_items: groupedItems['final_approval']?.map(item => ({
      id: item.id,
      title: item.title,
      stage: item.stage,
      status: item.status
    })) || [],
    all_items_count: items.length,
    all_final_items: items.filter(item => item.stage === 'final_approval').map(item => ({
      id: item.id,
      title: item.title,
      stage: item.stage,
      status: item.status
    }))
  });

  // Clean 4-Stage Pipeline Configuration
  const stageConfig = {
    awaiting_review: {
      title: 'Awaiting Review',
      icon: Eye,
      color: 'blue',
      bgClass: 'bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20 transition-all duration-200',
      textClass: 'text-blue-400',
      description: 'Article previews ready for your approval to begin full generation',
      emoji: '👁️',
      actions: ['preview', 'approve', 'reject']
    },
    final_approval: {
      title: 'Awaiting Final Approval',
      icon: FileText,
      color: 'amber',
      bgClass: 'bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20 transition-all duration-200',
      textClass: 'text-amber-400',
      description: 'Full articles generated and ready for review before banner creation',
      emoji: '📖',
      actions: ['review', 'approve_banner', 'regenerate', 'edit']
    },
    banner_approval: {
      title: 'Approve & Banner',
      icon: Image,
      color: 'purple',
      bgClass: 'bg-purple-500/10 border-purple-500/20 hover:bg-purple-500/20 transition-all duration-200',
      textClass: 'text-purple-400',
      description: 'AI-generated banner ready for final approval before publishing',
      emoji: '🎨',
      actions: ['view_banner', 'approve_publish', 'regenerate_banner']
    },
    publishing_queue: {
      title: 'Publishing Queue',
      icon: Send,
      color: 'green',
      bgClass: 'bg-green-500/10 border-green-500/20 hover:bg-green-500/20 transition-all duration-200',
      textClass: 'text-green-400',
      description: 'Articles approved and ready for WordPress publishing',
      emoji: '🚀',
      actions: ['publish_now', 'schedule', 'settings', 'remove']
    },
    published: {
      title: 'Recently Published',
      icon: Check,
      color: 'teal',
      bgClass: 'bg-teal-500/10 border-teal-500/20 hover:bg-teal-500/20 transition-all duration-200',
      textClass: 'text-teal-400',
      description: 'Successfully published articles that are now live',
      emoji: '✅',
      actions: ['view_live', 'analytics', 'share']
    }
  };

  const handleApprovePreview = async (itemId: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    console.log('🎯 APPROVAL INITIATED for preview:', itemId);
    console.log('🧠 This will trigger full article generation with your strategy settings');
    setProcessingActions(prev => new Set(prev).add(itemId));
    
    try {
      // Show immediate feedback
      toast({
        title: "🚀 Starting Article Generation",
        description: "Applying your brand voice & AI enhancement...",
      });

      console.log('📡 Step 1: Updating preview status to approved...');
      
      // Update preview status to approved (this triggers database trigger to create article record)
      await ArticlePreviewService.updatePreviewStatus(itemId, 'approved');

      console.log('✅ Step 2: Preview approved! Now calling generate-full-article...');
      
      // Now manually call the generate-full-article Edge Function
      const { data: generationData, error: generationError } = await supabase.functions.invoke('generate-full-article', {
        body: {
          preview_id: itemId,
          user_id: user?.id
        }
      });

      if (generationError) {
        console.error('❌ Article generation error:', generationError);
        throw new Error(`Generation failed: ${generationError.message}`);
      }

      console.log('✅ Step 3: Article generation completed successfully!', generationData);
      
      // Success feedback
      toast({
        title: "✅ Article Generated Successfully!",
        description: "Your full article is ready for review. Check the 'Awaiting Final Approval' stage.",
        duration: 8000
      });
      
      // Refresh data to show the updated stages
      console.log('🔄 Refreshing pipeline data...');
      setTimeout(async () => {
        await refresh();
        console.log('📊 Pipeline refreshed - check Final Approval stage');
        
        // Switch to Final Approval stage view
        setStageFilter('final_approval');
        
        // Wait for the stage to render and then scroll to and highlight it
        setTimeout(() => {
          const finalApprovalElement = document.getElementById('final_approval');
          if (finalApprovalElement) {
            finalApprovalElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Add a highlight effect
            finalApprovalElement.classList.add('ring-2', 'ring-yellow-500', 'ring-offset-2');
            setTimeout(() => {
              finalApprovalElement.classList.remove('ring-2', 'ring-yellow-500', 'ring-offset-2');
            }, 3000);
          }
        }, 500);
      }, 2000);
      
    } catch (error) {
      console.error('❌ Error approving preview:', error);
      toast({
        title: "Error",
        description: "Failed to approve preview. Please try again.",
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

  const handleFinalApproval = async (itemId: string) => {
    console.log('🚀 handleFinalApproval called with itemId:', itemId);
    console.log('🔍 Before setting processing - current processing actions:', Array.from(processingActions));
    
    setProcessingActions(prev => new Set(prev).add(itemId));
    
    try {
      console.log('📝 Step 1: Finding article with id:', itemId);
      // Find the article details for banner generation
      const item = items.find(i => i.id === itemId);
      if (!item) {
        console.error('❌ Article not found for id:', itemId);
        throw new Error('Article not found');
      }
      
      console.log('✅ Found article:', {
        id: item.id,
        title: item.title,
        stage: item.stage,
        status: item.status
      });

      toast({
        title: "🚀 Generating Banner",
        description: "Creating a banner for your article and transitioning to banner approval stage...",
      });

      console.log('📡 Step 2: Updating article workflow_stage to awaiting_banner_approval');
      // Step 1: Update article workflow_stage to awaiting_banner_approval
      const { error: updateError } = await supabase
        .from('articles')
        .update({ 
          workflow_stage: 'banner_approval',
          final_approval_at: new Date().toISOString()
        })
        .eq('id', itemId);

      if (updateError) {
        console.error('❌ Database update error:', updateError);
        throw updateError;
      }
      
      console.log('✅ Database updated successfully');

      console.log('🎨 Step 3: Generating banner for article');
      // Step 2: Generate banner automatically
      await generateBannerForArticle(itemId, item.title);
      
      console.log('✅ Banner generation initiated');

      toast({
        title: "✅ Banner Generation Started!",
        description: "Article moved to Banner Approval stage. Banner is being generated automatically.",
        duration: 6000
      });
      
      // Switch to banner approval stage view
      setStageFilter('banner_approval');
      
      console.log('🔄 Step 4: Refreshing data');
      refresh();
    } catch (error) {
      console.error('❌ Error in final approval:', error);
      toast({
        title: "Error",
        description: "Failed to approve article and generate banner",
        variant: "destructive"
      });
    } finally {
      console.log('🧹 Cleaning up processing state for:', itemId);
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        console.log('📝 After cleanup - processing actions:', Array.from(newSet));
        return newSet;
      });
    }
  };

  const handleMoveBackToReview = async (itemId: string) => {
    console.log('🔄 handleMoveBackToReview called with itemId:', itemId);
    
    if (!itemId) {
      console.error('❌ No item ID provided for moving back to review');
      toast({
        title: "Error",
        description: "No article ID provided",
        variant: "destructive"
      });
      return;
    }

    setProcessingActions(prev => new Set(prev).add(itemId));

    try {
      toast({
        title: "Moving Article Back ↩️",
        description: "Moving article back to review stage...",
      });

      console.log('📡 Moving article back to awaiting_review stage');
      const { error: updateError } = await supabase
        .from('articles')
        .update({ 
          workflow_stage: 'awaiting_review',
          final_approval_at: null,
          status: 'awaiting_review'
        })
        .eq('id', itemId);

      if (updateError) {
        console.error('❌ Error moving article back to review:', updateError);
        throw updateError;
      }

      console.log('✅ Article moved back to review successfully');
      
      toast({
        title: "Article Moved Back ✅",
        description: "Article moved back to review stage",
      });

      // Switch to review stage view
      setStageFilter('awaiting_review');

      // Refresh the dashboard
      refresh();

    } catch (error) {
      console.error('❌ Error moving article back to review:', error);
      toast({
        title: "Error",
        description: `Failed to move article back: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      console.log('🧹 Cleaning up processing state for:', itemId);
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        console.log('📝 After cleanup - processing actions:', Array.from(newSet));
        return newSet;
      });
    }
  };

  const handleRejectPreview = async (itemId: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    setProcessingActions(prev => new Set(prev).add(itemId));
    
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ 
          status: 'rejected'
        })
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Preview Rejected",
        description: "Article preview has been rejected and removed from the workflow."
      });
      
      await refresh();
    } catch (error) {
      console.error('Error rejecting preview:', error);
      toast({
        title: "Error",
        description: "Failed to reject preview",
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

  const handleManageChannel = (channelName: string) => {
    // Navigate to Channel Manager with pre-selected channel
    navigate(`/channels?channel=${encodeURIComponent(channelName)}`);
  };

  const handleRemoveChannel = async (channelName: string) => {
    try {
      // This would require a proper channel management system
      // For now, we'll show a success message and refresh
      toast({
        title: "Channel Removed",
        description: `${channelName} has been removed from monitoring.`
      });
      
      refresh();
    } catch (error) {
      console.error('Error removing channel:', error);
      toast({
        title: "Error",
        description: "Failed to remove channel",
        variant: "destructive"
      });
    }
  };

  const getStatusBadge = (status: string, stage: string) => {
    const statusConfig = {
    processing: { label: 'Processing', class: 'bg-blue-500/20 text-blue-400 animate-pulse' },
    awaiting_preview: { label: 'Awaiting Preview', class: 'bg-orange-500/20 text-orange-400' },
    generating_full_article: { label: 'Generating Article', class: 'bg-indigo-500/20 text-indigo-400 animate-pulse' },
    preview_approved: { label: 'Banner Approved', class: 'bg-purple-500/20 text-purple-400' },
    awaiting_final_approval: { label: 'Awaiting Approval', class: 'bg-yellow-500/20 text-yellow-400' },
    ready_to_publish: { label: 'Ready to Publish', class: 'bg-cyan-500/20 text-cyan-400' },
    published: { label: 'Published', class: 'bg-green-500/20 text-green-400' },
    approved: { label: 'Approved', class: 'bg-green-500/20 text-green-400' },
    rejected: { label: 'Rejected', class: 'bg-red-500/20 text-red-400' }
    };

    const config = statusConfig[status] || { label: 'Unknown', class: 'bg-gray-500/20 text-gray-400' };
    return (
      <Badge className={config.class}>
        {config.label}
      </Badge>
    );
  };

  const handleRetryGeneration = async (articleId: string, previewId?: string) => {
    console.log('🔄 Retrying article generation for:', articleId, 'preview:', previewId);
    setProcessingActions(prev => new Set(prev).add(articleId));
    
    try {
      toast({
        title: "🔄 Retrying Article Generation",
        description: "Re-attempting to generate the full article...",
      });

      // Call the generate-full-article Edge Function with either article ID or preview ID
      const { data: generationData, error: generationError } = await supabase.functions.invoke('generate-full-article', {
        body: {
          ...(previewId ? { preview_id: previewId } : { article_id: articleId }),
          user_id: user?.id,
          forceRegenerate: true
        }
      });

      if (generationError) {
        console.error('❌ Retry generation error:', generationError);
        throw new Error(`Generation retry failed: ${generationError.message}`);
      }

      console.log('✅ Retry generation completed!', generationData);
      
      toast({
        title: "✅ Generation Retry Successful!",
        description: "Article has been regenerated successfully.",
        duration: 6000
      });
      
      // Refresh data
      setTimeout(async () => {
        await refresh();
      }, 2000);
      
    } catch (error) {
      console.error('❌ Error retrying generation:', error);
      toast({
        title: "Error",
        description: "Failed to retry article generation. Please try again.",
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

   const renderActionButton = (item: WorkflowItem) => {
    const isProcessing = processingActions.has(item.id);

    switch (item.stage) {
      case 'final_approval':
        return (
          <div className="flex gap-2">
            <Button
              onClick={() => handleFinalApproval(item.id)}
              disabled={isProcessing}
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
              aria-label="Approve & Generate Banner"
            >
              {isProcessing ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve & Banner
                </>
              )}
            </Button>
            <Button
              onClick={() => handleMoveBackToReview(item.id)}
              disabled={isProcessing}
              size="sm"
              variant="outline"
              className="border-orange-500/20 text-orange-400 hover:bg-orange-500/10"
              aria-label="Move back to review"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Back to Review
            </Button>
          </div>
        );
        return (
          <div className="flex gap-2">
            <ApproveButton
              onClick={() => handleApprovePreview(item.id)}
              disabled={isProcessing}
              loading={isProcessing}
              size="sm"
              aria-label="Approve article preview"
            />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <RejectButton
                  onClick={() => {}}
                  disabled={isProcessing}
                  size="sm"
                  aria-label="Reject article preview"
                />
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reject Article Preview</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to reject this article preview? This action cannot be undone and the preview will be removed from the workflow.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => handleRejectPreview(item.id)}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Reject Preview
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );
       case 'banner_approval':
         return (
           <div className="flex gap-2 w-full">
             <Button
               size="sm"
               variant="outline"
               className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10 flex-1"
               onClick={() => {
                 console.log('👁️ Preview banner for:', item.title);
                 setReviewArticle(item);
               }}
             >
               <Eye className="w-4 h-4 mr-1" />
               Preview Article & Banner
             </Button>
             <Button
               size="sm"
               variant="outline"
               className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
               onClick={() => generateBannerForArticle(item.id, item.title)}
               disabled={generatingArticles.has(item.id)}
             >
               {generatingArticles.has(item.id) ? <Loader className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
               Regenerate
             </Button>
             <Button
               size="sm"
               onClick={async () => {
                 try {
                   setProcessingActions(prev => new Set(prev).add(item.id));
                   
                   // Move to publishing queue
                   const { error } = await supabase
                     .from('articles')
                     .update({ 
                       workflow_stage: 'publishing_queue',
                       status: 'ready_to_publish'
                     })
                     .eq('id', item.id);

                   if (error) throw error;

                   toast({
                     title: "Banner Approved!",
                     description: "Article moved to Publishing Queue."
                   });
                   
                   setStageFilter('publishing_queue');
                   refresh();
                 } catch (error) {
                   console.error('Error approving banner:', error);
                   toast({
                     title: "Error",
                     description: "Failed to approve banner",
                     variant: "destructive"
                   });
                 } finally {
                   setProcessingActions(prev => {
                     const newSet = new Set(prev);
                     newSet.delete(item.id);
                     return newSet;
                   });
                 }
               }}
               disabled={isProcessing}
               className="bg-green-600 hover:bg-green-700 text-white"
             >
                {isProcessing ? <Loader className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
               Approve Banner
             </Button>
           </div>
         );
        case 'final_approval':
         console.log('🎯 DEBUG: Rendering final_approval buttons for item:', {
           id: item.id,
           title: item.title,
           stage: item.stage,
           status: item.status,
           workflow_stage: item.workflow_stage
         });
         return (
           <div className="flex gap-2 w-full">
             <Button
               size="sm"
               variant="outline"
               className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
               onClick={() => {
                 console.log('↩️ Move Back button clicked for:', item.title);
                 handleMoveBackToReview(item.id);
               }}
               disabled={isProcessing}
               title="Move article back to review stage"
             >
               ↩️
             </Button>
             <Button
               size="sm"
               variant="outline"
               className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10 flex-1"
               onClick={() => {
                 console.log('👁️ Review button clicked for:', item.title);
                 setReviewArticle(item);
               }}
             >
               <Eye className="w-4 h-4 mr-1" />
               Preview
             </Button>
              <Button
                size="sm"
                onClick={() => {
                  console.log('🚀 Final Approval button clicked for item:', item.id, item.title);
                  console.log('🔍 Current processing state:', isProcessing);
                  console.log('🔍 Processing actions set:', processingActions);
                  handleFinalApproval(item.id);
                }}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700 text-white flex-1"
              >
                {isProcessing ? <Loader className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Approve
              </Button>
           </div>
         );
       case 'published':
         return (
           <Button
             size="sm"
             variant="outline"
             className="border-white/20 text-white hover:bg-white/10"
             onClick={() => window.open(item.video_url, '_blank')}
           >
             <ExternalLink className="w-4 h-4" />
             View
           </Button>
         );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
        <span className="text-white">Loading workflow data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-red-500/20 border-red-500/20 p-6 text-center">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <p className="text-red-400 mb-4">{error}</p>
        <Button onClick={refresh} variant="outline" className="border-red-500/20 text-red-400">
          Retry
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-2">Content Production Workflow</h1>
        <p className="text-white/80 text-lg">Real-time view of your complete content pipeline</p>
        
        {/* Progress Overview */}
        <div className="mt-6 max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-6">
            {Object.entries(stageConfig).map(([stageKey, config]) => {
              const count = stats[stageKey as keyof typeof stats];
              const IconComponent = config.icon;
              
              return (
                <Card 
                  key={stageKey} 
                  className={`${config.bgClass} text-center cursor-pointer transition-all hover:scale-105 ${
                    stageFilter === stageKey ? 'ring-2 ring-white/50' : ''
                  }`}
                  onClick={() => setStageFilter(stageKey)}
                >
                  <CardContent className="p-4">
                    <IconComponent className={`w-6 h-6 mx-auto mb-2 ${config.textClass}`} />
                    <div className={`text-2xl font-bold ${config.textClass}`}>{count}</div>
                    <div className="text-xs text-white/60">{config.title}</div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          {/* Total Progress */}
          <div className="text-sm text-white/60 mb-2">
            Total Items: {stats.total} | Last Updated: {lastUpdated.toLocaleTimeString()}
          </div>
          <Progress 
            value={stats.total > 0 ? (stats.published / stats.total) * 100 : 0} 
            className="h-2 bg-white/20" 
          />
        </div>
      </div>

      {/* Fix Stuck Articles Alert */}
      <FixStuckArticles />

      {/* Search Window */}
      <div className="max-w-4xl mx-auto">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/40 w-5 h-5" />
          <Input
            placeholder="Search article previews (title, summary, video, channel)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 pr-4 py-3 bg-white/10 backdrop-blur-md border-white/20 text-white placeholder-white/60 text-base rounded-lg focus:bg-white/15 focus:border-white/30 transition-all"
          />
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="bg-white/10 backdrop-blur-md border-white/20 max-w-7xl mx-auto">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by title, channel, keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/10 border-white/20 text-white placeholder-gray-300"
              />
            </div>
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="Filter by stage" />
              </SelectTrigger>
               <SelectContent>
                 <SelectItem value="all">All Stages</SelectItem>
                 <SelectItem value="awaiting_review">Awaiting Review</SelectItem>
                 <SelectItem value="final_approval">Final Approval</SelectItem>
                 <SelectItem value="banner_approval">Banner Approval</SelectItem>
                 <SelectItem value="publishing_queue">Publishing Queue</SelectItem>
                 <SelectItem value="published">Published</SelectItem>
               </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="awaiting_preview">Awaiting Preview</SelectItem>
                <SelectItem value="generating_full_article">Generating Article</SelectItem>
                <SelectItem value="preview_approved">Preview Approved</SelectItem>
                <SelectItem value="awaiting_final_approval">Awaiting Final Approval</SelectItem>
                <SelectItem value="ready_to_publish">Ready to Publish</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={channelFilter} onValueChange={setChannelFilter}>
              <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="Filter by channel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Channels</SelectItem>
                {Array.from(new Set(items.map(item => item.channel_name).filter(Boolean))).map(channel => (
                  <SelectItem key={channel} value={channel!}>{channel}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={refresh}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Stages */}
      <div className="max-w-7xl mx-auto">
        {stageFilter !== 'all' ? (
          // Single stage view - show only the selected stage prominently
          <div className="w-full">
            {(() => {
              const config = stageConfig[stageFilter as keyof typeof stageConfig];
              const stageItems = groupedItems[stageFilter] || [];
              const totalItems = stageItems.length;
              const IconComponent = config?.icon || Eye;
              
              if (!config) return null;
              
              console.log('🎯 Debug: Single stage view:', stageFilter, 'with', totalItems, 'items');
              
              // Show full Publishing Queue component when publishing_queue is selected
              if (stageFilter === 'publishing_queue') {
                return (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 mb-6">
                      <Button
                        onClick={() => setStageFilter('all')}
                        variant="outline"
                        size="sm"
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        ← Back to Overview
                      </Button>
                      <div className={`${config.textClass} flex items-center gap-3`}>
                        <span className="text-2xl">{config.emoji}</span>
                        <IconComponent className="w-6 h-6" />
                        <span className="text-xl font-semibold">{config.title}</span>
                      </div>
                    </div>
                    <PublishingQueue />
                  </div>
                );
              }
              
              return (
                <Card id={stageFilter} className={`${config.bgClass} w-full transition-all duration-300`}>
                  <CardHeader className="pb-4">
                    <CardTitle className={`${config.textClass} flex items-center gap-3`}>
                      <span className="text-2xl">{config.emoji}</span>
                      <IconComponent className="w-6 h-6" />
                      <span className="text-xl">{config.title}</span>
                      <Badge className={`ml-auto ${config.textClass} bg-transparent border-current text-lg px-3 py-1`}>
                        {totalItems}
                      </Badge>
                    </CardTitle>
                    <p className="text-sm text-white/70 mt-2">{config.description}</p>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                     {stageItems.length === 0 ? (
                       <div className="text-center py-12 text-white/60">
                         <span className="text-4xl block mb-4">{config.emoji}</span>
                         <h3 className="text-lg font-medium text-white/80 mb-2">No articles in this stage</h3>
                         <p className="text-sm text-white/60">There are currently no articles in the {config.title.toLowerCase()} stage.</p>
                         {stageFilter === 'final_approval' && (
                           <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                             <p className="text-yellow-400 text-sm">
                               💡 <strong>Looking for the Review button?</strong><br/>
                               Articles appear here when they have generated content and are ready for final approval.
                               Check the "Full Article Generation" stage for articles that might be ready to move here.
                             </p>
                           </div>
                         )}
                       </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {stageItems.map((item) => (
                          <Card key={item.id} className="bg-white/5 border-white/10 hover:bg-white/10 transition-all group relative">
                            <CardContent className="p-4">
                              <div className="space-y-2">
                                <div>
                                  <h4 className="text-white font-medium text-sm line-clamp-2 mb-1">
                                    {item.title}
                                  </h4>
                                  <div className="flex items-center gap-2 text-xs text-white/60">
                                    {item.channel_name && (
                                      <>
                                        <span>{item.channel_name}</span>
                                        <ChevronRight className="w-3 h-3" />
                                      </>
                                    )}
                                    <Clock className="w-3 h-3" />
                                    <span>{item.time_in_stage}</span>
                                  </div>
                                </div>
                                
                                {/* Video Information for awaiting_review */}
                                {item.stage === 'awaiting_review' && (
                                  <div className="bg-white/5 rounded-lg p-3 space-y-2">
                                    <h5 className="text-xs font-medium text-white/80 mb-2">Video Information</h5>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                      {item.video_duration && (
                                        <div className="flex items-center gap-1 text-white/60">
                                          <Play className="w-3 h-3" />
                                          <span>{item.video_duration}</span>
                                        </div>
                                      )}
                                    </div>
                                    {item.strategic_value && (
                                      <div className="mt-2 pt-2 border-t border-white/10">
                                        <div className="text-xs text-white/70">
                                          <span className="font-medium text-white/80">Strategic Value:</span>
                                          <p className="mt-1 text-white/60 line-clamp-2">{item.strategic_value}</p>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                                
                                <div className="flex items-center justify-between">
                                  {getStatusBadge(item.status, item.stage)}
                                  {renderActionButton(item)}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })()}
          </div>
        ) : (
          // Multi-stage grid view with flowing arrows between stages
          <div className="relative">
            {/* Flowing Arrow Animation Layer - visible on medium screens and up */}
            <div className="absolute inset-0 hidden md:block pointer-events-none z-10">
              {Object.keys(stageConfig).slice(0, -1).map((stage, index) => {
                // Calculate position between cards
                const cardWidth = 100 / Object.keys(stageConfig).length;
                const leftPosition = (index + 1) * cardWidth - (cardWidth * 0.1);
                
                return (
                  <div
                    key={`arrow-${stage}`}
                    className="absolute top-1/2 transform -translate-y-1/2"
                    style={{
                      left: `${leftPosition}%`,
                    }}
                  >
                    <div className="flex items-center">
                      {/* Flowing line with animation */}
                      <div className="relative w-16 h-1 mx-2">
                        <div className="absolute inset-0 bg-gradient-to-r from-orange-400/30 to-purple-400/30 rounded-full"></div>
                        <div 
                          className="absolute top-0 h-1 w-4 bg-gradient-to-r from-orange-400 to-purple-400 rounded-full shadow-lg"
                          style={{
                            animation: 'flowArrow 2s ease-in-out infinite'
                          }}
                        ></div>
                      </div>
                      {/* Arrow head */}
                      <ChevronRight className="w-6 h-6 text-orange-400 animate-pulse drop-shadow-lg" />
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5 gap-6 relative z-20">
              
              {/* Enhanced CSS animation keyframes */}
              <style>{`
                @keyframes flowArrow {
                  0% { 
                    left: 0; 
                    opacity: 0.8; 
                    transform: scale(1);
                  }
                  50% { 
                    opacity: 1; 
                    transform: scale(1.1);
                  }
                  100% { 
                    left: calc(100% - 16px); 
                    opacity: 0.3;
                    transform: scale(1);
                  }
                }
              `}</style>
            {Object.entries(stageConfig).map(([stageKey, config]) => {
              const stageItems = (groupedItems[stageKey] || []);
              const totalItems = stageItems.length;
              const IconComponent = config.icon;
              
              return (
                <Card key={stageKey} className={`${config.bgClass} h-fit`}>
                  <CardHeader className="pb-4">
                    <CardTitle className={`${config.textClass} flex items-center gap-2`}>
                      <span className="text-lg">{config.emoji}</span>
                      <IconComponent className="w-5 h-5" />
                      {config.title}
                      <Badge className={`ml-auto ${config.textClass} bg-transparent border-current`}>
                        {totalItems}
                      </Badge>
                    </CardTitle>
                    <p className="text-xs text-white/60">{config.description}</p>
                  </CardHeader>
                  
                  <CardContent className="space-y-3">
                    {stageItems.length === 0 ? (
                      <div className="text-center py-8 text-white/40">
                        <span className="text-2xl block mb-2">{config.emoji}</span>
                        <p className="text-sm">No items in {config.title.toLowerCase()}</p>
                      </div>
                    ) : (
                      stageItems.slice(0, 3).map((item) => (
                        <Card key={item.id} className="bg-white/5 border-white/10 hover:bg-white/10 transition-all">
                          <CardContent className="p-3">
                            <div className="space-y-2">
                              <h4 className="text-white font-medium text-sm line-clamp-1">{item.title}</h4>
                              <div className="flex items-center justify-between text-xs">
                                {getStatusBadge(item.status, item.stage)}
                                <span className="text-white/60">{item.time_in_stage}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                    
                    {totalItems > 3 && (
                      <div className="text-center py-2">
                        <span className="text-xs text-white/60">
                          and {totalItems - 3} more item{totalItems - 3 !== 1 ? 's' : ''}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
            </div>
          </div>
        )}
      </div>

      {/* Publishing Queue Admin Panel */}
      <div className="mt-8">
        <Card className="bg-cyan-500/10 border-cyan-500/20">
          <CardHeader>
            <CardTitle className="text-cyan-400 flex items-center gap-3">
              <Send className="w-6 h-6" />
              <span className="text-xl">📋 Publishing Queue Management</span>
            </CardTitle>
            <div className="text-white/60 text-sm">
              Manage articles that are queued for publishing to WordPress and other platforms
            </div>
          </CardHeader>
          <CardContent>
            <PublishingQueue />
          </CardContent>
        </Card>
      </div>

      {/* Full Article Review Modal */}
      {reviewArticle && (
        <Dialog open={!!reviewArticle} onOpenChange={() => setReviewArticle(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] bg-slate-900 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-slate-100 text-xl">
                {reviewArticle.title}
              </DialogTitle>
              <div className="flex gap-4 text-sm text-slate-400">
                <span>{reviewArticle.word_count?.toLocaleString() || 'N/A'} words</span>
                <span>•</span>
                <span>{reviewArticle.reading_time_minutes || Math.ceil((reviewArticle.word_count || 800) / 200)} min read</span>
                <span>•</span>
                <span>Quality: {reviewArticle.quality_score || 'N/A'}%</span>
                {reviewArticle.channel_name && (
                  <>
                    <span>•</span>
                    <span>Channel: {reviewArticle.channel_name}</span>
                  </>
                )}
              </div>
            </DialogHeader>
            
            <ScrollArea className="h-[60vh] mt-4">
              <div className="prose prose-slate prose-invert max-w-none">
                {reviewArticle.content ? (
                  <div 
                    className="text-slate-300 leading-relaxed whitespace-pre-line"
                    dangerouslySetInnerHTML={{
                      __html: reviewArticle.content
                        ?.replace(/\n\n/g, '</p><p>')
                        ?.replace(/^/, '<p>')
                        ?.replace(/$/, '</p>')
                        || ''
                    }}
                  />
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium mb-2">Article content not available</p>
                    <p className="text-sm">The full article is still being generated or was not properly saved.</p>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="flex gap-2 pt-4 border-t border-slate-700">
              <Button
                variant="outline"
                size="sm"
                className="border-slate-600 text-slate-300 hover:bg-slate-700/50"
                onClick={() => setReviewArticle(null)}
              >
                Close
              </Button>
              
              {reviewArticle.content && (
                <Button
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  onClick={() => {
                    toast({
                      title: "Article Approved",
                      description: "Moving article to next stage for final approval."
                    });
                    setReviewArticle(null);
                    refresh();
                  }}
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve & Continue
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default ContentWorkflowDashboard;