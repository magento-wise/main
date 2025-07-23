
import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Eye, FileText, Check, RefreshCw, Edit, Image, Send, Calendar, Settings, Trash2, ExternalLink, BarChart3, Share2, CheckCircle2, Download, AlertTriangle, Clock, X } from 'lucide-react';
import { WorkflowItem } from '@/hooks/useContentWorkflowData';
import ActionButton from '@/components/ui/action-button';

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
        case 'review':
        return <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('preview', item.id)} className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10">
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
                <ActionButton 
                  size="sm" 
                  onClick={() => onAction('approve', item.id)} 
                  loading={isProcessing}
                  loadingText="Generating..."
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Approve
                </ActionButton>
              </TooltipTrigger>
              <TooltipContent>
                <p>{isProcessing ? 'Generating article in background (Est. 20s)' : 'Approve preview and generate full article'}</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  size="sm" 
                  onClick={() => onAction('reject', item.id)} 
                  disabled={isProcessing} 
                  className="bg-red-500 hover:bg-red-600 text-white border-0 h-9 w-9 p-0 flex items-center justify-center"
                  aria-label="Reject Preview"
                >
                  <X className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reject Preview</p>
              </TooltipContent>
            </Tooltip>
          </div>;

      case 'final':
      case 'awaiting_final_approval':
        console.log('🔧 DEBUG: Rendering buttons for stage:', stage, 'item:', item.id);
        return <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" onClick={() => onAction('review_article', item.id)} className="bg-amber-600 hover:bg-amber-700 text-white font-medium">
                  <FileText className="w-4 h-4 mr-1" />
                  Review Article
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Read the complete generated article content</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <ActionButton
                  size="sm" 
                  variant="outline" 
                  onClick={() => onAction('regenerate_article', item.id)} 
                  loading={isProcessing}
                  loadingText="Regenerating..."
                  className="text-purple-400 border-purple-400/30 hover:bg-purple-500/10"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Regenerate Article
                </ActionButton>
              </TooltipTrigger>
              <TooltipContent>
                <p>Regenerate the article with improved AI enhancement</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  size="sm" 
                  onClick={() => onAction('reject_article', item.id)} 
                  disabled={isProcessing} 
                  className="bg-red-500 hover:bg-red-600 text-white border-0 h-9 w-9 p-0 flex items-center justify-center"
                  aria-label="Reject Article"
                >
                  <X className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reject Article</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <ActionButton 
                  size="sm" 
                  onClick={() => onAction('generate_banner', item.id)} 
                  loading={isProcessing}
                  loadingText="Generating Banner..."
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Image className="w-4 h-4 mr-1" />
                  Generate Banner
                </ActionButton>
              </TooltipTrigger>
              <TooltipContent>
                <p>Generate a custom banner for this article</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <ActionButton 
                  size="sm" 
                  onClick={() => onAction('approve_article', item.id)} 
                  loading={isProcessing}
                  loadingText="Processing..."
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Approve Article
                </ActionButton>
              </TooltipTrigger>
              <TooltipContent>
                <p>Approve article and move to publishing queue</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('edit', item.id)} className="text-slate-400 border-slate-400/30 hover:bg-slate-500/10">
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Manual editing interface</p>
              </TooltipContent>
            </Tooltip>
          </div>;

      case 'awaiting_banner_approval':
        return <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('view_banner', item.id)} className="text-pink-400 border-pink-400/30 hover:bg-pink-500/10">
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
                <Button size="sm" onClick={() => onAction('approve_banner', item.id)} disabled={isProcessing} className="bg-green-600 hover:bg-green-700 text-white">
                  {isProcessing ? (
                    <div className="flex items-center">
                      <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                      <span className="text-xs">Processing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <CheckCircle2 className="w-4 h-4 mr-1" />
                      <span>Approve Banner</span>
                    </div>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Approve banner and move to publishing queue</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('regenerate_banner', item.id)} disabled={isProcessing} className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10">
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Regenerate
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Generate new banner with different style</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('download_banner', item.id)} className="text-green-400 border-green-400/30 hover:bg-green-500/10">
                  <Download className="w-4 h-4 mr-1" />
                  Download
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Download banner image</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  size="sm" 
                  onClick={() => onAction('reject_article', item.id)} 
                  disabled={isProcessing} 
                  className="bg-red-500 hover:bg-red-600 text-white border-0 h-9 w-9 p-0 flex items-center justify-center"
                  aria-label="Reject Article"
                >
                  <X className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reject Article</p>
              </TooltipContent>
            </Tooltip>
          </div>;

      case 'banner':
        return <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('view_banner', item.id)} className="text-pink-400 border-pink-400/30 hover:bg-pink-500/10">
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
                <Button size="sm" onClick={() => onAction('approve_banner', item.id)} disabled={isProcessing} className="bg-green-600 hover:bg-green-700 text-white">
                  {isProcessing ? (
                    <div className="flex items-center">
                      <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                      <span className="text-xs">Processing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <CheckCircle2 className="w-4 h-4 mr-1" />
                      <span>Approve Banner</span>
                    </div>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Approve banner and move to publishing queue</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('regenerate_banner', item.id)} disabled={isProcessing} className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10">
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Regenerate
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Generate new banner with different style</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('download_banner', item.id)} className="text-green-400 border-green-400/30 hover:bg-green-500/10">
                  <Download className="w-4 h-4 mr-1" />
                  Download
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Download banner image</p>
              </TooltipContent>
            </Tooltip>
          </div>;

      case 'queue':
        return <div className="flex gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" onClick={() => onAction('publish_now', item.id)} disabled={isProcessing} className="bg-blue-600 hover:bg-blue-700 text-white">
                  {isProcessing ? (
                    <div className="flex items-center">
                      <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                      <span className="text-xs">Publishing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <Send className="w-4 h-4 mr-1" />
                      <span>Publish Now</span>
                    </div>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Publish immediately to WordPress</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('schedule', item.id)} className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10">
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
                <Button size="sm" variant="outline" onClick={() => onAction('publishing_settings', item.id)} className="text-slate-400 border-slate-400/30 hover:bg-slate-500/10">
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
                  onClick={() => onAction('reject_article', item.id)} 
                  disabled={isProcessing} 
                  className="bg-red-500 hover:bg-red-600 text-white border-0 h-9 w-9 p-0 flex items-center justify-center"
                  aria-label="Reject Article"
                >
                  <X className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reject Article</p>
              </TooltipContent>
            </Tooltip>
          </div>;

      case 'processing':
        // Check if this is a preview or an article
        if (item.summary) {
          // This is a preview - show preview actions
          return <div className="flex gap-2 flex-wrap">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="sm" variant="outline" onClick={() => onAction('preview', item.id)} className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10">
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
                  <Button size="sm" onClick={() => onAction('approve', item.id)} disabled={isProcessing} className="bg-green-600 hover:bg-green-700 text-white">
                    {isProcessing ? (
                      <div className="flex items-center">
                        <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                        <span className="text-xs">Generating...</span>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        <span>Approve</span>
                      </div>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isProcessing ? 'Generating article in background (Est. 20s)' : 'Approve preview and generate full article'}</p>
                </TooltipContent>
              </Tooltip>
              
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="sm" variant="outline" onClick={() => onAction('reject', item.id)} disabled={isProcessing} className="text-red-400 border-red-400/30 hover:bg-red-500/10">
                    <Trash2 className="w-4 h-4 mr-1" />
                    Reject
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Reject this preview permanently</p>
                </TooltipContent>
              </Tooltip>
            </div>;
        } else {
          // This is an article in generation queue - show waiting status
          return <div className="flex gap-2 flex-wrap">
              <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200 px-3 py-1">
                🤖 Generating Article...
              </Badge>
              
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="sm" variant="outline" disabled className="text-gray-400 border-gray-400/30">
                    <Clock className="w-4 h-4 mr-1" />
                    In Queue
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Article is being generated. Please wait...</p>
                </TooltipContent>
              </Tooltip>
            </div>;
        }

      case 'published':
        return <div className="flex gap-2 flex-wrap">
            <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 border-emerald-200 px-3 py-1">
              ✅ Published
            </Badge>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={() => onAction('view_live', item.id)} className="text-emerald-400 border-emerald-400/30 hover:bg-emerald-500/10">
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
                <Button size="sm" variant="outline" onClick={() => onAction('analytics', item.id)} className="text-blue-400 border-blue-400/30 hover:bg-blue-500/10">
                  <BarChart3 className="w-4 h-4 mr-1" />
                  Analytics
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>View article performance metrics</p>
              </TooltipContent>
            </Tooltip>
          </div>;

      default:
        return null;
    }
  };

  return <div className="mt-4">
      {getActionButtons()}
      
      {/* Processing indicator */}
      {isProcessing && (
        <div className="mt-2 flex items-center gap-2 text-sm text-yellow-300 bg-yellow-500/10 rounded-lg p-2 border border-yellow-500/20">
          <div className="w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
          <span>Processing in background...</span>
        </div>
      )}
    </div>;
};
