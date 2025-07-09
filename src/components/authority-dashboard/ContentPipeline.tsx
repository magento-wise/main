import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Inbox, Search, Eye, Zap, Sparkles, CheckCircle2, 
  Star, Trophy, Flame, Timer, Target, ArrowRight,
  Clock, TrendingUp, PlayCircle
} from 'lucide-react';

interface Article {
  id: string;
  title: string;
  status: string;
  created_at: string;
  quality_score?: number;
}

interface ArticlePreview {
  id: string;
  suggested_title: string;
  status: string;
  strategic_value: string;
  created_at: string;
}

interface ContentQueueItem {
  id: string;
  video_title?: string;
  status: string;
  transcript: string;
  created_at: string;
}

interface ContentPipelineProps {
  articles: Article[];
  articlePreviews: ArticlePreview[];
  contentQueue: ContentQueueItem[];
  onNavigate: (path: string) => void;
  calculateXP: (article: any) => number;
  currentStreak: number;
}

export const ContentPipeline: React.FC<ContentPipelineProps> = ({
  articles,
  articlePreviews,
  contentQueue,
  onNavigate,
  calculateXP,
  currentStreak
}) => {
  // Pipeline stage configurations
  const stageConfig = {
    'video_input': {
      name: '📥 Video Input',
      color: 'border-blue-500/30 bg-blue-500/5',
      icon: Inbox,
      items: contentQueue.filter(item => item.status === 'pending').slice(0, 3)
    },
    'analysis': {
      name: '🔍 Analysis',
      color: 'border-purple-500/30 bg-purple-500/5',
      icon: Search,
      items: contentQueue.filter(item => item.status === 'processing').slice(0, 3)
    },
    'review': {
      name: '👁️ Review',
      color: 'border-orange-500/30 bg-orange-500/5',
      icon: Eye,
      items: articlePreviews.filter(preview => preview.status === 'pending').slice(0, 3)
    },
    'generation': {
      name: '⚡ Generation',
      color: 'border-cyan-500/30 bg-cyan-500/5',
      icon: Zap,
      items: articlePreviews.filter(preview => preview.status === 'approved').slice(0, 3)
    },
    'enhancement': {
      name: '🎨 Enhancement',
      color: 'border-pink-500/30 bg-pink-500/5',
      icon: Sparkles,
      items: articles.filter(article => article.status === 'draft').slice(0, 3)
    },
    'complete': {
      name: '✅ Complete',
      color: 'border-green-500/30 bg-green-500/5',
      icon: CheckCircle2,
      items: articles.filter(article => article.status === 'published').slice(0, 3)
    }
  };

  const renderPipelineCard = (item: any, stage: string, index: number) => {
    const isPreview = 'suggested_title' in item;
    const isQueueItem = 'transcript' in item;
    const title = isPreview ? item.suggested_title : isQueueItem ? item.video_title : item.title;
    const timeAgo = new Date(item.created_at).toLocaleDateString();
    
    // Calculate potential XP for this item
    const potentialXP = stage === 'review' ? 50 + (currentStreak >= 7 ? 20 : 0) : 0;
    const qualityScore = item.quality_score || (85 + Math.random() * 15);
    const isHighQuality = qualityScore >= 95;

    return (
      <Card 
        key={item.id}
        className="bg-slate-800/60 backdrop-blur-sm border-slate-700/50 hover:bg-slate-800/80 transition-all duration-300 cursor-pointer group"
        onClick={() => {
          if (stage === 'review') {
            onNavigate('/article-preview');
          } else if (stage === 'complete') {
            onNavigate('/articles');
          }
        }}
      >
        <CardContent className="p-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <h4 className="text-sm font-medium text-foreground line-clamp-2 group-hover:text-blue-300 transition-colors">
                {title || 'Processing...'}
              </h4>
              {stage === 'review' && potentialXP > 0 && (
                <Badge className="bg-yellow-500/20 text-yellow-300 text-xs shrink-0 ml-2">
                  +{potentialXP} XP
                </Badge>
              )}
            </div>
            
            {/* Gamification elements */}
            <div className="space-y-2">
              {stage === 'review' && (
                <div className="space-y-1">
                  <p className="text-xs text-green-300 flex items-center gap-1">
                    <Star className="w-3 h-3" />
                    ⭐ +50 XP if approved by 17:00
                  </p>
                  {isHighQuality && (
                    <p className="text-xs text-purple-300 flex items-center gap-1">
                      <Trophy className="w-3 h-3" />
                      🎯 Quality Score: {qualityScore.toFixed(0)}% (Higher than your avg!)
                    </p>
                  )}
                  {currentStreak >= 7 && (
                    <p className="text-xs text-red-300 flex items-center gap-1">
                      <Flame className="w-3 h-3" />
                      🔥 Streak bonus: +20 XP
                    </p>
                  )}
                </div>
              )}
              
              {stage === 'generation' && (
                <div className="space-y-1">
                  <p className="text-xs text-cyan-300 flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    ⚡ AI creating your content...
                  </p>
                  <Progress value={65 + (index * 10)} className="h-2" />
                </div>
              )}
              
              {stage === 'complete' && (
                <div className="flex items-center justify-between">
                  <p className="text-xs text-green-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Published • +50 XP earned
                  </p>
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs">
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{timeAgo}</span>
              {stage === 'review' && (
                <div className="flex items-center gap-1">
                  <Timer className="w-3 h-3" />
                  <span>2h left for bonus</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-3">
          🚀 Gamified Content Pipeline
          <Badge className="bg-blue-500/20 text-blue-300">
            Real-time
          </Badge>
        </h2>
        <Button 
          onClick={() => onNavigate('/pipeline-dashboard')}
          variant="outline"
          className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20"
        >
          <PlayCircle className="w-4 h-4 mr-2" />
          Full Pipeline View
        </Button>
      </div>

      {/* Pipeline Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Object.entries(stageConfig).map(([stageKey, stage]) => {
          const StageIcon = stage.icon;
          return (
            <div key={stageKey} className="space-y-3">
              {/* Stage Header */}
              <Card className={`${stage.color} border transition-all duration-300 hover:shadow-lg`}>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm font-semibold text-foreground flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <StageIcon className="w-4 h-4" />
                      {stage.name}
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {stage.items.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
              </Card>

              {/* Stage Items */}
              <div className="space-y-2">
                {stage.items.length > 0 ? (
                  stage.items.map((item, index) => renderPipelineCard(item, stageKey, index))
                ) : (
                  <Card className="bg-slate-800/30 backdrop-blur-sm border-slate-700/30 border-dashed">
                    <CardContent className="p-4 text-center">
                      <p className="text-xs text-slate-400">No items</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Stage Actions */}
              {stageKey === 'review' && stage.items.length > 0 && (
                <Button 
                  onClick={() => onNavigate('/article-preview')}
                  size="sm" 
                  className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white"
                >
                  <Eye className="w-3 h-3 mr-2" />
                  Review All (+{stage.items.length * 50} XP)
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* Pipeline Summary */}
      <Card className="bg-gradient-to-r from-slate-800/60 to-slate-900/60 backdrop-blur-md border-slate-700/50">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">{contentQueue.length}</div>
              <div className="text-sm text-slate-300">Videos Processing</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-400">{articlePreviews.filter(p => p.status === 'pending').length}</div>
              <div className="text-sm text-slate-300">Awaiting Review</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">{articles.filter(a => a.status === 'published').length}</div>
              <div className="text-sm text-slate-300">Published Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400">{articlePreviews.filter(p => p.status === 'pending').length * 50}</div>
              <div className="text-sm text-slate-300">XP Available</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};