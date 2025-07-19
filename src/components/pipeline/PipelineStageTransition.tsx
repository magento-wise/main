import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Clock, ArrowRight, Loader2, AlertTriangle } from 'lucide-react';

interface StageTransitionProps {
  articleId: string;
  currentStage: string;
  previousStage?: string;
  progress: number;
  isTransitioning: boolean;
  onStageComplete?: (stage: string) => void;
}

const PIPELINE_STAGES = [
  { 
    key: 'preview', 
    label: 'Preview', 
    icon: Clock, 
    color: 'hsl(var(--muted))',
    description: 'Generating article preview'
  },
  { 
    key: 'review', 
    label: 'Review', 
    icon: CheckCircle, 
    color: 'hsl(var(--warning))',
    description: 'Awaiting content review'
  },
  { 
    key: 'final', 
    label: 'Final Review', 
    icon: CheckCircle, 
    color: 'hsl(var(--warning))',
    description: 'Final approval needed'
  },
  { 
    key: 'banner', 
    label: 'Banner', 
    icon: CheckCircle, 
    color: 'hsl(var(--accent))',
    description: 'Generating banner image'
  },
  { 
    key: 'queue', 
    label: 'Queue', 
    icon: Clock, 
    color: 'hsl(var(--primary))',
    description: 'Ready for publishing'
  },
  { 
    key: 'published', 
    label: 'Published', 
    icon: CheckCircle, 
    color: 'hsl(var(--success))',
    description: 'Successfully published'
  }
];

export const PipelineStageTransition: React.FC<StageTransitionProps> = ({
  articleId,
  currentStage,
  previousStage,
  progress,
  isTransitioning,
  onStageComplete
}) => {
  const [showTransition, setShowTransition] = useState(false);
  const [completedStages, setCompletedStages] = useState<string[]>([]);

  const currentStageIndex = PIPELINE_STAGES.findIndex(stage => stage.key === currentStage);
  const previousStageIndex = PIPELINE_STAGES.findIndex(stage => stage.key === previousStage);

  useEffect(() => {
    if (previousStage && previousStage !== currentStage) {
      setShowTransition(true);
      
      // Add previous stage to completed stages
      setCompletedStages(prev => {
        if (!prev.includes(previousStage)) {
          return [...prev, previousStage];
        }
        return prev;
      });

      // Show transition animation
      const timer = setTimeout(() => {
        setShowTransition(false);
        onStageComplete?.(previousStage);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [currentStage, previousStage, onStageComplete]);

  const getStageStatus = (stageKey: string) => {
    if (completedStages.includes(stageKey)) return 'completed';
    if (stageKey === currentStage) return 'current';
    return 'pending';
  };

  const getStageVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'current': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="space-y-4">
      {/* Stage Progress Bar */}
      <Card className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">Pipeline Progress</h3>
            <Badge variant="outline" className="text-xs">
              {currentStageIndex + 1} of {PIPELINE_STAGES.length}
            </Badge>
          </div>
          
          <Progress 
            value={(currentStageIndex / (PIPELINE_STAGES.length - 1)) * 100} 
            className="h-2"
          />
          
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Start</span>
            <span>Complete</span>
          </div>
        </div>
      </Card>

      {/* Stage Transition Animation */}
      <AnimatePresence>
        {showTransition && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="bg-card rounded-lg p-8 shadow-lg border max-w-md mx-4"
            >
              <div className="text-center space-y-4">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                >
                  <Loader2 className="h-12 w-12 mx-auto text-primary" />
                </motion.div>
                
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-foreground">
                    Moving to Next Stage
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {PIPELINE_STAGES.find(s => s.key === currentStage)?.description}
                  </p>
                </div>
                
                <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
                  <span>{previousStage}</span>
                  <ArrowRight className="h-4 w-4" />
                  <span className="font-medium text-foreground">{currentStage}</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage Timeline */}
      <Card className="p-4">
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-foreground">Pipeline Stages</h3>
          
          <div className="space-y-3">
            {PIPELINE_STAGES.map((stage, index) => {
              const status = getStageStatus(stage.key);
              const Icon = stage.icon;
              
              return (
                <motion.div
                  key={stage.key}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`flex items-center space-x-3 p-3 rounded-lg transition-all duration-300 ${
                    status === 'current' 
                      ? 'bg-primary/10 border border-primary/20' 
                      : status === 'completed'
                      ? 'bg-success/10 border border-success/20'
                      : 'bg-muted/50 border border-transparent'
                  }`}
                >
                  <div className={`relative flex-shrink-0 ${
                    status === 'current' && isTransitioning ? 'animate-pulse' : ''
                  }`}>
                    {status === 'completed' ? (
                      <CheckCircle className="h-5 w-5 text-success" />
                    ) : status === 'current' ? (
                      isTransitioning ? (
                        <Loader2 className="h-5 w-5 text-primary animate-spin" />
                      ) : (
                        <Icon className="h-5 w-5 text-primary" />
                      )
                    ) : (
                      <Icon className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-medium ${
                        status === 'current' ? 'text-primary' :
                        status === 'completed' ? 'text-success' :
                        'text-muted-foreground'
                      }`}>
                        {stage.label}
                      </p>
                      
                      <Badge variant={getStageVariant(status)} className="text-xs">
                        {status === 'completed' ? 'Done' :
                         status === 'current' ? 'Active' : 'Pending'}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-muted-foreground mt-1">
                      {stage.description}
                    </p>
                    
                    {status === 'current' && isTransitioning && (
                      <div className="mt-2">
                        <div className="flex items-center space-x-2">
                          <Progress value={progress} className="flex-1 h-1" />
                          <span className="text-xs text-muted-foreground">
                            {Math.round(progress)}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default PipelineStageTransition;