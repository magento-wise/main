import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  FileText, 
  Eye, 
  TrendingUp, 
  Users, 
  Calendar,
  ExternalLink,
  Play,
  Settings,
  Target,
  BarChart3,
  ArrowRight,
  Clock,
  CheckCircle,
  Zap,
  Star,
  Award,
  Activity,
  Trophy,
  Flame,
  DollarSign,
  Timer,
  Crown,
  TrendingDown,
  Sparkles,
  Heart,
  ThumbsUp,
  Rocket
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface DashboardStats {
  totalArticles: number;
  monthlyViews: number;
  successRate: number;
  timeSaved: number;
  publishingStreak: number;
  moneySaved: number;
  articlesThisMonth: number;
  keywordsRanking: number;
}

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalArticles: 0,
    monthlyViews: 0,
    successRate: 0,
    timeSaved: 0,
    publishingStreak: 47,
    moneySaved: 4500,
    articlesThisMonth: 22,
    keywordsRanking: 23
  });
  const [customerId, setCustomerId] = useState<string>('');
  const [authorityLevel, setAuthorityLevel] = useState(87);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const getUserData = async () => {
      if (user) {
        // Get customer ID and basic stats
        const { data: customer } = await supabase
          .from('customers')
          .select('id, full_name')
          .eq('user_id', user.id)
          .single();
        
        if (customer) {
          setCustomerId(customer.id);
          setUserName(customer.full_name || user.email?.split('@')[0] || 'User');
          
          // Get real article stats
          const { data: articles } = await supabase
            .from('articles')
            .select('status, created_at, published_at')
            .eq('customer_id', customer.id);
          
          if (articles) {
            const published = articles.filter(a => a.status === 'published');
            const thisMonth = articles.filter(a => 
              new Date(a.created_at).getMonth() === new Date().getMonth()
            );
            
            setStats({
              totalArticles: articles.length,
              monthlyViews: 12847, // Mock data
              successRate: articles.length > 0 ? Math.round((published.length / articles.length) * 100) : 0,
              timeSaved: Math.round(articles.length * 2.5), // 2.5 hours per article
              publishingStreak: 47, // Mock data
              moneySaved: published.length * 25, // $25 per article saved
              articlesThisMonth: thisMonth.length,
              keywordsRanking: Math.min(published.length, 50) // Mock calculation
            });
          }
        }
      }
    };
    
    getUserData();
  }, [user]);

  const getAuthorityLevelName = (level: number) => {
    if (level >= 90) return 'INDUSTRY AUTHORITY';
    if (level >= 80) return 'EXPERT';
    if (level >= 70) return 'ADVANCED';
    if (level >= 60) return 'INTERMEDIATE';
    return 'BUILDING';
  };

  const getMotivationalMessage = () => {
    const messages = [
      "You're building real authority in your industry!",
      "Your consistent effort is paying off brilliantly!",
      "You're on track to become an industry leader!",
      "Your content strategy is working amazingly!",
      "You're creating incredible value for your audience!"
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Achievement Celebration Hero Section */}
        <Card className="bg-gradient-to-r from-yellow-400/20 to-orange-500/20 backdrop-blur-md border-yellow-500/30 shadow-2xl shadow-yellow-500/20">
          <CardContent className="p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
                  🎉 Amazing Progress, {userName}!
                  <Trophy className="w-8 h-8 text-yellow-400 animate-pulse" />
                </h1>
                <p className="text-xl text-yellow-100">{getMotivationalMessage()}</p>
              </div>
              <div className="text-right">
                <Badge className="bg-yellow-500/20 text-yellow-300 text-lg px-4 py-2 mb-2">
                  🏆 {getAuthorityLevelName(authorityLevel)}
                </Badge>
                <p className="text-yellow-200">Level {authorityLevel}/100</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Authority Level Progress</span>
                <span className="text-yellow-300 font-bold">{authorityLevel}/100</span>
              </div>
              <Progress value={authorityLevel} className="h-4 bg-black/20" />
              <div className="flex justify-between text-sm">
                <span className="text-yellow-200">🚀 This Month: +15 points (Your best month yet!)</span>
                <span className="text-yellow-200">🎯 Next Goal: Only {100 - authorityLevel} points to Industry Authority!</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dopamine-Triggering Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-green-500/10 backdrop-blur-md border-green-500/30 hover:bg-green-500/20 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Articles Published</CardTitle>
              <FileText className="h-6 w-6 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-400">{stats.totalArticles}</div>
              <p className="text-xs text-green-200 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                +{stats.articlesThisMonth} this month
              </p>
            </CardContent>
          </Card>

          <Card className="bg-blue-500/10 backdrop-blur-md border-blue-500/30 hover:bg-blue-500/20 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Money Saved</CardTitle>
              <DollarSign className="h-6 w-6 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-400">${stats.moneySaved.toLocaleString()}</div>
              <p className="text-xs text-blue-200">vs hiring writers</p>
            </CardContent>
          </Card>

          <Card className="bg-purple-500/10 backdrop-blur-md border-purple-500/30 hover:bg-purple-500/20 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Hours Saved</CardTitle>
              <Timer className="h-6 w-6 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-400">{stats.timeSaved}h</div>
              <p className="text-xs text-purple-200">This month</p>
            </CardContent>
          </Card>

          <Card className="bg-yellow-500/10 backdrop-blur-md border-yellow-500/30 hover:bg-yellow-500/20 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Success Rate</CardTitle>
              <Target className="h-6 w-6 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-400">{stats.successRate}%</div>
              <p className="text-xs text-yellow-200 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                +12% improvement
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Streak & Momentum Section */}
        <Card className="bg-gradient-to-r from-red-500/20 to-orange-500/20 backdrop-blur-md border-red-500/30 shadow-2xl shadow-red-500/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                  <Flame className="w-6 h-6 text-red-400 animate-pulse" />
                  You're On Fire! Keep The Momentum Going
                </h2>
                <div className="space-y-2">
                  <p className="text-xl text-red-200 font-bold">
                    🔥 {stats.publishingStreak}-Day Publishing Streak 🔥🔥🔥
                  </p>
                  <p className="text-red-200">📈 This is your LONGEST streak ever!</p>
                  <p className="text-red-200">🎯 Publish 1 more article today to reach {stats.publishingStreak + 1} days!</p>
                </div>
              </div>
              <div className="text-center">
                <Button 
                  onClick={() => navigate('/content-studio')}
                  className="bg-red-500 hover:bg-red-600 text-white text-lg px-8 py-4 shadow-2xl shadow-red-500/30"
                >
                  <Rocket className="w-5 h-5 mr-2" />
                  Publish Now - Keep The Streak Alive!
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ROI & Time Savings Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-green-500/10 backdrop-blur-md border-green-500/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-400" />
                Money & Time You've Saved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-white">This Month:</span>
                  <span className="text-2xl font-bold text-green-400">${stats.moneySaved.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white">This Year:</span>
                  <span className="text-2xl font-bold text-green-400">${(stats.moneySaved * 12).toLocaleString()}</span>
                </div>
                <div className="bg-green-500/20 p-4 rounded-lg">
                  <p className="text-green-200 text-sm">💡 ROI Calculator: Every $1 spent = $23 in value</p>
                  <p className="text-green-300 font-bold">That's 2,300% return on investment!</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-blue-500/10 backdrop-blur-md border-blue-500/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-blue-400" />
                Your Industry Standing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge className="bg-yellow-500/20 text-yellow-300">🥇 Top 5%</Badge>
                  <span className="text-white">in B2B Marketing Authority</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-500/20 text-green-300">📈 94%</Badge>
                  <span className="text-white">Outperforming competitors</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-purple-500/20 text-purple-300">🎯 340%</Badge>
                  <span className="text-white">Above industry avg shares</span>
                </div>
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <p className="text-blue-200 text-sm italic">
                    💬 "{userName}'s content is always top-notch" - Recent LinkedIn comment
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Today's Wins & Opportunities */}
        <Card className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-md border-purple-500/30 shadow-2xl shadow-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-purple-400" />
              Today's Opportunities to Grow Your Authority
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                    <span className="text-purple-300 font-bold">3</span>
                  </div>
                  <span className="text-white">New trending videos found in your niche</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                    <span className="text-yellow-300 font-bold">29</span>
                  </div>
                  <span className="text-white">Article previews ready for your review</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                    <span className="text-green-300 font-bold">5</span>
                  </div>
                  <span className="text-white">Articles needed to hit your weekly goal</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                    <span className="text-blue-300 font-bold">2</span>
                  </div>
                  <span className="text-white">High-performing articles ready to republish</span>
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <Button 
                  onClick={() => navigate('/content-studio')}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-xl px-8 py-6 shadow-2xl shadow-purple-500/30 mb-4"
                >
                  <Zap className="w-5 h-5 mr-2" />
                  Start Your Day Strong - Generate Articles Now!
                </Button>
                <Button 
                  onClick={() => navigate('/article-preview')}
                  variant="outline" 
                  className="border-purple-400/50 text-purple-300 hover:bg-purple-500/20 py-3"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Review Pending Articles
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button 
            onClick={() => navigate('/strategy')}
            className="bg-blue-600 hover:bg-blue-700 text-white py-6"
          >
            <Target className="w-5 h-5 mr-2" />
            Update Strategy
          </Button>
          <Button 
            onClick={() => navigate('/channels')}
            className="bg-green-600 hover:bg-green-700 text-white py-6"
          >
            <Users className="w-5 h-5 mr-2" />
            Manage Channels
          </Button>
          <Button 
            onClick={() => navigate('/settings')}
            className="bg-purple-600 hover:bg-purple-700 text-white py-6"
          >
            <Settings className="w-5 h-5 mr-2" />
            Account Settings
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;