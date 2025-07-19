import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Clock, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StageIndicatorProps {
  currentStage: string;
  previousStage?: string;
  progress: number;
  isTransitioning: boolean;
  articleTitle: string;
  onTransitionComplete?: () => void;
}

const PIPELINE_STAGES = [
  { key: 'preview', label: 'Preview Generation', icon: Sparkles, description: 'Creating article preview' },
  { key: 'review', label: 'Content Review', icon: Clock, description: 'Awaiting review and approval' },
  { key: 'final', label: 'Final Approval', icon: CheckCircle, description: 'Final content verification' },
  { key: 'banner', label: 'Banner Creation', icon: Sparkles, description: 'Generating promotional banner' },
  { key: 'queue', label: 'Publishing Queue', icon: Clock, description: 'Scheduled for publication' },
  { key: 'published', label: 'Published', icon: CheckCircle, description: 'Live and accessible' }
];

export const PipelineStageIndicator: React.FC<StageIndicatorProps> = ({
  currentStage,
  previousStage,
  progress,
  isTransitioning,
  articleTitle,
  onTransitionComplete
}) => {
  const [showTransition, setShowTransition] = useState(false);
  const [completedStages, setCompletedStages] = useState<Set<string>>(new Set());

  const currentStageIndex = PIPELINE_STAGES.findIndex(stage => stage.key === currentStage);
  
  useEffect(() => {
    if (previousStage && previousStage !== currentStage) {
      setShowTransition(true);
      setCompletedStages(prev => new Set([...prev, previousStage]));
      
      const timer = setTimeout(() => {
        setShowTransition(false);
        onTransitionComplete?.();
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [currentStage, previousStage, onTransitionComplete]);

  const getStageStatus = (stageKey: string, index: number) => {
    if (completedStages.has(stageKey) || index < currentStageIndex) return 'completed';
    if (stageKey === currentStage) return 'current';
    return 'pending';
  };

  return (
    <div className="space-y-4">
      {/* Transition Notification */}
      {showTransition && (
        <div className="relative overflow-hidden">
          <Card className="border-primary/50 bg-gradient-to-r from-primary/5 to-accent/5">
            <div className="p-4">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Loader2 className="h-5 w-5 text-primary animate-spin" />
                  <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-ping" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Stage Transition in Progress
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Moving from {previousStage} to {currentStage}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-primary animate-pulse" />
              </div>
            </div>
            <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-primary to-accent animate-pulse" 
                 style={{ width: `${progress}%` }} />
          </Card>
        </div>
      )}

      {/* Main Pipeline Display */}
      <Card className="p-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Pipeline Status</h3>
              <p className="text-sm text-muted-foreground truncate max-w-md">
                {articleTitle}
              </p>
            </div>
            <Badge variant="secondary" className="text-xs">
              Stage {currentStageIndex + 1} of {PIPELINE_STAGES.length}
            </Badge>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span>{Math.round((currentStageIndex / (PIPELINE_STAGES.length - 1)) * 100)}%</span>
            </div>
            <Progress 
              value={(currentStageIndex / (PIPELINE_STAGES.length - 1)) * 100} 
              className="h-2"
            />
          </div>

          {/* Stage Timeline */}
          <div className="space-y-1">
            {PIPELINE_STAGES.map((stage, index) => {
              const status = getStageStatus(stage.key, index);
              const Icon = stage.icon;
              const isActive = status === 'current';
              const isCompleted = status === 'completed';
              
              return (
                <div
                  key={stage.key}
                  className={cn(
                    "flex items-center space-x-3 p-3 rounded-lg transition-all duration-300",
                    isActive && "bg-primary/10 border border-primary/20 shadow-sm",
                    isCompleted && "bg-success/5 border border-success/10",
                    !isActive && !isCompleted && "hover:bg-muted/50"
                  )}
                >
                  {/* Stage Icon */}
                  <div className={cn(
                    "flex-shrink-0 relative",
                    isActive && isTransitioning && "animate-pulse"
                  )}>
                    {isCompleted ? (
                      <div className="relative">
                        <CheckCircle className="h-5 w-5 text-success" />
                        <div className="absolute inset-0 rounded-full border border-success/30 scale-150 opacity-0 animate-ping" />
                      </div>
                    ) : isActive ? (
                      <div className="relative">
                        {isTransitioning ? (
                          <Loader2 className="h-5 w-5 text-primary animate-spin" />
                        ) : (
                          <Icon className="h-5 w-5 text-primary" />
                        )}
                        <div className="absolute -inset-1 rounded-full border border-primary/30 animate-pulse" />
                      </div>
                    ) : (
                      <Icon className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>

                  {/* Stage Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className={cn(
                        "text-sm font-medium",
                        isCompleted && "text-success",
                        isActive && "text-primary",
                        !isActive && !isCompleted && "text-muted-foreground"
                      )}>
                        {stage.label}
                      </h4>
                      
                      <Badge 
                        variant={isCompleted ? "default" : isActive ? "secondary" : "outline"}
                        className="text-xs"
                      >
                        {isCompleted ? "Complete" : isActive ? "Active" : "Pending"}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-muted-foreground mt-1">
                      {stage.description}
                    </p>
                    
                    {/* Progress for current stage */}
                    {isActive && isTransitioning && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Processing...</span>
                          <span className="text-primary font-medium">{Math.round(progress)}%</span>
                        </div>
                        <Progress value={progress} className="h-1" />
                      </div>
                    )}
                  </div>

                  {/* Connection Line */}
                  {index < PIPELINE_STAGES.length - 1 && (
                    <div className="absolute left-6 mt-8 w-px h-6 bg-border" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default PipelineStageIndicator;