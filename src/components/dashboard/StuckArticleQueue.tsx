import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  AlertTriangle, 
  Clock, 
  RefreshCw, 
  AlertCircle,
  Timer,
  PlayCircle,
  ExternalLink,
  CheckSquare,
  Square
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStuckArticleDetection, StuckArticle } from '@/hooks/useStuckArticleDetection';
import { toast } from '@/hooks/use-toast';

interface StuckArticleQueueProps {
  className?: string;
}

const StuckArticleQueue: React.FC<StuckArticleQueueProps> = ({ className }) => {
  const navigate = useNavigate();
  const { stuckArticles, totalStuck, isLoading, refetch, retryArticle, retryBulkArticles } = useStuckArticleDetection();
  const [retryingArticles, setRetryingArticles] = useState<Set<string>>(new Set());
  const [isBulkRetrying, setIsBulkRetrying] = useState(false);
  const [selectedArticles, setSelectedArticles] = useState<Set<string>>(new Set());

  const formatDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (hours < 24) return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  };

  const getSeverityColor = (minutes: number): string => {
    if (minutes >= 180) return 'text-red-400 border-red-500/30'; // 3+ hours - critical
    if (minutes >= 60) return 'text-orange-400 border-orange-500/30'; // 1+ hour - warning
    return 'text-yellow-400 border-yellow-500/30'; // 15-60 min - attention
  };

  const getSeverityBadge = (minutes: number) => {
    if (minutes >= 180) return <Badge variant="destructive" className="text-xs">CRITICAL</Badge>;
    if (minutes >= 60) return <Badge variant="secondary" className="text-xs bg-orange-500/20 text-orange-300 border-orange-500/30">HIGH</Badge>;
    return <Badge variant="secondary" className="text-xs bg-yellow-500/20 text-yellow-300 border-yellow-500/30">MEDIUM</Badge>;
  };

  // Compute selected articles that can be retried
  const retryableSelectedArticles = useMemo(() => {
    return Array.from(selectedArticles)
      .map(id => stuckArticles.find(article => article.id === id))
      .filter((article): article is StuckArticle => !!article && article.can_retry);
  }, [selectedArticles, stuckArticles]);

  // Handle select all toggle
  const handleSelectAll = () => {
    if (selectedArticles.size === stuckArticles.length) {
      setSelectedArticles(new Set());
    } else {
      setSelectedArticles(new Set(stuckArticles.map(article => article.id)));
    }
  };

  // Handle individual article selection
  const handleArticleSelect = (articleId: string) => {
    const newSelected = new Set(selectedArticles);
    if (newSelected.has(articleId)) {
      newSelected.delete(articleId);
    } else {
      newSelected.add(articleId);
    }
    setSelectedArticles(newSelected);
  };

  const handleRetryArticle = async (article: StuckArticle) => {
    if (!article.can_retry) {
      toast({
        title: "Cannot Retry",
        description: `Articles in "${article.stage_display_name}" stage cannot be automatically retried.`,
        variant: "destructive",
      });
      return;
    }

    // Add article to retrying set
    setRetryingArticles(prev => new Set(prev).add(article.id));
    
    try {
      const success = await retryArticle(article.id);
      
      if (success) {
        toast({
          title: "Retry Initiated",
          description: `Article "${article.title}" has been queued for retry.`,
        });
        // Refresh the list after a short delay to show the change
        setTimeout(refetch, 2000);
      } else {
        toast({
          title: "Retry Failed",
          description: "Failed to initiate retry. Please try again or contact support.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Retry Error",
        description: "An error occurred while trying to retry the article.",
        variant: "destructive",
      });
    } finally {
      // Remove article from retrying set
      setRetryingArticles(prev => {
        const newSet = new Set(prev);
        newSet.delete(article.id);
        return newSet;
      });
    }
  };

  const handleBulkRetry = async () => {
    if (retryableSelectedArticles.length === 0) {
      toast({
        title: "No Articles Selected",
        description: "Please select articles that can be retried.",
        variant: "destructive",
      });
      return;
    }

    const retryCount = retryableSelectedArticles.length;
    
    // Show confirmation for large batches
    if (retryCount > 5) {
      const shouldProceed = window.confirm(
        `You're about to retry ${retryCount} articles. This will be processed in batches with delays to prevent system overload. Continue?`
      );
      if (!shouldProceed) return;
    }

    setIsBulkRetrying(true);

    // Show initial progress toast
    const progressToast = toast({
      title: "Bulk Retry in Progress",
      description: `Processing ${retryCount} articles in batches (3 articles every 2 seconds to prevent system overload)...`,
      duration: 10000,
    });

    try {
      const articleIds = retryableSelectedArticles.map(article => article.id);
      const results = await retryBulkArticles(articleIds);
      
      // Dismiss progress toast
      if (progressToast && progressToast.dismiss) {
        progressToast.dismiss();
      }
      
      if (results.success > 0) {
        toast({
          title: "✅ Bulk Retry Completed",
          description: `Successfully retried ${results.success} article(s). ${results.failed > 0 ? `${results.failed} failed (check console for details).` : 'All retries successful!'}`,
          variant: results.failed === 0 ? "default" : "destructive",
        });
        
        // Clear selections and refresh after delay
        setSelectedArticles(new Set());
        setTimeout(refetch, 3000); // Increased delay to allow processing
      } else {
        toast({
          title: "❌ Bulk Retry Failed",
          description: `No articles could be retried successfully. ${results.errors.length > 0 ? 'Check console for error details.' : ''}`,
          variant: "destructive",
        });
        
        // Log errors for debugging
        if (results.errors.length > 0) {
          console.error('Bulk retry errors:', results.errors);
        }
      }
    } catch (error) {
      console.error('Bulk retry operation error:', error);
      toast({
        title: "🚨 Bulk Retry Error",
        description: "An unexpected error occurred during bulk retry operation. Check console for details.",
        variant: "destructive",
      });
    } finally {
      setIsBulkRetrying(false);
    }
  };

  const handleNavigateToStage = (article: StuckArticle) => {
    console.log('Navigating to stage:', article.workflow_stage, 'for article:', article.title);
    
    // Navigate to the appropriate page based on workflow stage
    switch (article.workflow_stage) {
      case 'awaiting_final_approval':
      case 'awaiting_banner_approval':
      case 'generating_banner':
        navigate('/dashboard');
        break;
      case 'queued_for_generation':
      case 'generating':
        navigate('/dashboard');
        break;
      default:
        // For any unhandled stages, go to the main dashboard
        navigate('/dashboard');
        break;
    }
    
    // Add a toast to confirm navigation
    toast({
      title: "Navigating...",
      description: `Opening ${article.title} in the appropriate dashboard`,
    });
  };

  // Don't show the trigger if there are no stuck articles
  if (totalStuck === 0) {
    return null;
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={`relative text-yellow-400 hover:bg-yellow-500/10 border border-yellow-500/30 animate-pulse ${className}`}
          title={`There are ${totalStuck} articles stuck in the generation queue. Click to review and retry.`}
        >
          <div className="flex items-center gap-2">
            <div className="relative">
              <AlertTriangle className="w-4 h-4" />
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
            </div>
            <span className="font-medium">⚠️ {totalStuck} Stuck</span>
          </div>
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gray-900 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            Stuck Article Queue
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            {totalStuck} articles have been stuck in the generation pipeline for more than 15 minutes.
            You can retry individual articles or investigate the issues below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Header Actions */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-400">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={refetch}
              disabled={isLoading}
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {/* Bulk Actions */}
          {stuckArticles.length > 0 && (
            <Card className="bg-blue-500/5 border-blue-500/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedArticles.size === stuckArticles.length && stuckArticles.length > 0}
                        onCheckedChange={handleSelectAll}
                        className="border-gray-500"
                      />
                      <span className="text-sm text-gray-300">
                        Select All ({selectedArticles.size} selected)
                      </span>
                    </div>
                    {selectedArticles.size > 0 && (
                      <Badge variant="outline" className="bg-blue-500/10 text-blue-300 border-blue-500/30">
                        {retryableSelectedArticles.length} retryable
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {selectedArticles.size > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedArticles(new Set())}
                        className="border-gray-600 text-gray-300 hover:bg-gray-700"
                      >
                        Clear Selection
                      </Button>
                    )}
                    {retryableSelectedArticles.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleBulkRetry}
                        disabled={isBulkRetrying}
                        className="border-green-600 text-green-400 hover:bg-green-600/10"
                      >
                        {isBulkRetrying ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                            Retrying...
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-4 h-4 mr-1" />
                            Bulk Retry ({retryableSelectedArticles.length})
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stuck Articles List */}
          <div className="space-y-3">
            {stuckArticles.map((article) => (
              <Card key={article.id} className={`bg-gray-800/50 backdrop-blur-sm border-2 ${getSeverityColor(article.stuck_duration_minutes)}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Checkbox
                        checked={selectedArticles.has(article.id)}
                        onCheckedChange={() => handleArticleSelect(article.id)}
                        className="border-gray-500 mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-white font-medium truncate max-w-md" title={article.title}>
                            {article.title}
                          </h3>
                          {getSeverityBadge(article.stuck_duration_minutes)}
                        </div>
                      
                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          <div className="flex items-center gap-1">
                            <AlertCircle className="w-4 h-4" />
                            <span>Stage: {article.stage_display_name}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Timer className="w-4 h-4" />
                            <span>Stuck for: {formatDuration(article.stuck_duration_minutes)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>Since: {new Date(article.last_updated).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleNavigateToStage(article)}
                        className="text-blue-400 hover:bg-blue-500/10 border border-blue-500/30"
                      >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        View
                      </Button>
                      
                      {article.can_retry && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRetryArticle(article)}
                          disabled={retryingArticles.has(article.id)}
                          className="border-green-600 text-green-400 hover:bg-green-600/10"
                        >
                          {retryingArticles.has(article.id) ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                              Retrying...
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-4 h-4 mr-1" />
                              Retry
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  {!article.can_retry && (
                    <div className="mt-2 p-2 bg-gray-700/50 rounded text-xs text-gray-400">
                      ℹ️ This stage requires manual intervention. Click "View" to review the article.
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {stuckArticles.length === 0 && !isLoading && (
            <div className="text-center py-8 text-gray-400">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No stuck articles found. This might indicate the queue has been cleared.</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={refetch}
                className="mt-2 text-blue-400 hover:bg-blue-500/10"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Refresh to Check Again
              </Button>
            </div>
          )}

          {/* Tips Section */}
          <Card className="bg-blue-500/10 border-blue-500/30">
            <CardContent className="p-4">
              <h4 className="text-blue-300 font-medium mb-2">💡 Troubleshooting Tips</h4>
              <ul className="text-sm text-blue-200 space-y-1">
                <li>• Articles stuck for 3+ hours may require manual review or system intervention</li>
                <li>• Check your API key limits if multiple articles are stuck at generation stages</li>
                <li>• Use "View" to navigate directly to the article's current stage</li>
                <li>• "Retry" will re-trigger the current stage's processing (where available)</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StuckArticleQueue;