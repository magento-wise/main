
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { WorkflowItem } from '@/hooks/useContentWorkflowData';
import { StageActionButtons } from './StageActionButtons';
import { ScriptSummarySection } from './ScriptSummarySection';
import ProcessingOverlay from '@/components/ui/processing-overlay';
import { LiveProcessingCard } from '@/components/articles/LiveProcessingCard';
import { useBackgroundProcessingStatus } from '@/hooks/useBackgroundProcessingStatus';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface WorkflowStageCardProps {
  title: string;
  stage: string;
  items: WorkflowItem[];
  onAction: (action: string, itemId: string) => void;
  processingActions: Set<string>;
  disappearingIds?: Set<string>;
  color: string;
}

export const WorkflowStageCard: React.FC<WorkflowStageCardProps> = ({
  title,
  stage,
  items,
  onAction,
  processingActions,
  disappearingIds = new Set(),
  color
}) => {
  const processingStatus = useBackgroundProcessingStatus();
  const { user } = useAuth();
  const [customerId, setCustomerId] = React.useState<string>('');

  // Get customer ID when component mounts
  React.useEffect(() => {
    const getCustomerId = async () => {
      if (!user) return;
      try {
        const { data: customer } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .single();
        if (customer) {
          setCustomerId(customer.id);
        }
      } catch (error) {
        console.error('Error fetching customer ID:', error);
      }
    };
    getCustomerId();
  }, [user]);
  const getColorClasses = (color: string) => {
    switch (color) {
      case 'blue': return 'border-blue-500/30 bg-blue-500/5';
      case 'amber': return 'border-amber-500/30 bg-amber-500/5';
      case 'pink': return 'border-pink-500/30 bg-pink-500/5';
      case 'indigo': return 'border-indigo-500/30 bg-indigo-500/5';
      case 'green': return 'border-green-500/30 bg-green-500/5';
      default: return 'border-white/10 bg-white/5';
    }
  };

  return (
    <Card className={`backdrop-blur-md ${getColorClasses(color)} h-full flex flex-col`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-white">{title}</CardTitle>
          <Badge variant="secondary" className="bg-white/10 text-white border-white/20">
            {items.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 flex-1 flex flex-col">
        {items.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p className="text-sm">No items in this stage</p>
          </div>
        ) : (
          items.map((item) => {
            const isDisappearing = disappearingIds.has(item.id);
            const isProcessing = processingActions.has(item.id);
            
            // Show LiveProcessingCard for Final Approval items that are actively being processed
            if (stage === 'final' && (processingStatus.awaiting_final_approval || isProcessing)) {
              // Parse time_in_stage to get approximate start time
              const timeMatch = item.time_in_stage.match(/(\d+)([dhm])/);
              let startedAt = Date.now();
              
              if (timeMatch) {
                const value = parseInt(timeMatch[1]);
                const unit = timeMatch[2];
                const multiplier = unit === 'd' ? 24 * 60 * 60 * 1000 : 
                                 unit === 'h' ? 60 * 60 * 1000 : 
                                 60 * 1000;
                startedAt = Date.now() - (value * multiplier);
              }

              return (
                <LiveProcessingCard
                  key={item.id}
                  article={{
                    id: item.id,
                    title: item.title,
                    previewId: item.id, // Use the item id as preview id for now
                    customerId: customerId,
                    startedAt: startedAt
                  }}
                  onComplete={(articleId) => {
                    console.log('Processing completed for:', articleId);
                    // Could trigger refresh or notification
                  }}
                  onError={(articleId, error) => {
                    console.error('Processing error for:', articleId, error);
                  }}
                  onRetry={(articleId) => {
                    console.log('Retrying processing for:', articleId);
                    onAction('approve_article', articleId);
                  }}
                />
              );
            }
            
            return (
            <ProcessingOverlay
              key={item.id}
              isVisible={isProcessing}
              message="Processing action..."
              variant="processing"
            >
              <div
                className={`bg-white/5 rounded-lg p-4 border border-white/10 transition-all duration-400 ease-out ${
                  isDisappearing 
                    ? 'opacity-0 scale-[0.97] bg-red-500/5 border-red-500/20' 
                    : isProcessing
                    ? 'border-blue-500/50 shadow-blue-500/20 shadow-lg'
                    : 'opacity-100 scale-100'
                }`}
              >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-medium text-white truncate flex-1 mr-2">
                  {item.title}
                </h4>
                <div className="flex items-center gap-2">
                  {processingActions.has(item.id) && (
                    <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-400/30 text-xs">
                      🟡 Processing
                    </Badge>
                  )}
                  <Badge variant="outline" className="border-white/20 text-white text-xs">
                    {item.time_in_stage}
                  </Badge>
                </div>
              </div>
              
              {/* YouTube clip data in one line */}
              <div className="text-xs text-gray-400 mb-2 flex flex-wrap gap-3">
                {item.channel_name && (
                  <span className="flex items-center gap-1">
                    📺 {item.channel_name}
                  </span>
                )}
                {item.video_published_at && (
                  <span className="flex items-center gap-1">
                    📅 {new Date(item.video_published_at).toLocaleDateString()}
                  </span>
                )}
                {item.video_duration && (
                  <span className="flex items-center gap-1">
                    ⏱️ {item.video_duration}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  🔍 {new Date(item.created_at).toLocaleDateString()}
                </span>
              </div>
              
              {/* Banner/Thumbnail Display - PRIORITIZE GENERATED BANNER */}
              {(stage === 'awaiting_final_approval' || stage === 'new_suggestions' || stage === 'queue' || stage === 'published') && (
                <div className="mb-3">
                  <div className="relative">
                    {/* Show generated banner if available - THIS IS THE FIX */}
                     {item.featured_image_url ? (
                       <div className="relative">
                         <img 
                           src={item.featured_image_url} 
                           alt="Generated banner" 
                           className="w-full h-24 object-cover rounded-lg"
                           onError={(e) => {
                             console.error('Failed to load banner image:', item.featured_image_url);
                           }}
                         />
                          <div className="absolute top-1 right-1 bg-purple-600 text-white text-xs px-2 py-1 rounded-full">
                            AI Banner
                          </div>
                       </div>
                     ) : item.video_id ? (
                       // Only show YouTube thumbnail as fallback when no banner exists
                       <div className="relative">
                         <img 
                           src={`https://img.youtube.com/vi/${item.video_id}/maxresdefault.jpg`}
                           alt="YouTube thumbnail"
                           className="w-full h-24 object-cover rounded-lg opacity-60"
                           onError={(e) => {
                             // Fallback to lower resolution if maxresdefault fails
                             e.currentTarget.src = `https://img.youtube.com/vi/${item.video_id}/hqdefault.jpg`;
                           }}
                         />
                         {/* Gray-black gradient overlay on 50% of height */}
                         <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-900/40 to-black/80 rounded-lg"></div>
                         <div className="absolute inset-0 bg-black/20 rounded-lg flex items-center justify-center">
                           <div className="bg-yellow-500 text-white text-xs px-2 py-1 rounded-full animate-pulse">
                             Banner Generating...
                           </div>
                         </div>
                         <div className="absolute top-1 right-1 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                           YouTube
                         </div>
                       </div>
                     ) : (
                      <div className="w-full h-24 bg-gray-700/50 rounded-lg flex items-center justify-center">
                        <span className="text-gray-400 text-sm">No banner available</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {item.summary && (
                <p className="text-sm text-gray-300 mb-3 line-clamp-2">
                  {item.summary}
                </p>
              )}
              
              <ScriptSummarySection summary={item.summary} />
              
              {/* Spacer to push buttons to bottom */}
              <div className="flex-1"></div>
              
              <StageActionButtons
                item={item}
                stage={stage}
                onAction={onAction}
                processingActions={processingActions}
                />
              </div>
            </ProcessingOverlay>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};
