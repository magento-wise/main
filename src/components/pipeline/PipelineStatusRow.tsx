
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  FileInput, 
  Search, 
  CheckCircle, 
  FileText, 
  Sparkles, 
  Flag 
} from 'lucide-react';

interface Article {
  id: string;
  title: string;
  status: string;
  workflow_stage: string;
  created_at: string;
  customer_id: string;
}

interface PipelineStatusRowProps {
  article: Article;
}

const PIPELINE_STAGES = [
  { key: 'input', label: 'Input', icon: FileInput, color: 'text-blue-400' },
  { key: 'analysis', label: 'Analysis', icon: Search, color: 'text-yellow-400' },
  { key: 'approval', label: 'Awaiting Review', icon: CheckCircle, color: 'text-purple-400' },
  { key: 'final_approval', label: 'Awaiting Final Approval', icon: FileText, color: 'text-orange-400' },
  { key: 'banner_approval', label: 'Awaiting Banner Approval', icon: Sparkles, color: 'text-pink-400' },
  { key: 'publishing', label: 'Publishing Queue', icon: Flag, color: 'text-indigo-400' },
  { key: 'complete', label: 'Complete', icon: CheckCircle, color: 'text-green-400' }
];

const PipelineStatusRow: React.FC<PipelineStatusRowProps> = ({ article }) => {
  const getCurrentStageIndex = (workflow_stage: string) => {
    switch (workflow_stage) {
      case 'queued_for_generation':
        return 0; // input
      case 'generating_full_article':
        return 1; // analysis/generation
      case 'awaiting_review':
        return 2; // awaiting review
      case 'awaiting_final_approval':
        return 3; // awaiting final approval
      case 'awaiting_banner_approval':
        return 4; // awaiting banner approval
      case 'publishing':
      case 'queued_for_publishing':
        return 5; // publishing queue
      case 'published':
        return 6; // complete
      default:
        return 0;
    }
  };

  const currentStageIndex = getCurrentStageIndex(article.workflow_stage);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors">
      {/* Article Info */}
      <div className="flex-1 min-w-0 mr-6">
        <h3 className="text-white font-medium text-lg truncate">
          {article.title}
        </h3>
        <p className="text-gray-400 text-sm">
          Created: {formatDate(article.created_at)}
        </p>
      </div>

      {/* Pipeline Status Icons */}
      <div className="flex items-center space-x-2">
        <TooltipProvider>
          {PIPELINE_STAGES.map((stage, index) => {
            const Icon = stage.icon;
            const isCompleted = index <= currentStageIndex;
            const isCurrent = index === currentStageIndex;
            
            return (
              <React.Fragment key={stage.key}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className={`
                      relative p-2 rounded-full transition-all duration-300
                      ${isCompleted 
                        ? `${stage.color} bg-white/10 border border-current` 
                        : 'text-gray-500 bg-gray-800/50 border border-gray-600'
                      }
                      ${isCurrent ? 'ring-2 ring-white/30 animate-pulse' : ''}
                    `}>
                      <Icon className="w-4 h-4" />
                      {isCompleted && (
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white/20" />
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="font-medium">{stage.label}</p>
                    <p className="text-xs text-gray-300">
                      {isCompleted ? 'Completed' : 'Pending'}
                    </p>
                  </TooltipContent>
                </Tooltip>
                
                {/* Arrow between stages */}
                {index < PIPELINE_STAGES.length - 1 && (
                  <div className={`
                    w-6 h-0.5 transition-colors duration-300
                    ${index < currentStageIndex ? 'bg-green-400' : 'bg-gray-600'}
                  `} />
                )}
              </React.Fragment>
            );
          })}
        </TooltipProvider>
      </div>

      {/* Current Status Badge */}
      <div className="ml-6">
        <Badge 
          variant="outline" 
          className={`
            ${currentStageIndex === 0 ? 'border-blue-400 text-blue-400' : ''}
            ${currentStageIndex === 1 ? 'border-yellow-400 text-yellow-400' : ''}
            ${currentStageIndex === 2 ? 'border-purple-400 text-purple-400' : ''}
            ${currentStageIndex === 3 ? 'border-orange-400 text-orange-400' : ''}
            ${currentStageIndex === 4 ? 'border-pink-400 text-pink-400' : ''}
            ${currentStageIndex === 5 ? 'border-indigo-400 text-indigo-400' : ''}
            ${currentStageIndex === 6 ? 'border-green-400 text-green-400' : ''}
          `}
        >
          {PIPELINE_STAGES[currentStageIndex].label}
        </Badge>
      </div>
    </div>
  );
};

export default PipelineStatusRow;
