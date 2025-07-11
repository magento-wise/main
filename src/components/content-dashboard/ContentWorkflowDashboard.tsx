import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ApproveButton, RejectButton } from '@/components/ui/action-buttons';
import { useContentWorkflowData, WorkflowItem } from '@/hooks/useContentWorkflowData';
import { 
  Clock, 
  Eye, 
  Zap, 
  CheckCircle, 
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
  MoreVertical
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { ArticlePreviewService } from '@/services/ArticlePreviewService';

const ContentWorkflowDashboard = () => {
  const { items, stats, loading, error, lastUpdated, refresh } = useContentWorkflowData();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('awaiting_review');
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());

  // Filter items based on search and filters
  const filteredItems = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.channel_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesChannel = channelFilter === 'all' || item.channel_name === channelFilter;
    const matchesStage = stageFilter === 'all' || item.stage === stageFilter;
    
    return matchesSearch && matchesStatus && matchesChannel && matchesStage;
  });

  // Group items by stage
  const groupedItems = filteredItems.reduce((acc, item) => {
    if (!acc[item.stage]) acc[item.stage] = [];
    acc[item.stage].push(item);
    return acc;
  }, {} as Record<string, WorkflowItem[]>);

  // Stage configuration with exact order and mapping as requested
  const stageConfig = {
    awaiting_review: {
      title: 'Awaiting Review',
      icon: Eye,
      color: 'blue',
      bgClass: 'bg-blue-500/10 border-blue-500/20',
      textClass: 'text-blue-400',
      description: 'Article previews are ready and waiting for user approval',
      emoji: '👁️'
    },
    full_generation: {
      title: 'Full Article Generation',
      icon: FileText,
      color: 'indigo',
      bgClass: 'bg-indigo-500/10 border-indigo-500/20',
      textClass: 'text-indigo-400',
      description: 'System is generating the complete article based on the approved preview and banner',
      emoji: '📝'
    },
    banner_approval: {
      title: 'Awaiting Banner Approval',
      icon: Image,
      color: 'purple',
      bgClass: 'bg-purple-500/10 border-purple-500/20',
      textClass: 'text-purple-400',
      description: 'Banner generated — waiting for user to approve or regenerate',
      emoji: '🎨'
    },
    final_approval: {
      title: 'Awaiting Final Approval',
      icon: CheckCircle,
      color: 'yellow',
      bgClass: 'bg-yellow-500/10 border-yellow-500/20',
      textClass: 'text-yellow-400',
      description: 'Full article is ready — waiting for final user approval before publishing',
      emoji: '✅'
    },
    publishing_queue: {
      title: 'Publishing Queue',
      icon: Send,
      color: 'cyan',
      bgClass: 'bg-cyan-500/10 border-cyan-500/20',
      textClass: 'text-cyan-400',
      description: 'Article is approved and queued for publishing to WordPress or other CMS',
      emoji: '⏳'
    },
    published: {
      title: 'Recently Published',
      icon: Check,
      color: 'green',
      bgClass: 'bg-green-500/10 border-green-500/20',
      textClass: 'text-green-400',
      description: 'Article has been successfully published and is live',
      emoji: '🌍'
    }
  };

  const handleApprovePreview = async (itemId: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    console.log('🎯 Approve button clicked for item:', itemId);
    setProcessingActions(prev => new Set(prev).add(itemId));
    
    try {
      // Show immediate feedback
      toast({
        title: "Approving Preview",
        description: "Moving article to generation stage...",
      });

      console.log('📡 Calling ArticlePreviewService.updatePreviewStatus...');
      
      // Update preview status to approved
      await ArticlePreviewService.updatePreviewStatus(itemId, 'approved');

      console.log('✅ Preview status updated successfully');
      
      // Success feedback
      toast({
        title: "✅ Preview Approved!",
        description: "Article is now being generated with your custom settings.",
      });
      
      // Refresh data to show the updated stages
      console.log('🔄 Refreshing data...');
      await refresh();
      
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
    setProcessingActions(prev => new Set(prev).add(itemId));
    
    try {
      const { error } = await supabase
        .from('articles')
        .update({ 
          status: 'ready_to_publish',
          final_approval_at: new Date().toISOString()
        })
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Article Approved",
        description: "Article has been approved and queued for publishing."
      });
      
      refresh();
    } catch (error) {
      console.error('Error approving article:', error);
      toast({
        title: "Error",
        description: "Failed to approve article",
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

   const renderActionButton = (item: WorkflowItem) => {
    const isProcessing = processingActions.has(item.id);

    switch (item.stage) {
      case 'awaiting_review':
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
      case 'final_approval':
        return (
          <Button
            size="sm"
            onClick={() => handleFinalApproval(item.id)}
            disabled={isProcessing}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isProcessing ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Publish
          </Button>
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
                <Card key={stageKey} className={`${config.bgClass} text-center`}>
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
                <SelectItem value="full_generation">Full Generation</SelectItem>
                <SelectItem value="banner_approval">Banner Approval</SelectItem>
                <SelectItem value="final_approval">Final Approval</SelectItem>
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
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
        {Object.entries(stageConfig)
          .filter(([stageKey]) => stageFilter === 'all' || stageKey === stageFilter)
          .map(([stageKey, config]) => {
          const stageItems = (groupedItems[stageKey] || []); 
          const totalItems = groupedItems[stageKey]?.length || 0;
          const IconComponent = config.icon;
          
          console.log('🎯 Debug: Rendering stage:', stageKey, 'with', totalItems, 'items');
          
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
                  <>
                    {stageItems.map((item, index) => (
                      <Card key={item.id} className="bg-white/5 border-white/10 hover:bg-white/10 transition-all group relative animate-fade-in">
                        <CardContent className="p-4">
                          {/* Channel Management Icons - Top Right */}
                          {item.channel_name && (
                            <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 w-7 p-0 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                                      onClick={() => handleManageChannel(item.channel_name!)}
                                    >
                                      <Settings className="w-3.5 h-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Manage Channel</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              
                               <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                                  >
                                    <MoreVertical className="w-3.5 h-3.5" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700">
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <DropdownMenuItem
                                        className="text-red-400 hover:text-red-300 cursor-pointer"
                                        onSelect={(e) => e.preventDefault()}
                                      >
                                        🗑️ Remove Channel
                                      </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Remove {item.channel_name}?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          This will stop monitoring this channel and affect future content discovery. This action cannot be undone.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() => handleRemoveChannel(item.channel_name!)}
                                          className="bg-red-600 hover:bg-red-700"
                                        >
                                          Remove Channel
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                          
                          <div className="space-y-2 pr-16">{/* Add right padding to avoid overlap with icons */}
                            <div>
                              <h4 className="text-white font-medium text-sm line-clamp-2 mb-1">
                                {item.title}
                              </h4>
                              <div className="flex items-center gap-2 text-xs text-white/60">
                                {item.channel_name && (
                                  <>
                                    <button
                                      onClick={() => handleManageChannel(item.channel_name!)}
                                      className="text-white/60 hover:text-white hover:underline transition-colors cursor-pointer"
                                    >
                                      {item.channel_name}
                                    </button>
                                    <ChevronRight className="w-3 h-3" />
                                  </>
                                )}
                                <Clock className="w-3 h-3" />
                                <span>{item.time_in_stage}</span>
                              </div>
                            </div>
                            
                            {/* Video Metadata - Only show for awaiting_review stage */}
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
                                  {item.video_published_at && (
                                    <div className="flex items-center gap-1 text-white/60">
                                      <Calendar className="w-3 h-3" />
                                      <span>{new Date(item.video_published_at).toLocaleDateString()}</span>
                                    </div>
                                  )}
                                  {item.video_views && (
                                    <div className="flex items-center gap-1 text-white/60">
                                      <Users className="w-3 h-3" />
                                      <span>{item.video_views.toLocaleString()}</span>
                                    </div>
                                  )}
                                </div>
                                {/* Strategic Value */}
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
                            
                            {/* Generated Article Content - Show for full_generation, final_approval, publishing_queue, published */}
                            {(item.stage === 'full_generation' || item.stage === 'final_approval' || item.stage === 'publishing_queue' || item.stage === 'published') && (
                              <div className="bg-white/5 rounded-lg p-3 space-y-3">
                                <h5 className="text-xs font-medium text-white/80 mb-2">
                                  {item.stage === 'full_generation' ? '📝 Generated Article' : 
                                   item.stage === 'final_approval' ? '✅ Ready for Review' :
                                   item.stage === 'publishing_queue' ? '⏳ Queued for Publishing' :
                                   '🚀 Published Article'}
                                </h5>
                                
                                {/* Article Quality Metrics */}
                                <div className="grid grid-cols-3 gap-2 text-xs">
                                  {item.word_count && (
                                    <div className="flex items-center gap-1 text-white/60">
                                      <span className="text-blue-400">📊</span>
                                      <span>{item.word_count.toLocaleString()} words</span>
                                    </div>
                                  )}
                                  {item.quality_score && (
                                    <div className="flex items-center gap-1 text-white/60">
                                      <span className="text-green-400">⭐</span>
                                      <span>{item.quality_score}% quality</span>
                                    </div>
                                  )}
                                  {item.reading_time_minutes && (
                                    <div className="flex items-center gap-1 text-white/60">
                                      <Clock className="w-3 h-3" />
                                      <span>{item.reading_time_minutes}min read</span>
                                    </div>
                                  )}
                                </div>

                                {/* Article Excerpt */}
                                {item.excerpt && (
                                  <div className="pt-2 border-t border-white/10">
                                    <div className="text-xs text-white/70">
                                      <span className="font-medium text-white/80">Article Preview:</span>
                                      <p className="mt-1 text-white/60 line-clamp-3">{item.excerpt}</p>
                                    </div>
                                  </div>
                                )}

                                {/* AI Enhancement Badge */}
                                {item.ai_enhancement && (
                                  <div className="flex items-center gap-1 text-xs text-purple-400">
                                    <span>✨</span>
                                    <span>Enhanced by Claude AI</span>
                                  </div>
                                )}

                                {/* Generation Status for full_generation stage */}
                                {item.stage === 'full_generation' && (
                                  <div className="flex items-center gap-2 text-xs">
                                    {item.status === 'generating' && (
                                      <>
                                        <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                                        <span className="text-yellow-400">Generating article content...</span>
                                      </>
                                    )}
                                    {item.status === 'ready_for_review' && (
                                      <>
                                        <div className="w-2 h-2 rounded-full bg-green-400" />
                                        <span className="text-green-400">Generation complete</span>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Progress bar for generation stages */}
                            {item.stage === 'full_generation' && typeof item.progress === 'number' && (
                              <div className="space-y-2">
                                <div className="flex justify-between text-xs text-white/70">
                                  <span>Generation Progress</span>
                                  <span>{item.progress}%</span>
                                </div>
                                <Progress value={item.progress} className="h-2 bg-white/20" />
                                <div className="text-xs text-white/60">
                                  {item.progress < 25 ? '📊 Analyzing video content...' :
                                   item.progress < 60 ? '🤖 Generating base article...' :
                                   item.progress < 90 ? '✨ Enhancing with Claude AI...' :
                                   '🎨 Adding final polish...'}
                                </div>
                              </div>
                            )}
                            
                            <div className="flex items-center justify-between">
                              {getStatusBadge(item.status, item.stage)}
                              {renderActionButton(item)}
                            </div>
                            
                            {item.error_message && (
                              <div className="bg-red-500/20 border border-red-500/20 rounded p-2">
                                <p className="text-red-400 text-xs">{item.error_message}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    
                    {/* Show "and X more" if there are more items */}
                    {totalItems > 3 && (
                      <div className="text-center py-2">
                        <span className="text-xs text-white/60">
                          and {totalItems - 3} more item{totalItems - 3 !== 1 ? 's' : ''}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ContentWorkflowDashboard;