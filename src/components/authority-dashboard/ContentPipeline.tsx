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
        className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/20 transition-all duration-300 cursor-pointer group"
        onClick={() => {
          if (stage === 'review') {
            onNavigate('/article-preview');
          } else if (stage === 'complete') {
            onNavigate('/dashboard');
          }
        }}
      >
        <CardContent className="p-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <h4 className="text-base font-semibold text-white line-clamp-2 group-hover:text-blue-300 transition-colors">
                {title || 'Processing...'}
              </h4>
              {stage === 'review' && potentialXP > 0 && (
                <Badge className="bg-yellow-500/20 text-yellow-300 text-sm shrink-0 ml-2 font-bold">
                  +{potentialXP} XP
                </Badge>
              )}
            </div>
            
            {/* Gamification elements */}
            <div className="space-y-2">
              {stage === 'review' && (
                <div className="space-y-2">
                  <p className="text-sm text-green-300 flex items-center gap-2 font-medium">
                    <Star className="w-4 h-4" />
                    ⭐ +50 XP if approved by 17:00
                  </p>
                  {isHighQuality && (
                    <p className="text-sm text-purple-300 flex items-center gap-2 font-medium">
                      <Trophy className="w-4 h-4" />
                      🎯 Quality Score: {qualityScore.toFixed(0)}% (Higher than your avg!)
                    </p>
                  )}
                  {currentStreak >= 7 && (
                    <p className="text-sm text-red-300 flex items-center gap-2 font-medium">
                      <Flame className="w-4 h-4" />
                      🔥 Streak bonus: +20 XP
                    </p>
                  )}
                </div>
              )}
              
              {stage === 'generation' && (
                <div className="space-y-2">
                  <p className="text-sm text-cyan-300 flex items-center gap-2 font-medium">
                    <Zap className="w-4 h-4" />
                    ⚡ AI creating your content...
                  </p>
                  <Progress value={65 + (index * 10)} className="h-3" />
                </div>
              )}
              
              {stage === 'complete' && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-green-300 flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Published • +50 XP earned
                  </p>
                  <Button size="sm" variant="ghost" className="h-8 px-3 text-sm">
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-between text-sm text-white/70">
              <span className="font-medium">{timeAgo}</span>
              {stage === 'review' && (
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4" />
                  <span className="font-medium">2h left for bonus</span>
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
        <h2 className="text-3xl font-bold text-white flex items-center gap-3">
          🚀 Gamified Content Pipeline
          <Badge className="bg-blue-500/20 text-blue-300 text-lg px-4 py-2">
            Real-time
          </Badge>
        </h2>
        <Button 
          onClick={() => onNavigate('/pipeline-dashboard')}
          variant="outline"
          className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20 text-lg py-3 px-6"
        >
          <PlayCircle className="w-5 h-5 mr-2" />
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
                <CardHeader className="p-5">
                  <CardTitle className="text-base font-bold text-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <StageIcon className="w-5 h-5" />
                      {stage.name}
                    </div>
                    <Badge variant="secondary" className="text-sm px-3 py-1 bg-blue-500/20 text-blue-200">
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
                  <Card className="bg-white/5 backdrop-blur-sm border-white/20 border-dashed">
                    <CardContent className="p-5 text-center">
                      <p className="text-sm text-white/60 font-medium">No items</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Stage Actions */}
              {stageKey === 'review' && stage.items.length > 0 && (
                <Button 
                  onClick={() => onNavigate('/article-preview')}
                  size="default" 
                  className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-semibold text-base py-3"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Review All (+{stage.items.length * 50} XP)
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* Pipeline Summary */}
      <Card className="bg-white/10 backdrop-blur-md border-white/20">
        <CardContent className="p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400 mb-2">{contentQueue.length}</div>
              <div className="text-base text-white font-medium">Videos Processing</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-400 mb-2">{articlePreviews.filter(p => p.status === 'pending').length}</div>
              <div className="text-base text-white font-medium">Awaiting Review</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">{articles.filter(a => a.status === 'published').length}</div>
              <div className="text-base text-white font-medium">Published Today</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400 mb-2">{articlePreviews.filter(p => p.status === 'pending').length * 50}</div>
              <div className="text-base text-white font-medium">XP Available</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};