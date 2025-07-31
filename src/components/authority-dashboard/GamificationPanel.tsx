import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Trophy, Crown, Zap, Target, Timer, DollarSign, FileText,
  TrendingUp, Award, Sparkles, Rocket, Star, PartyPopper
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
    <Card className="bg-white/10 backdrop-blur-md border-white/20 relative overflow-hidden">
      {/* Animated background sparkles */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5">
        <div className="absolute top-4 right-4 animate-pulse">
          <Sparkles className="w-6 h-6 text-blue-400" />
        </div>
        <div className="absolute top-8 right-20 animate-pulse delay-300">
          <Star className="w-4 h-4 text-purple-400" />
        </div>
        <div className="absolute top-12 right-32 animate-pulse delay-700">
          <Award className="w-5 h-5 text-blue-300" />
        </div>
      </div>
      
      <CardContent className="p-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left: Welcome & Motivation */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4 flex items-center gap-3">
                {stats.totalArticles > 0 ? <PartyPopper className="h-4 w-4 inline mr-1" /> : <Rocket className="h-4 w-4 inline mr-1" />} {getMotivationalMessage().split(',')[0]}
                <Trophy className="w-12 h-12 text-blue-400 animate-bounce" />
              </h1>
              <p className="text-xl lg:text-2xl text-blue-100 mb-6 leading-relaxed">
                {getMotivationalMessage()}
              </p>
            </div>

            {/* Progress Section */}
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 shadow-xl">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold text-xl flex items-center gap-2">
                      <Crown className="w-7 h-7 text-blue-400" />
                      Authority Level Progress
                    </span>
                    <span className="text-blue-300 font-bold text-3xl">{stats.authorityLevel}/100</span>
                  </div>
                  <Progress 
                    value={stats.authorityLevel} 
                    className="h-8 bg-black/20 transition-all duration-1000 ease-out" 
                  />
                  <div className="flex justify-between text-base">
                    <span className="text-white/90 font-medium">
                      📈 Based on {stats.approvedArticles} published articles
                    </span>
                    <span className="text-blue-300 font-semibold">
                                             <Target className="h-4 w-4 inline mr-1" /> {articlesToNextLevel} articles to next level • ~{timeToNextLevel} weeks
                    </span>
                  </div>
                  
                  {/* XP Progress */}
                  <div className="mt-4 pt-4 border-t border-white/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-white font-semibold text-lg flex items-center gap-2">
                        <Zap className="w-6 h-6 text-purple-400" />
                        XP Progress
                      </span>
                      <span className="text-purple-300 font-bold text-xl">{stats.currentXP}/{stats.nextLevelXP} XP</span>
                    </div>
                    <Progress 
                      value={(stats.currentXP / stats.nextLevelXP) * 100} 
                      className="h-5 bg-black/20" 
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Achievement Badges */}
            {stats.achievements.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Award className="w-6 h-6 text-blue-400" />
                  Recent Achievements
                </h3>
                <div className="flex flex-wrap gap-3">
                  {stats.achievements.map((achievement, index) => (
                    <Badge 
                      key={index}
                      className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-blue-200 border border-blue-500/30 px-4 py-2 text-base font-medium"
                    >
                                             <Trophy className="h-4 w-4 inline mr-1" /> {achievement}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Dynamic KPIs with Trends */}
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-6">
              <Badge className="bg-blue-500/20 text-blue-200 text-xl px-6 py-3 border border-blue-500/30 font-bold">
                🏆 {getAuthorityLevelName(stats.authorityLevel)}
              </Badge>
            </div>
            
            {/* KPI Cards */}
            <div className="space-y-4">
              <Card className="bg-white/10 border-white/20 hover:bg-white/20 transition-all duration-300">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <FileText className="w-6 h-6 text-green-400" />
                      <span className="text-base font-semibold text-white">Articles</span>
                    </div>
                    <span className="text-3xl font-bold text-white">{stats.totalArticles}</span>
                  </div>
                  <p className="text-sm text-green-300 flex items-center gap-1 font-medium">
                    <TrendingUp className="w-4 h-4" />
                    +{stats.thisMonthCount} this month
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 border-white/20 hover:bg-white/20 transition-all duration-300">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <DollarSign className="w-6 h-6 text-blue-400" />
                      <span className="text-base font-semibold text-white">Money Saved</span>
                    </div>
                    <span className="text-3xl font-bold text-white">${stats.moneySaved.toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-blue-300 flex items-center gap-1 font-medium">
                    <TrendingUp className="w-4 h-4" />
                    +{stats.weeklyImprovement}% vs last week
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 border-white/20 hover:bg-white/20 transition-all duration-300">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Timer className="w-6 h-6 text-purple-400" />
                      <span className="text-base font-semibold text-white">Time Saved</span>
                    </div>
                    <span className="text-3xl font-bold text-white">{stats.timeSaved}h</span>
                  </div>
                  <p className="text-sm text-purple-300 font-medium">
                    Equiv: {Math.round(stats.timeSaved / 8)} work days
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/10 border-white/20 hover:bg-white/20 transition-all duration-300">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Target className="w-6 h-6 text-orange-400" />
                      <span className="text-base font-semibold text-white">Success Rate</span>
                    </div>
                    <span className="text-3xl font-bold text-white">{stats.successRate}%</span>
                  </div>
                  <p className="text-sm text-orange-300 flex items-center gap-1 font-medium">
                    <TrendingUp className="w-4 h-4" />
                    +{stats.weeklyImprovement}% improvement
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <div className="pt-6 space-y-3">
              <Button 
                onClick={() => onNavigate('/dashboard')}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold text-lg py-3"
              >
                <Rocket className="w-5 h-5 mr-2" />
                Review Articles (+50 XP)
              </Button>
              <Button 
                onClick={() => onNavigate('/channels')}
                variant="outline"
                className="w-full border-blue-400/50 text-blue-300 hover:bg-blue-500/20 font-semibold text-lg py-3"
              >
                <Trophy className="w-5 h-5 mr-2" />
                Manage Channels
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};