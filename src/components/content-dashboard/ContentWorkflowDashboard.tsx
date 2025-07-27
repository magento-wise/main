import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { enforcePromptInApprovalFlow } from '@/lib/prompt-system/approval-integration';
import { useContentWorkflowData } from '@/hooks/useContentWorkflowData';
import { useArticlePipeline } from '@/hooks/useArticlePipeline';
import { WorkflowStageCard } from './WorkflowStageCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { RefreshCw, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { useProcessingNotifications } from '@/components/notifications/ProcessingNotifications';
import LoadingIndicator from '@/components/ui/loading-indicator';
import ProcessingOverlay from '@/components/ui/processing-overlay';
import ActionButton from '@/components/ui/action-button';
import { ArticleReviewPage } from '@/components/review/ArticleReviewPage';

const ContentWorkflowDashboard = () => {
  const { user } = useAuth();
  const { items, stats, loading, error, refresh } = useContentWorkflowData();
  const pipeline = useArticlePipeline(refresh);
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());
  const [locallyApprovedIds, setLocallyApprovedIds] = useState<Set<string>>(new Set());
  const [disappearingIds, setDisappearingIds] = useState<Set<string>>(new Set());
  const [rejectingIds, setRejectingIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState('processing');
  const [tabLoading, setTabLoading] = useState(false);
  const { addNotification, updateNotification } = useProcessingNotifications();

  // Clean up locallyApprovedIds when items move to different stages
  React.useEffect(() => {
    setLocallyApprovedIds(prev => {
      const newSet = new Set(prev);
      let changed = false;
      
      // Remove items that are no longer in processing stage
      for (const id of prev) {
        const item = items.find(i => i.id === id);
        if (!item || item.stage !== 'processing') {
          newSet.delete(id);
          changed = true;
        }
      }
      
      return changed ? newSet : prev;
    });
  }, [items]);

  // Handle tab switching with loading state
  const handleTabChange = async (newTab: string) => {
    if (newTab === activeTab) return;
    
    setTabLoading(true);
    setActiveTab(newTab);
    
    // Simulate slight delay for smooth UX
    setTimeout(() => {
      setTabLoading(false);
    }, 300);
  };

  const handleAction = async (action: string, itemId: string) => {
    if (!user) {
      console.log('No user found, skipping action');
      return;
    }

    console.log('🔧 DEBUG: handleAction called with:', { action, itemId, userId: user.id });
    console.log('🔧 DEBUG: Current page location:', window.location.href);

    // Add item to processing set
    setProcessingActions(prev => new Set([...prev, itemId]));

    try {
      console.log('🔧 DEBUG: About to execute action:', action);
      
      switch (action) {
        case 'approve':
          console.log('🔧 DEBUG: Processing approve action for item:', itemId);
          
          // Check if this is an article (in queued_for_generation stage) or an actual preview
          const item = items.find(item => item.id === itemId);
          console.log('🔧 DEBUG: Found item for approval:', item);
          console.log('🔧 DEBUG: Item stage:', item?.stage);
          console.log('🔧 DEBUG: Item type check - has workflow_stage?', 'workflow_stage' in (item || {}));
          
          // Check if this item has workflow_stage (articles) vs stage (previews)
          if (item && ('workflow_stage' in item || item?.stage === 'queued_for_generation')) {
            // This is an article that needs generation triggered
            console.log('🔧 DEBUG: Triggering article generation for article:', itemId);
            await handleTriggerGeneration(itemId);
          } else {
            // This is an actual preview that needs approval
            console.log('🔧 DEBUG: Routing to handleApprovePreview for preview:', itemId);
            await handleApprovePreview(itemId);
          }
          break;
        case 'reject':
          console.log('🔧 DEBUG: Processing reject action for item:', itemId);
          
          // Check if this is an article or a preview
          const itemToReject = items.find(item => item.id === itemId);
          
          if (itemToReject?.stage === 'queued_for_generation' || itemToReject?.stage === 'awaiting_final_approval') {
            // This is an article that needs to be rejected
            console.log('🔧 DEBUG: Rejecting article:', itemId);
            await handleRejectArticle(itemId);
          } else {
            // This is a preview that needs to be rejected
            console.log('🔧 DEBUG: Rejecting preview:', itemId);
            await handleRejectPreview(itemId);
          }
          break;
        case 'regenerate_article':
          console.log('🔧 DEBUG: Executing regenerate_article action');
          await handleRegenerateArticle(itemId);
          break;
        case 'approve_article':
          console.log('🔧 DEBUG: Executing approve_article action');
          await handleApproveArticle(itemId);
          break;
        case 'reject_article':
          console.log('🔧 DEBUG: Executing reject_article action');
          await handleRejectArticle(itemId);
          break;
        case 'generate_banner':
          console.log('🔧 DEBUG: Executing generate_banner action');
          await handleGenerateBanner(itemId);
          break;
        case 'regenerate_banner':
          console.log('🔧 DEBUG: Executing regenerate_banner action');
          await handleRegenerateBanner(itemId);
          break;
        case 'publish_now':
          console.log('🔧 DEBUG: Executing publish_now action');
          await handlePublishNow(itemId);
          break;
        case 'view_live':
          console.log('🔧 DEBUG: Executing view_live action');
          await handleViewLive(itemId);
          break;
        default:
          console.log('🔧 DEBUG: Action not implemented:', action);
      }
      
      console.log('🔧 DEBUG: Action completed successfully:', action);
      console.log('🔧 DEBUG: Page location after action:', window.location.href);
      
    } catch (error) {
      console.error('🔧 DEBUG: Error in action handler:', error);
      console.error('🔧 DEBUG: Error details:', {
        action,
        itemId,
        error: error instanceof Error ? error.message : error
      });
      
      toast({
        title: 'Action Failed',
        description: `Failed to ${action.replace('_', ' ')}. Please try again.`,
        variant: 'destructive'
      });
    } finally {
      console.log('🔧 DEBUG: Cleaning up processing state for:', itemId);
      // Remove item from processing set after a delay to prevent UI flicker
      setTimeout(() => {
        setProcessingActions(prev => {
          const newSet = new Set(prev);
          newSet.delete(itemId);
          return newSet;
        });
      }, 1000);
    }
  };

  const handleApprovePreview = async (previewId: string) => {
    console.log('🚨 APPROVE PREVIEW CALLED:', previewId);
    
    try {
      console.log('🔧 Starting preview approval for:', previewId);
      console.log('🔧 User ID:', user?.id);
      console.log('🔧 Supabase client available:', !!supabase);
      
      // Verify user authentication
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      console.log('🔧 Current authenticated user:', currentUser?.id);
      
      if (!currentUser) {
        throw new Error('User not authenticated');
      }
      
      // Get the preview item for notification details
      const previewItem = items.find(item => item.id === previewId);
      const articleTitle = previewItem?.title || 'Unknown Article';
      
      console.log('🔧 Found preview item:', previewItem);
      
      // 🚀 INSTANT FRONTEND RESPONSE - No waiting for backend
      
      // 1. Immediately mark as disappearing with animation
      setDisappearingIds(prev => new Set([...prev, previewId]));
      
      // 2. Mark as locally approved to prevent reappearance
      setLocallyApprovedIds(prev => new Set([...prev, previewId]));
      
      // 3. Show processing notification with progress
      const notificationId = addNotification({
        title: `📝 ${articleTitle}`,
        message: 'Generating full article content...',
        type: 'processing',
        estimatedTime: 30, // 30 seconds estimated
        autoClose: false
      });
      
      // 4. Remove from disappearing set after animation completes
      setTimeout(() => {
        setDisappearingIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(previewId);
          return newSet;
        });
      }, 500); // Match animation duration
      
      console.log('🔧 Making database request to approve preview...');
      
      // 🚀 HIERARCHICAL PROMPT ENFORCEMENT
      try {
        const userSettings = previewItem; // Use preview data as user settings
        const enforcedPrompt = await enforcePromptInApprovalFlow(
          userSettings, 
          '', // No transcript for preview approval
          'preview-approval'
        );
        console.log('✅ Hierarchical prompt enforced for approval');
      } catch (enforcementError) {
        console.error('🛑 Prompt enforcement failed:', enforcementError);
        throw new Error('Prompt enforcement validation failed. Cannot proceed with approval.');
      }
      
      // Use the new manual approve function to avoid trigger issues
      const { data, error: updateError } = await supabase.rpc('manual_approve_preview', {
        preview_id: previewId
      });

      console.log('🔧 Database response:', { data, error: updateError });

      if (updateError) {
        console.error('❌ Database error:', updateError);
        
        // Update notification to show error
        updateNotification(notificationId, {
          type: 'error',
          message: 'Failed to approve article. Please try again.',
          autoClose: true
        });
        
        // Revert local state on error
        setLocallyApprovedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(previewId);
          return newSet;
        });
        
        throw updateError;
      }
      
      console.log('✅ Preview approved successfully:', data);
      
      // Update notification to show success
      updateNotification(notificationId, {
        type: 'success',
        message: 'Article generation completed! Now in "Full Article Review".',
        autoClose: true,
        progress: 100
      });
      
      toast({
        title: 'Preview Approved',
        description: 'Article generation completed! Now in "Full Article Review".',
        duration: 3000
      });
      
      // No refresh needed - real-time subscription will handle updates
      
    } catch (error) {
      console.error('❌ Approve preview error:', error);
      console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack');
      
      toast({
        title: 'Approval Failed',
        description: error instanceof Error ? error.message : 'Failed to approve preview. Please try again.',
        variant: 'destructive'
      });
      
      // Revert local state on error
      setLocallyApprovedIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(previewId);
        return newSet;
      });
      
      throw error;
    }
  };

  const handleTriggerGeneration = async (articleId: string) => {
    try {
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user!.id)
        .single();

      if (!customer) {
        throw new Error('Customer not found');
      }

      toast({
        title: 'Generating Article',
        description: 'Starting article generation process...',
        duration: 3000
      });

      // Call the unified article generation function
      const { data, error } = await supabase.functions.invoke('unified-article-generation', {
        body: {
          user_id: user!.id,
          customer_id: customer.id,
          article_id: articleId
        }
      });

      if (error) throw error;

      if (data.success) {
        toast({
          title: '✅ Article Generation Started!',
          description: 'Your article is being generated and will appear in the next stage when complete.',
          duration: 5000
        });
      } else {
        throw new Error(data.error || 'Generation failed');
      }
    } catch (error) {
      console.error('Article generation error:', error);
      toast({
        title: 'Generation Failed',
        description: error.message || 'Failed to start article generation. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleRejectPreview = async (previewId: string) => {
    console.log('🚨 REJECT PREVIEW CALLED:', previewId);
    console.log('🔧 Current location:', window.location.href);
    console.log('🔧 User agent:', navigator.userAgent);
    
    try {
      console.log('🔧 Starting preview rejection for:', previewId);
      console.log('🔧 User ID:', user?.id);
      console.log('🔧 Supabase client available:', !!supabase);
      console.log('🔧 All items:', items.map(i => ({ id: i.id, title: i.title, stage: i.stage })));
      
      // Verify user authentication
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      console.log('🔧 Current authenticated user:', currentUser?.id);
      console.log('🔧 Auth session:', await supabase.auth.getSession());
      
      if (!currentUser) {
        throw new Error('User not authenticated');
      }
      
      // Check if the user has permission to reject this preview
      const { data: previewData, error: previewError } = await supabase
        .from('article_previews')
        .select('id, customer_id, user_id, suggested_title')
        .eq('id', previewId)
        .single();
      
      console.log('🔧 Preview data:', previewData);
      console.log('🔧 Preview error:', previewError);
      
      if (previewError) {
        console.error('❌ Error fetching preview:', previewError);
        throw previewError;
      }
      
      // Check customer relationship
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', currentUser.id)
        .single();
      
      console.log('🔧 Customer data:', customerData);
      console.log('🔧 Customer error:', customerError);
      
      if (customerError) {
        console.error('❌ Error fetching customer:', customerError);
        throw customerError;
      }
      
      if (previewData.customer_id !== customerData.id) {
        throw new Error('Permission denied: Preview does not belong to user');
      }
      
      // Optimistically remove from local state immediately
      setDisappearingIds(prev => new Set([...prev, previewId]));
      
      console.log('🔧 Making database request to reject preview...');
      
      const { data, error } = await supabase
        .from('article_previews')
        .update({
          status: 'rejected',
          rejected_at: new Date().toISOString(),
          rejected_from_stage: 'New Suggestions'
        })
        .eq('id', previewId)
        .select();

      console.log('🔧 Database response:', { data, error });

      if (error) {
        console.error('❌ Database error:', error);
        // Revert the disappearing state on error
        setDisappearingIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(previewId);
          return newSet;
        });
        throw error;
      }

      console.log('✅ Preview rejected successfully:', data);

      toast({
        title: 'Preview Rejected',
        description: 'Preview moved to Rejected Bin (from New Suggestions)',
        duration: 3000
      });
      
      // Force refresh to immediately update the UI
      refresh();
    } catch (error) {
      console.error('❌ Reject preview error:', error);
      console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack');
      
      // Revert optimistic update on error
      setDisappearingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(previewId);
        return newSet;
      });
      
      toast({
        title: 'Rejection Failed',
        description: error instanceof Error ? error.message : 'Failed to reject preview. Please try again.',
        variant: 'destructive'
      });
      
      throw error;
    }
  };

  const handleRegenerateArticle = async (articleId: string) => {
    try {
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user!.id)
        .single();

      if (!customer) {
        throw new Error('Customer not found');
      }

      toast({
        title: 'Regenerating Article',
        description: 'Please wait while we regenerate your article with improved AI...',
        duration: 3000
      });

      const { data, error } = await supabase.functions.invoke('regenerate-article', {
        body: {
          articleId,
          userId: user!.id,
          customerId: customer.id
        }
      });

      if (error) throw error;

      if (data.success) {
        toast({
          title: '✅ Article Regenerated Successfully!',
          description: 'Your article has been regenerated with improved content and is ready for review.',
          duration: 5000
        });
        // No refresh needed - real-time subscription will handle updates
      } else {
        throw new Error(data.error || 'Regeneration failed');
      }
    } catch (error) {
      console.error('Regeneration error:', error);
      toast({
        title: 'Regeneration Failed',
        description: error.message || 'Failed to regenerate article. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleApproveArticle = async (articleId: string) => {
    console.log('🔄 APPROVAL FLOW: Starting approval for article:', articleId);
    
    try {
      // Log before update
      const { data: beforeUpdate } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, final_approval_at')
        .eq('id', articleId)
        .single();
      
      console.log('🔄 APPROVAL FLOW: Article state before update:', beforeUpdate);

      // Critical fix: Update with atomic transaction
      const { data, error } = await supabase
        .from('articles')
        .update({
          final_approval_at: new Date().toISOString(),
          workflow_stage: 'publishing', // Move directly to publishing queue
          status: 'approved' // Update status to approved
        })
        .eq('id', articleId)
        .select('id, title, workflow_stage, final_approval_at')
        .single();

      if (error) {
        console.error('❌ APPROVAL FLOW: Database update failed:', error);
        throw error;
      }

      console.log('✅ APPROVAL FLOW: Article state after update:', data);

      toast({
        title: 'Article Approved',
        description: 'Article approved and moved to Publishing Queue.',
        duration: 3000
      });

      // Force immediate refresh to update UI
      refresh();
      console.log('✅ APPROVAL FLOW: Approval completed successfully');

    } catch (error) {
      console.error('❌ APPROVAL FLOW: Error during approval:', error);
      toast({
        title: 'Approval Failed',
        description: 'Failed to approve article. Please try again.',
        variant: 'destructive',
        duration: 5000
      });
    }
  };

  const handleRejectArticle = async (articleId: string) => {
    console.log('🚨 REJECT ARTICLE CALLED:', articleId);
    
    // Start fade-out animation immediately
    setRejectingIds(prev => new Set([...prev, articleId]));
    setDisappearingIds(prev => new Set([...prev, articleId]));
    
    try {
      console.log('🔧 Starting article rejection for:', articleId);

      // Wait for animation to complete (400ms)
      await new Promise(resolve => setTimeout(resolve, 400));

      // Verify user authentication
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      // Get current article to determine rejection stage
      const { data: currentArticle, error: fetchError } = await supabase
        .from('articles')
        .select('id, workflow_stage, title')
        .eq('id', articleId)
        .single();

      if (fetchError || !currentArticle) {
        throw fetchError || new Error('Article not found');
      }
      
      console.log('🔧 Making database request to reject article...');
      
      // Map workflow stage to user-friendly rejected_from_stage
      const rejectedFromStage = currentArticle.workflow_stage === 'awaiting_final_approval' 
        ? 'final_approval' 
        : currentArticle.workflow_stage === 'publishing_queue' || currentArticle.workflow_stage === 'publishing'
        ? 'publishing_queue'
        : currentArticle.workflow_stage || 'unknown';
      
      // Update with rejection details including the stage it was rejected from
      const { data, error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'rejected',
          status: 'rejected',
          rejected_at: new Date().toISOString(),
          rejected_from_stage: rejectedFromStage
        })
        .eq('id', articleId)
        .select('id, title, workflow_stage, status, rejected_from_stage')
        .single();

      console.log('🔧 Database response:', { data, error });

      if (error) {
        console.error('❌ Database error:', error);
        throw error;
      }

      console.log('✅ Article rejected successfully:', data);

      toast({
        title: 'Article Rejected',
        description: `Article moved to Rejected Bin (from ${data.rejected_from_stage === 'final_approval' ? 'Final Approval' : data.rejected_from_stage === 'publishing_queue' ? 'Publishing Queue' : data.rejected_from_stage})`,
        duration: 3000
      });

      // Force immediate refresh to update UI
      refresh();
      
    } catch (error) {
      console.error('❌ Reject article error:', error);
      
      // Revert animation on error
      setRejectingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(articleId);
        return newSet;
      });
      setDisappearingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(articleId);
        return newSet;
      });
      
      toast({
        title: 'Rejection Failed',
        description: error instanceof Error ? error.message : 'Failed to reject article. Please try again.',
        variant: 'destructive'
      });
    } finally {
      // Clean up state after a delay
      setTimeout(() => {
        setRejectingIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(articleId);
          return newSet;
        });
        setDisappearingIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(articleId);
          return newSet;
        });
      }, 500);
    }
  };

  const handleApproveBanner = async (articleId: string) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'publishing'
        })
        .eq('id', articleId);

      if (error) throw error;

      toast({
        title: 'Banner Approved',
        description: 'Article moved to publishing queue successfully.',
        duration: 3000
      });
      // No refresh needed - real-time subscription will handle updates
    } catch (error) {
      throw new Error('Failed to approve banner');
    }
  };

  const handleGenerateBanner = async (articleId: string) => {
    try {
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user!.id)
        .single();

      if (!customer) throw new Error('Customer not found');

      toast({
        title: 'Starting Banner Generation',
        description: 'Please wait while we create your banner...',
        duration: 3000
      });

      const { error } = await supabase.functions.invoke('auto-banner-generation', {
        body: {
          articleId,
          userId: user!.id,
          customerId: customer.id
        }
      });

      if (error) throw error;

      // Don't show success immediately - wait for real-time update
      toast({
        title: 'Banner Generation In Progress',
        description: 'Your banner is being generated. It will appear automatically when ready.',
        duration: 5000
      });
      
      // Refresh after a short delay to ensure we get the latest data
      setTimeout(() => refresh(), 2000);
      
    } catch (error) {
      console.error('Banner generation error:', error);
      toast({
        title: 'Banner Generation Failed',
        description: 'Failed to generate banner. Please try again.',
        variant: 'destructive'
      });
      throw new Error('Failed to generate banner');
    }
  };

  const handleRegenerateBanner = async (articleId: string) => {
    try {
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user!.id)
        .single();

      if (!customer) throw new Error('Customer not found');

      const { error } = await supabase.functions.invoke('auto-banner-generation', {
        body: {
          articleId,
          userId: user!.id,
          customerId: customer.id
        }
      });

      if (error) throw error;

      toast({
        title: 'Banner Regeneration Started',
        description: 'A new banner is being generated for this article.',
        duration: 3000
      });
      // No refresh needed - real-time subscription will handle updates
    } catch (error) {
      throw new Error('Failed to regenerate banner');
    }
  };

  const handlePublishNow = async (articleId: string) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({
          published_at: new Date().toISOString(),
          workflow_stage: 'published',
          status: 'published'
        })
        .eq('id', articleId);

      if (error) throw error;

      toast({
        title: 'Article Published',
        description: 'Article has been published successfully.',
        duration: 3000
      });
      // No refresh needed - real-time subscription will handle updates
    } catch (error) {
      throw new Error('Failed to publish article');
    }
  };

  const handleViewLive = async (articleId: string) => {
    // This would typically open the live article URL
    // For now, we'll just show a placeholder
    toast({
      title: 'Opening Live Article',
      description: 'This would open the published article in a new tab.',
      duration: 3000
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2 text-white">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span>Loading pipeline data...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-white">
        <p>Error loading pipeline data: {error}</p>
      </div>
    );
  }

  // Group items by stage with local state filtering
  const stageGroups = {
    review: items.filter(item => 
      item.stage === 'processing' && 
      !locallyApprovedIds.has(item.id) // Filter out locally approved items
    ),
    generation: items.filter(item => item.stage === 'queued_for_generation'),
    final: items.filter(item => item.stage === 'awaiting_final_approval'),
    queue: items.filter(item => item.stage === 'publishing_queue'),
    published: items.filter(item => item.stage === 'published')
  };

  // DEBUG: Log the filtering results to identify the issue
  console.log('🔍 DASHBOARD DEBUG - Stage Groups:', {
    totalItems: items.length,
    finalStageItems: stageGroups.final.length,
    allStages: items.map(item => ({ id: item.id, stage: item.stage, title: item.title })),
    finalStageDetails: stageGroups.final.map(item => ({ 
      id: item.id, 
      title: item.title, 
      stage: item.stage,
      workflow_stage: item.workflow_stage 
    }))
  });

  // ALERT DEBUG: Show alert with key info
  if (items.length > 0) {
    console.warn('🚨 DASHBOARD ALERT:', `Total items: ${items.length}, Final stage: ${stageGroups.final.length}`);
    
    // Show alert only once per session
    if (!window.dashboardDebugShown) {
      window.dashboardDebugShown = true;
      setTimeout(() => {
        alert(`DASHBOARD DEBUG:
Total Articles: ${items.length}
Final Approval: ${stageGroups.final.length}
Processing: ${stageGroups.review.length}
Publishing: ${stageGroups.queue.length}
Published: ${stageGroups.published.length}

Check console for detailed logs!`);
      }, 1000);
    }
  }

  return (
    <div className="space-y-6">
      {/* Pipeline Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Total Articles</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Published</p>
              <p className="text-2xl font-bold text-white">{stats.published}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Completion Rate</p>
              <p className="text-2xl font-bold text-white">
                {stats.total > 0 ? Math.round((stats.published / stats.total) * 100) : 0}%
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workflow Stages - Single view */}

      {/* Workflow Stages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <WorkflowStageCard
          title="📝 Preview Review"
          stage="review"
          items={stageGroups.review}
          onAction={handleAction}
          processingActions={processingActions}
          disappearingIds={disappearingIds}
          color="blue"
        />
        
        <WorkflowStageCard
          title="⚡ Article Generation"
          stage="generation"
          items={stageGroups.generation}
          onAction={handleAction}
          processingActions={processingActions}
          disappearingIds={new Set()}
          color="purple"
        />
        
        <WorkflowStageCard
          title="📄 Final Approval"
          stage="final"
          items={stageGroups.final}
          onAction={handleAction}
          processingActions={processingActions}
          disappearingIds={disappearingIds}
          color="amber"
        />
        
        <WorkflowStageCard
          title="📅 Publishing Queue"
          stage="queue"
          items={stageGroups.queue}
          onAction={handleAction}
          processingActions={processingActions}
          disappearingIds={disappearingIds}
          color="indigo"
        />
        
        <WorkflowStageCard
          title="✅ Published"
          stage="published"
          items={stageGroups.published}
          onAction={handleAction}
          processingActions={processingActions}
          disappearingIds={new Set()}
          color="emerald"
        />
      </div>

      {/* Refresh Button */}
      <div className="flex justify-center">
        <Button
          onClick={refresh}
          variant="outline"
          className="bg-white/5 border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh Pipeline
        </Button>
      </div>
    </div>
  );
};

export default ContentWorkflowDashboard;
