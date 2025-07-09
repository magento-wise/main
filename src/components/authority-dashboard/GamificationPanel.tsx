import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Trophy, Crown, Zap, Target, Timer, DollarSign, FileText,
  TrendingUp, Award, Sparkles, Rocket, Star
} from 'lucide-react';

interface UserStats {
  totalArticles: number;
  approvedArticles: number;
  moneySaved: number;
  timeSaved: number;
  successRate: number;
  authorityLevel: number;
  currentXP: number;
  nextLevelXP: number;
  achievements: string[];
  thisMonthCount: number;
  weeklyImprovement: number;
}

interface GamificationPanelProps {
  userName: string;
  stats: UserStats;
  onNavigate: (path: string) => void;
}

export const GamificationPanel: React.FC<GamificationPanelProps> = ({
  userName,
  stats,
  onNavigate
}) => {
  const getAuthorityLevelName = (level: number) => {
    if (level === 0) return 'GETTING STARTED';
    if (level >= 90) return 'INDUSTRY AUTHORITY';
    if (level >= 80) return 'EXPERT';
    if (level >= 70) return 'ADVANCED';
    if (level >= 60) return 'INTERMEDIATE';
    return 'BUILDING';
  };

  const getMotivationalMessage = () => {
    if (stats.totalArticles === 0) {
      return "Ready to start building your authority? Let's create your first article!";
    }
    
    const messages = [
      `Amazing Progress, ${userName}! You're on track to become an industry leader!`,
      `Your consistent effort is paying off brilliantly!`,
      `You're building real authority in your industry!`,
      `Your content strategy is working amazingly!`,
      `You're creating incredible value for your audience!`
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  };

  const articlesToNextLevel = Math.max(0, ((Math.floor(stats.authorityLevel / 10) + 1) * 10 * 5) - stats.approvedArticles);
  const timeToNextLevel = Math.ceil(articlesToNextLevel / Math.max(1, stats.thisMonthCount / 4)); // weeks

  return (
    <Card className="bg-gradient-to-r from-yellow-400/10 to-orange-500/10 backdrop-blur-md border-yellow-500/30 shadow-2xl shadow-yellow-500/20 relative overflow-hidden">
      {/* Animated background sparkles */}
      <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/5 to-orange-500/5">
        <div className="absolute top-4 right-4 animate-pulse">
          <Sparkles className="w-6 h-6 text-yellow-400" />
        </div>
        <div className="absolute top-8 right-20 animate-pulse delay-300">
          <Star className="w-4 h-4 text-orange-400" />
        </div>
        <div className="absolute top-12 right-32 animate-pulse delay-700">
          <Award className="w-5 h-5 text-yellow-300" />
        </div>
      </div>
      
      <CardContent className="p-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left: Welcome & Motivation */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold text-foreground mb-3 flex items-center gap-3">
                {stats.totalArticles > 0 ? '🎉' : '🚀'} {getMotivationalMessage().split(',')[0]}
                <Trophy className="w-10 h-10 text-yellow-400 animate-bounce" />
              </h1>
              <p className="text-xl lg:text-2xl text-yellow-100 mb-6">
                {getMotivationalMessage()}
              </p>
            </div>

            {/* Progress Section */}
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 shadow-xl">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground font-medium text-lg flex items-center gap-2">
                      <Crown className="w-6 h-6 text-yellow-400" />
                      Authority Level Progress
                    </span>
                    <span className="text-yellow-300 font-bold text-2xl">{stats.authorityLevel}/100</span>
                  </div>
                  <Progress 
                    value={stats.authorityLevel} 
                    className="h-6 bg-black/20 transition-all duration-1000 ease-out" 
                  />
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground/90">
                      📈 Based on {stats.approvedArticles} published articles
                    </span>
                    <span className="text-yellow-300 font-medium">
                      🎯 {articlesToNextLevel} articles to next level • ~{timeToNextLevel} weeks
                    </span>
                  </div>
                  
                  {/* XP Progress */}
                  <div className="mt-4 pt-4 border-t border-white/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-foreground font-medium flex items-center gap-2">
                        <Zap className="w-5 h-5 text-blue-400" />
                        XP Progress
                      </span>
                      <span className="text-blue-300 font-bold">{stats.currentXP}/{stats.nextLevelXP} XP</span>
                    </div>
                    <Progress 
                      value={(stats.currentXP / stats.nextLevelXP) * 100} 
                      className="h-3 bg-black/20" 
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Achievement Badges */}
            {stats.achievements.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-400" />
                  Recent Achievements
                </h3>
                <div className="flex flex-wrap gap-2">
                  {stats.achievements.map((achievement, index) => (
                    <Badge 
                      key={index}
                      className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 text-yellow-200 border border-yellow-500/30 px-3 py-1 text-sm"
                    >
                      🏆 {achievement}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Dynamic KPIs with Trends */}
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <Badge className="bg-yellow-500/20 text-yellow-300 text-lg px-4 py-2 border border-yellow-500/30">
                🏆 {getAuthorityLevelName(stats.authorityLevel)}
              </Badge>
            </div>
            
            {/* KPI Cards */}
            <div className="space-y-3">
              <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/30 hover:from-green-500/20 hover:to-emerald-500/20 transition-all duration-300">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-green-400" />
                      <span className="text-sm font-medium text-foreground">Articles</span>
                    </div>
                    <span className="text-2xl font-bold text-foreground">{stats.totalArticles}</span>
                  </div>
                  <p className="text-xs text-green-300 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +{stats.thisMonthCount} this month
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/30 hover:from-blue-500/20 hover:to-cyan-500/20 transition-all duration-300">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-blue-400" />
                      <span className="text-sm font-medium text-foreground">Money Saved</span>
                    </div>
                    <span className="text-2xl font-bold text-foreground">${stats.moneySaved.toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-blue-300 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +{stats.weeklyImprovement}% vs last week
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-500/10 to-violet-500/10 border-purple-500/30 hover:from-purple-500/20 hover:to-violet-500/20 transition-all duration-300">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Timer className="w-5 h-5 text-purple-400" />
                      <span className="text-sm font-medium text-foreground">Time Saved</span>
                    </div>
                    <span className="text-2xl font-bold text-foreground">{stats.timeSaved}h</span>
                  </div>
                  <p className="text-xs text-purple-300">
                    Equiv: {Math.round(stats.timeSaved / 8)} work days
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-orange-500/10 to-red-500/10 border-orange-500/30 hover:from-orange-500/20 hover:to-red-500/20 transition-all duration-300">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Target className="w-5 h-5 text-orange-400" />
                      <span className="text-sm font-medium text-foreground">Success Rate</span>
                    </div>
                    <span className="text-2xl font-bold text-foreground">{stats.successRate}%</span>
                  </div>
                  <p className="text-xs text-orange-300 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +{stats.weeklyImprovement}% improvement
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <div className="pt-4 space-y-2">
              <Button 
                onClick={() => onNavigate('/article-preview')}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium"
              >
                <Rocket className="w-4 h-4 mr-2" />
                Review Articles (+50 XP)
              </Button>
              <Button 
                onClick={() => onNavigate('/channels')}
                variant="outline"
                className="w-full border-yellow-400/50 text-yellow-300 hover:bg-yellow-500/20"
              >
                <Trophy className="w-4 h-4 mr-2" />
                Manage Channels
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};