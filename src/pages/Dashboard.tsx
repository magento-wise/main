import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  FileText, 
  Eye, 
  TrendingUp, 
  Users, 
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
  Rocket,
  Lightbulb,
  MessageSquare
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { HeaderRegenerateBanner } from '@/components/header/HeaderRegenerateBanner';
import MonitoringStrip from '@/components/dashboard/MonitoringStrip';
import { PublishingTest } from '@/components/admin/queue/PublishingTest';
import { SimplePublishTest } from '@/components/SimplePublishTest';
import { NewSuggestionsDiagnostic } from '@/components/debug/NewSuggestionsDiagnostic';
import { YouTubeKeyManager } from '@/components/debug/YouTubeKeyManager';
import { FixOwnerAccess } from '@/components/debug/FixOwnerAccess';
import { DirectOwnerAccessFix } from '@/components/debug/DirectOwnerAccessFix';
import { ManualArticleGenerator } from '@/components/debug/ManualArticleGenerator';
import RLSToggle from '@/components/debug/RLSToggle';
import SimpleTestComponent from '@/components/debug/SimpleTestComponent';
import UsageSummary from '@/components/customer/UsageSummary';
import UpgradeBanner from '@/components/customer/UpgradeBanner';
import ScanCountdown from '@/components/customer/ScanCountdown';
import UnifiedDataBanner from '@/components/UnifiedDataBanner';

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
  const { isOwner } = useOwnerAccess();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalArticles: 0,
    monthlyViews: 0,
    successRate: 0,
    timeSaved: 0,
    publishingStreak: 0,
    moneySaved: 0,
    articlesThisMonth: 0,
    keywordsRanking: 0
  });
  const [customerId, setCustomerId] = useState<string>('');
  const [authorityLevel, setAuthorityLevel] = useState(0);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(true);

  useEffect(() => {
    const getUserData = async () => {
      if (user) {
        setLoading(true);
        try {
          // Get customer ID and basic stats
          const { data: customer } = await supabase
            .from('customers')
            .select('id, full_name, strategy_settings')
            .eq('user_id', user.id)
            .single();
          
          if (customer) {
            setCustomerId(customer.id);
            setUserName(customer.full_name || user.email?.split('@')[0] || 'User');
            
            // Check if user has completed setup (YouTube channels OR strategy OR articles/previews)
            const [
              { data: articles },
              { data: publishedArticles },
              { data: youtubeChannels },
              { data: articlePreviews }
            ] = await Promise.all([
              supabase
                .from('articles')
                .select('status, created_at, published_at')
                .eq('user_id', customer.user_id),
              supabase
                .from('articles')
                .select('published_at')
                .eq('user_id', customer.user_id)
                .eq('status', 'published')
                .order('published_at', { ascending: false }),
              supabase
                .from('youtube_channels')
                .select('id')
                .eq('user_id', customer.user_id),
              supabase
                .from('article_previews')
                .select('id')
                .eq('user_id', user.id)
            ]);

            // User has completed setup if they have:
            // - Articles (any status) OR
            // - YouTube channels connected OR  
            // - Article previews OR
            // - Strategy settings configured
            const hasArticles = articles && articles.length > 0;
            const hasYouTubeChannels = youtubeChannels && youtubeChannels.length > 0;
            const hasPreviews = articlePreviews && articlePreviews.length > 0;
            const hasStrategy = customer.strategy_settings && Object.keys(customer.strategy_settings).length > 0;
            
            const setupComplete = hasArticles || hasYouTubeChannels || hasPreviews || hasStrategy;
            
            if (setupComplete) {
              const published = articles.filter(a => a.status === 'published');
              const thisMonth = articles.filter(a => 
                new Date(a.created_at).getMonth() === new Date().getMonth()
              );
              
              // Calculate actual authority level based on published articles
              const authorityScore = Math.min(Math.round((published.length / 10) * 100), 100);
              
              setStats({
                totalArticles: articles.length,
                monthlyViews: 0, // Remove mock data
                successRate: Math.round((published.length / articles.length) * 100),
                timeSaved: Math.round(articles.length * 2.5), // 2.5 hours per article
                publishingStreak: 0, // Remove mock data
                moneySaved: published.length * 25, // $25 per article saved
                articlesThisMonth: thisMonth.length,
                keywordsRanking: 0 // Remove mock data
              });
              
              setAuthorityLevel(authorityScore);
              setHasData(true);
            } else {
              // No articles exist - show empty state
              setHasData(false);
            }
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
          setHasData(false);
        } finally {
          setLoading(false);
        }
      }
    };
    
    getUserData();
  }, [user]);

  const getAuthorityLevelName = (level: number) => {
    if (level === 0) return 'GETTING STARTED';
    if (level >= 90) return 'INDUSTRY AUTHORITY';
    if (level >= 80) return 'EXPERT';
    if (level >= 70) return 'ADVANCED';
    if (level >= 60) return 'INTERMEDIATE';
    return 'BUILDING';
  };

  const getMotivationalMessage = () => {
    if (!hasData) {
      return "Ready to start building your authority? Let's create your first article!";
    }
    
    const messages = [
      "You're building real authority in your industry!",
      "Your consistent effort is paying off brilliantly!",
      "You're on track to become an industry leader!",
      "Your content strategy is working amazingly!",
      "You're creating incredible value for your audience!"
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6 flex items-center justify-center min-h-[calc(100vh-2rem)]">
        <div className="text-foreground text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-foreground mx-auto mb-4"></div>
          <p className="text-xl">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6 min-h-[calc(100vh-2rem)]">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Welcome Section for New Users */}
          <Card className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-md border-blue-500/30 shadow-2xl shadow-blue-500/20">
            <CardContent className="p-8 text-center">
              <div className="space-y-4">
                <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Rocket className="w-8 h-8 text-blue-400" />
                </div>
                <h1 className="text-4xl font-bold text-foreground mb-4">
                  Welcome to AuthorityRank, {userName}!
                </h1>
                <p className="text-xl text-blue-100 mb-6">
                  Ready to start building your authority? Let's create your first article!
                </p>
                <div className="space-y-4">
                  <p className="text-blue-200">
                    Your authority journey starts here. Connect your YouTube channels and let's begin!
                  </p>
                   <div className="flex flex-col sm:flex-row gap-4 justify-center">
                     <HeaderRegenerateBanner onRegenerate={() => window.location.reload()} />
                     <Button 
                       onClick={() => navigate('/channels')}
                       className="bg-blue-600 hover:bg-blue-700 text-white text-lg px-8 py-4"
                     >
                       <Users className="w-5 h-5 mr-2" />
                       Connect YouTube Channels
                     </Button>
                     <Button 
                       onClick={() => navigate('/strategy')}
                       variant="outline"
                       className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20 text-lg px-8 py-4"
                     >
                       <Target className="w-5 h-5 mr-2" />
                       Set Up Content Strategy
                     </Button>
                   </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Getting Started Steps */}
          <Card className="bg-slate-800/90 backdrop-blur-md border-slate-700/50">
            <CardHeader>
              <CardTitle className="text-foreground text-2xl">Getting Started</CardTitle>
              <CardDescription className="text-slate-300">
                Follow these steps to start generating authority-building content
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-slate-700/30 rounded-lg">
                  <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                    <span className="text-blue-300 font-bold">1</span>
                  </div>
                  <div>
                    <h3 className="text-foreground font-medium">Connect Your YouTube Channels</h3>
                    <p className="text-slate-300 text-sm">Add channels you want to monitor for content ideas</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-slate-700/30 rounded-lg">
                  <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                    <span className="text-purple-300 font-bold">2</span>
                  </div>
                  <div>
                    <h3 className="text-foreground font-medium">Set Up Your Content Strategy</h3>
                    <p className="text-slate-300 text-sm">Define your audience, goals, and content preferences</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-slate-700/30 rounded-lg">
                  <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                    <span className="text-green-300 font-bold">3</span>
                  </div>
                  <div>
                    <h3 className="text-foreground font-medium">Generate Your First Articles</h3>
                    <p className="text-slate-300 text-sm">Start creating authority-building content automatically</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6 min-h-[calc(100vh-2rem)]">
      {/* Simple Test Component */}
      <SimpleTestComponent />
      
      {/* Upgrade Banner */}
      {showUpgradeBanner && (
        <UpgradeBanner 
          userId={user?.id || ''} 
          onClose={() => setShowUpgradeBanner(false)}
        />
      )}
      
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Achievement Celebration Hero Section */}
        <Card className="bg-gradient-to-r from-yellow-400/10 to-orange-500/10 backdrop-blur-md border-yellow-500/30 shadow-2xl shadow-yellow-500/20 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/5 to-orange-500/5"></div>
          
          <CardContent className="p-8 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
                    {stats.totalArticles > 0 ? 'Amazing Progress' : 'Getting Started'}, {userName}!
                    <Trophy className="w-8 h-8 text-yellow-400 animate-pulse" />
                  </h1>
                  <p className="text-xl text-yellow-100">{getMotivationalMessage()}</p>
                </div>
                <div className="flex flex-col items-end gap-3">
                  <div className="text-right">
                    <Badge className="bg-yellow-500/20 text-yellow-300 text-lg px-4 py-2 mb-2 border border-yellow-500/30">
                      🏆 {getAuthorityLevelName(authorityLevel)}
                    </Badge>
                    <p className="text-yellow-200">Level {authorityLevel}/100</p>
                  </div>
                  {isOwner && (
                    <Button
                      onClick={() => navigate('/strategy-backup')}
                      variant="outline"
                      className="border-yellow-400/50 text-yellow-300 hover:bg-yellow-500/20"
                    >
                      Access Backup Version
                    </Button>
                  )}
                </div>
              </div>
            
            {/* Elevated Progress Section */}
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 shadow-xl">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground font-medium text-lg">Authority Level Progress</span>
                    <span className="text-yellow-300 font-bold text-xl">{authorityLevel}/100</span>
                  </div>
                  <Progress 
                    value={authorityLevel} 
                    className="h-4 bg-black/20 transition-all duration-500 ease-in-out" 
                  />
                  <div className="flex justify-between text-sm">
                    {authorityLevel > 0 ? (
                      <>
                        <span className="text-foreground/90">📈 Based on {stats.totalArticles} published articles</span>
                        <span className="text-foreground/90">Next Goal: {100 - authorityLevel} points to go!</span>
                      </>
                    ) : (
                      <span className="text-foreground/90">Publish your first article to start building authority!</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </CardContent>
        </Card>

        {/* New Suggestions Pipeline */}
        <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 backdrop-blur-md border-purple-500/30 shadow-2xl shadow-purple-500/20 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-blue-500/5"></div>
          
          <CardHeader className="relative z-10">
            <CardTitle className="flex items-center space-x-2">
              <Lightbulb className="w-5 h-5 text-purple-600" />
              <span>New Suggestions</span>
              <Badge variant="outline" className="ml-2">3</Badge>
            </CardTitle>
            <CardDescription>
              AI-powered content suggestions based on your YouTube channels and strategy
            </CardDescription>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="space-y-4">
              <div className="p-4 rounded-lg border bg-purple-50 border-purple-200">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <Target className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900">Improve Opening Technique</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Based on your recent videos, try starting with a compelling question or statistic to hook viewers immediately.
                    </p>
                    <div className="mt-2 flex space-x-2">
                      <Button size="sm" variant="outline" className="text-purple-600 border-purple-300">
                        Apply Suggestion
                      </Button>
                      <Button size="sm" variant="ghost">
                        Dismiss
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg border bg-blue-50 border-blue-200">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900">Better Objection Handling</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Your audience frequently asks about pricing. Consider creating a dedicated video addressing common pricing concerns.
                    </p>
                    <div className="mt-2 flex space-x-2">
                      <Button size="sm" variant="outline" className="text-blue-600 border-blue-300">
                        Create Video
                      </Button>
                      <Button size="sm" variant="ghost">
                        Dismiss
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg border bg-green-50 border-green-200">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900">Implement SPIN Selling</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Your content analysis shows high engagement on problem-solving videos. Consider structuring future content using SPIN methodology.
                    </p>
                    <div className="mt-2 flex space-x-2">
                      <Button size="sm" variant="outline" className="text-green-600 border-green-300">
                        Learn More
                      </Button>
                      <Button size="sm" variant="ghost">
                        Dismiss
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Unified Data Banner */}
        <UnifiedDataBanner userId={user?.id || ''} showScanCountdown={true} />

        {/* Enhanced KPI Stats Grid - Only show when there's meaningful data */}
        {(stats.totalArticles > 0 || hasData) && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.totalArticles > 0 && (
              <Card className="bg-gradient-to-br from-slate-800/90 to-slate-900/90 backdrop-blur-md border-green-500/30 hover:bg-slate-800/80 transition-all duration-300 shadow-xl hover:shadow-green-500/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-foreground">Articles Published</CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">📄</span>
                    <FileText className="h-6 w-6 text-green-400" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">{stats.totalArticles}</div>
                  <p className="text-xs text-green-300 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +{stats.articlesThisMonth} this month
                  </p>
                </CardContent>
              </Card>
            )}

            {stats.moneySaved > 0 && (
              <Card className="bg-gradient-to-br from-slate-800/90 to-slate-900/90 backdrop-blur-md border-blue-500/30 hover:bg-slate-800/80 transition-all duration-300 shadow-xl hover:shadow-blue-500/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-foreground">Money Saved</CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">💰</span>
                    <DollarSign className="h-6 w-6 text-blue-400" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">${stats.moneySaved.toLocaleString()}</div>
                  <p className="text-xs text-blue-300">vs hiring writers</p>
                </CardContent>
              </Card>
            )}

            {stats.timeSaved > 0 && (
              <Card className="bg-gradient-to-br from-slate-800/90 to-slate-900/90 backdrop-blur-md border-purple-500/30 hover:bg-slate-800/80 transition-all duration-300 shadow-xl hover:shadow-purple-500/20">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-foreground">Hours Saved</CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">⏱️</span>
                    <Timer className="h-6 w-6 text-purple-400" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">{stats.timeSaved}h</div>
                  <p className="text-xs text-purple-300">This month</p>
                </CardContent>
              </Card>
            )}

            <Card className="bg-gradient-to-br from-slate-800/90 to-slate-900/90 backdrop-blur-md border-yellow-500/30 hover:bg-slate-800/80 transition-all duration-300 shadow-xl hover:shadow-yellow-500/20">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-foreground">Success Rate</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">Target</span>
                  <Target className="h-6 w-6 text-yellow-400" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground mb-1">{stats.successRate}%</div>
                <p className="text-xs text-yellow-300 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  +12% improvement
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Enhanced Action Section */}
        <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 backdrop-blur-md border-purple-500/30 shadow-2xl shadow-purple-500/20 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-blue-500/5"></div>
          
          <CardContent className="p-8 relative z-10">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
                  <Zap className="w-6 h-6 text-purple-400" />
                  Ready to Create More Content?
                </h2>
                <div className="space-y-2">
                  <p className="text-xl text-foreground font-bold">
                    Keep building your authority with fresh articles
                  </p>
                                      <p className="text-purple-200">Your audience is waiting for your insights!</p>
                </div>
              </div>
              <div className="text-center">
                <Button 
                  onClick={() => navigate('/dashboard')}
                  className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white text-lg px-8 py-4 shadow-2xl shadow-purple-500/30 transition-all duration-300 hover:scale-105"
                >
                  <Rocket className="w-5 h-5 mr-2" />
                  Manage Articles
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Real ROI & Time Savings */}
        {stats.moneySaved > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-green-500/10 backdrop-blur-md border-green-500/30">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-400" />
                  Money & Time You've Saved
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Total Saved:</span>
                    <span className="text-2xl font-bold text-green-400">${stats.moneySaved.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Time Saved:</span>
                    <span className="text-2xl font-bold text-green-400">{stats.timeSaved}h</span>
                  </div>
                  <div className="bg-green-500/20 p-4 rounded-lg">
                    <p className="text-green-200 text-sm">💡 Based on ${stats.totalArticles} articles published</p>
                    <p className="text-green-300 font-bold">$25 per article vs. hiring writers</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-blue-500/10 backdrop-blur-md border-blue-500/30">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-400" />
                  Your Content Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Total Articles:</span>
                    <span className="text-2xl font-bold text-blue-400">{stats.totalArticles}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Success Rate:</span>
                    <span className="text-2xl font-bold text-blue-400">{stats.successRate}%</span>
                  </div>
                  <div className="bg-blue-500/20 p-3 rounded-lg">
                    <p className="text-blue-200 text-sm">
                      📈 {stats.articlesThisMonth} articles published this month
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Next Steps */}
        <Card className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-md border-purple-500/30 shadow-2xl shadow-purple-500/20">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-purple-400" />
              Next Steps to Grow Your Authority
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                    <Play className="w-4 h-4 text-purple-300" />
                  </div>
                  <span className="text-foreground">Generate more articles from your channels</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                    <Eye className="w-4 h-4 text-yellow-300" />
                  </div>
                  <span className="text-foreground">Review and approve article previews</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                    <Settings className="w-4 h-4 text-green-300" />
                  </div>
                  <span className="text-foreground">Fine-tune your content strategy</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                    <Users className="w-4 h-4 text-blue-300" />
                  </div>
                  <span className="text-foreground">Connect more YouTube channels</span>
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <Button 
                  onClick={() => navigate('/dashboard')}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-xl px-8 py-6 shadow-2xl shadow-purple-500/30 mb-4"
                >
                  <Zap className="w-5 h-5 mr-2" />
                  Manage Articles
                </Button>
                <Button 
                  onClick={() => navigate('/dashboard')}
                  variant="outline" 
                  className="border-purple-400/50 text-purple-300 hover:bg-purple-500/20 py-3"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Review Articles
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* New Suggestions Countdown - Temporarily disabled */}
        <div className="mb-6">
          {/* <NewSuggestionsCountdown /> */}
        </div>

        {/* Quick Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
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
          <Button 
            onClick={() => navigate('/manual-article-generator')}
            className="bg-orange-600 hover:bg-orange-700 text-white py-6"
          >
            <FileText className="w-5 h-5 mr-2" />
            Manual Article Generator
          </Button>
        </div>

        {/* Publishing Test Component */}
        <PublishingTest />
        
        {/* Simple Publish Test */}
        <SimplePublishTest />

        {/* RLS TOGGLE - POSITIONED ABOVE NEW SUGGESTIONS */}
        <div className="mb-6 p-4 border-4 border-red-600 bg-red-600/20 rounded-lg">
          <div className="text-red-300 font-bold text-xl mb-4">🚨 RLS TOGGLE SYSTEM</div>
          <RLSToggle />
        </div>

        {/* DEBUG COMPONENTS - ALWAYS SHOW */}
        <div className="mb-6 p-4 border-2 border-red-500 bg-red-500/10 rounded-lg">
          <div className="text-red-400 font-bold text-lg mb-2">🔧 DEBUG COMPONENTS</div>
          
          {/* New Suggestions Diagnostic */}
          <div className="mb-4">
            <div className="text-red-300 font-semibold mb-2">New Suggestions Diagnostic:</div>
            <NewSuggestionsDiagnostic />
          </div>
          
          {/* YouTube API Key Manager */}
          <div className="mb-4">
            <div className="text-red-300 font-semibold mb-2">YouTube API Key Manager:</div>
            <YouTubeKeyManager />
          </div>
          
          {/* Fix Owner Access */}
          <div className="mb-4">
            <div className="text-red-300 font-semibold mb-2">Fix Owner Access:</div>
            <FixOwnerAccess />
          </div>
          
          {/* Direct Owner Access Fix */}
          <div className="mb-4">
            <div className="text-red-300 font-semibold mb-2">Direct Owner Access Fix:</div>
            <DirectOwnerAccessFix />
          </div>
          
          {/* Manual Article Generator */}
          <div className="mb-4">
            <div className="text-red-300 font-semibold mb-2">Manual Article Generator:</div>
            <ManualArticleGenerator />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;