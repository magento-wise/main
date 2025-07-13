import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Eye, FileText, Check, RefreshCw, Edit, Image, 
  Send, Calendar, Settings, Trash2, ExternalLink,
  BarChart3, Share2, CheckCircle2, Download
} from 'lucide-react';
import { WorkflowItem } from '@/hooks/useContentWorkflowData';

interface StageActionButtonsProps {
  item: WorkflowItem;
  stage: string;
  onAction: (action: string, itemId: string) => void;
  processingActions: Set<string>;
}

export const StageActionButtons: React.FC<StageActionButtonsProps> = ({
  item,
  stage,
  onAction,
  processingActions
}) => {
  const isProcessing = processingActions.has(item.id);

  const getActionButtons = () => {
    switch (stage) {
      case 'awaiting_review':
        return (
          <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('preview', item.id)}
                  className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10"
                >
                  <Eye className="w-4 h-4 mr-1" />
                  Preview
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>View article preview and strategic analysis</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  onClick={() => onAction('approve', item.id)}
                  disabled={isProcessing}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {isProcessing ? (
                    <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                  )}
                  Approve
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Approve preview and generate full article</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('reject', item.id)}
                  disabled={isProcessing}
                  className="text-red-400 border-red-400/30 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Reject
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reject and remove from pipeline</p>
              </TooltipContent>
            </Tooltip>
          </div>
        );

      case 'final_approval':
        return (
          <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('review', item.id)}
                  className="text-amber-400 border-amber-400/30 hover:bg-amber-500/10"
                >
                  <FileText className="w-4 h-4 mr-1" />
                  Review Article
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Read full generated article</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  onClick={() => onAction('approve_banner', item.id)}
                  disabled={isProcessing}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  {isProcessing ? (
                    <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <Image className="w-4 h-4 mr-1" />
                  )}
                  Approve & Banner
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Approve article and generate banner</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('regenerate', item.id)}
                  disabled={isProcessing}
                  className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Regenerate
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Generate new version with AI</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('edit', item.id)}
                  className="text-slate-400 border-slate-400/30 hover:bg-slate-500/10"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Manual editing interface</p>
              </TooltipContent>
            </Tooltip>
          </div>
        );

      case 'banner_approval':
        return (
          <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('view_banner', item.id)}
                  className="text-purple-400 border-purple-400/30 hover:bg-purple-500/10"
                >
                  <Image className="w-4 h-4 mr-1" />
                  View Banner
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Preview AI-generated banner</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  onClick={() => onAction('approve_publish', item.id)}
                  disabled={isProcessing}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {isProcessing ? (
                    <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 mr-1" />
                  )}
                  Approve & Publish
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Approve banner and move to publishing queue</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('regenerate_banner', item.id)}
                  disabled={isProcessing}
                  className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  New Banner
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Generate new banner with different style</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('download_banner', item.id)}
                  className="text-slate-400 border-slate-400/30 hover:bg-slate-500/10"
                >
                  <Download className="w-4 h-4 mr-1" />
                  Download
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Download banner image</p>
              </TooltipContent>
            </Tooltip>
          </div>
        );

      case 'publishing_queue':
        return (
          <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  onClick={() => onAction('publish_now', item.id)}
                  disabled={isProcessing}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {isProcessing ? (
                    <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 mr-1" />
                  )}
                  Publish Now
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Publish immediately to WordPress</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('schedule', item.id)}
                  className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10"
                >
                  <Calendar className="w-4 h-4 mr-1" />
                  Schedule
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Set publishing date and time</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('settings', item.id)}
                  className="text-slate-400 border-slate-400/30 hover:bg-slate-500/10"
                >
                  <Settings className="w-4 h-4 mr-1" />
                  Settings
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>WordPress site, category, tags</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('remove', item.id)}
                  className="text-red-400 border-red-400/30 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Remove
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Remove from publishing queue</p>
              </TooltipContent>
            </Tooltip>
          </div>
        );

      case 'published':
        return (
          <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('view_live', item.id)}
                  className="text-teal-400 border-teal-400/30 hover:bg-teal-500/10"
                >
                  <ExternalLink className="w-4 h-4 mr-1" />
                  View Live
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Open published article in new tab</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('analytics', item.id)}
                  className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10"
                >
                  <BarChart3 className="w-4 h-4 mr-1" />
                  Analytics
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>View article performance metrics</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAction('share', item.id)}
                  className="text-slate-400 border-slate-400/30 hover:bg-slate-500/10"
                >
                  <Share2 className="w-4 h-4 mr-1" />
                  Share
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Share article on social media</p>
              </TooltipContent>
            </Tooltip>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="mt-4">
      {getActionButtons()}
      
      {/* Processing indicator */}
      {isProcessing && (
        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span>Processing...</span>
        </div>
      )}
    </div>
  );
};