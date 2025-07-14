import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import ArticleApprovalActions from './ArticleApprovalActions';
import { 
  Clock, 
  CheckCircle, 
  Image, 
  Zap, 
  Sparkles,
  ExternalLink 
} from 'lucide-react';

interface ArticleWorkflowCardProps {
  article: any;
  userId: string;
  onUpdate?: () => void;
}

const ArticleWorkflowCard: React.FC<ArticleWorkflowCardProps> = ({ 
  article, 
  userId, 
  onUpdate 
}) => {
  const getStageIcon = (stage: string) => {
    switch (stage) {
      case 'awaiting_final_approval':
        return <CheckCircle className="w-4 h-4 text-purple-400" />;
      case 'generating_banner':
        return <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />;
      case 'awaiting_banner_approval':
        return <Image className="w-4 h-4 text-pink-400" />;
      case 'publishing':
        return <Zap className="w-4 h-4 text-indigo-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getProgressPercentage = (stage: string) => {
    switch (stage) {
      case 'awaiting_final_approval': return 60;
      case 'generating_banner': return 75;
      case 'awaiting_banner_approval': return 85;
      case 'publishing': return 95;
      case 'published': return 100;
      default: return 0;
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString();
  };

  const progress = getProgressPercentage(article.workflow_stage);

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300">
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-white font-semibold text-lg mb-2 line-clamp-2">
                {article.title}
              </h3>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                {getStageIcon(article.workflow_stage)}
                <span>{article.channel_name || 'Unknown Channel'}</span>
                <span>•</span>
                <span>{formatDate(article.created_at)}</span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Progress</span>
              <span className="text-white">{progress}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Article Details */}
          <div className="space-y-2 text-sm">
            {article.video_id && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Video:</span>
                <a 
                  href={`https://youtube.com/watch?v=${article.video_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 flex items-center"
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Watch Source
                </a>
              </div>
            )}
            
            {article.full_article_generated_at && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Generated:</span>
                <span className="text-white">{formatDate(article.full_article_generated_at)}</span>
              </div>
            )}
            
            {article.final_approval_at && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Approved:</span>
                <span className="text-green-400">{formatDate(article.final_approval_at)}</span>
              </div>
            )}
          </div>

          {/* Workflow Actions */}
          <div className="border-t border-white/10 pt-4">
            <ArticleApprovalActions
              article={article}
              userId={userId}
              onUpdate={onUpdate}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ArticleWorkflowCard;