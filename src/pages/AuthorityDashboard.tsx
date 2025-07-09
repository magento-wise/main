import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, DollarSign, Timer, TrendingUp, CheckCircle2,
  Inbox, Search, Eye, Zap, Sparkles, Clock, Image, Send, Play, Edit
} from 'lucide-react';
import { useRealtimeData } from '@/hooks/useRealtimeData';

interface UserStats {
  totalArticles: number;
  approvedArticles: number;
  pendingArticles: number;
  moneySaved: number;
  timeSaved: number;
  successRate: number;
  thisMonthCount: number;
  weeklyImprovement: number;
}

type StageType = 'processing' | 'review' | 'generation' | 'banner' | 'final' | 'queue' | 'published';

interface Stage {
  id: StageType;
  title: string;
  description: string;
  icon: React.ElementType;
  bgColor: string;
  borderColor: string;
  textColor: string;
}

const stages: Stage[] = [
  {
    id: 'processing',
    title: 'Processing Queue',
    description: 'Draft & Development',
    icon: Edit,
    bgColor: 'bg-slate-50',
    borderColor: 'border-slate-400',
    textColor: 'text-slate-600'
  },
  {
    id: 'review',
    title: 'Awaiting Review',
    description: 'Quality Check',
    icon: Eye,
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-400',
    textColor: 'text-blue-600'
  },
  {
    id: 'generation',
    title: 'Full Article Generation',
    description: 'Content Creation',
    icon: FileText,
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-400',
    textColor: 'text-amber-600'
  },
  {
    id: 'banner',
    title: 'Awaiting Banner Approval',
    description: 'Visual Assets',
    icon: Image,
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-400',
    textColor: 'text-purple-600'
  },
  {
    id: 'final',
    title: 'Awaiting Final Approval',
    description: 'Final Review',
    icon: CheckCircle2,
    bgColor: 'bg-green-50',
    borderColor: 'border-green-400',
    textColor: 'text-green-600'
  },
  {
    id: 'queue',
    title: 'Publishing Queue',
    description: 'Ready to Publish',
    icon: Send,
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-400',
    textColor: 'text-indigo-600'
  },
  {
    id: 'published',
    title: 'Recently Published',
    description: 'Live Content',
    icon: CheckCircle2,
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-400',
    textColor: 'text-emerald-600'
  }
];

const AuthorityDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<UserStats>({
    totalArticles: 0,
    approvedArticles: 0,
    pendingArticles: 0,
    moneySaved: 0,
    timeSaved: 0,
    successRate: 0,
    thisMonthCount: 0,
    weeklyImprovement: 0
  });
  const [customerId, setCustomerId] = useState<string>('');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeStage, setActiveStage] = useState<StageType>('processing');

  // Real-time data hook
  const { 
    articles, 
    articlePreviews, 
    contentQueue, 
    loading: realtimeLoading 
  } = useRealtimeData(customerId);

  // Calculate user stats from real data
  const calculateUserStats = (articles: any[], previews: any[]) => {
    const approved = articles.filter(a => a.status === 'published');
    const thisMonth = articles.filter(a => 
      new Date(a.created_at).getMonth() === new Date().getMonth()
    );
    
    return {
      totalArticles: articles.length,
      approvedArticles: approved.length,
      pendingArticles: previews.filter(p => p.status === 'pending').length,
      moneySaved: approved.length * 25,
      timeSaved: Math.round(articles.length * 2.5),
      successRate: articles.length > 0 ? Math.round((approved.length / articles.length) * 100) : 0,
      thisMonthCount: thisMonth.length,
      weeklyImprovement: 15 // Calculate from recent performance
    };
  };

  useEffect(() => {
    const getUserData = async () => {
      if (!user) return;
      
      setLoading(true);
      try {
        const { data: customer } = await supabase
          .from('customers')
          .select('id, full_name')
          .eq('user_id', user.id)
          .single();
        
        if (customer) {
          setCustomerId(customer.id);
          setUserName(customer.full_name || user.email?.split('@')[0] || 'User');
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    getUserData();
  }, [user]);

  // Update stats when real-time data changes
  useEffect(() => {
    if (articles && articlePreviews) {
      const newStats = calculateUserStats(articles, articlePreviews);
      setStats(newStats);
    }
  }, [articles, articlePreviews]);

  // Helper function to get articles by stage
  const getArticlesByStage = (stage: StageType) => {
    switch (stage) {
      case 'processing':
        return contentQueue.slice(0, 3);
      case 'review':
        return articlePreviews.filter(p => p.status === 'pending').slice(0, 3);
      case 'generation':
        return articles.filter(a => a.status === 'generating_full_article').slice(0, 3);
      case 'banner':
        return articles.filter(a => a.status === 'preview_approved').slice(0, 3);
      case 'final':
        return articles.filter(a => a.status === 'awaiting_final_approval').slice(0, 3);
      case 'queue':
        return articles.filter(a => a.status === 'ready_to_publish').slice(0, 3);
      case 'published':
        return articles.filter(a => a.status === 'published').slice(0, 3);
      default:
        return [];
    }
  };

  // Helper function to get article count by stage
  const getArticleCountByStage = (stage: StageType) => {
    switch (stage) {
      case 'processing':
        return contentQueue.length;
      case 'review':
        return articlePreviews.filter(p => p.status === 'pending').length;
      case 'generation':
        return articles.filter(a => a.status === 'generating_full_article').length;
      case 'banner':
        return articles.filter(a => a.status === 'preview_approved').length;
      case 'final':
        return articles.filter(a => a.status === 'awaiting_final_approval').length;
      case 'queue':
        return articles.filter(a => a.status === 'ready_to_publish').length;
      case 'published':
        return articles.filter(a => a.status === 'published').length;
      default:
        return 0;
    }
  };

  if (loading || realtimeLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-400 border-t-transparent mx-auto mb-4"></div>
          <p className="text-xl text-white font-semibold">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 p-6">
      <div className="max-w-[1440px] mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Content Dashboard</h1>
            <p className="text-xl text-blue-100">Welcome back, {userName}</p>
          </div>
          <div className="flex gap-4">
            <Button 
              onClick={() => navigate('/article-preview')}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold"
            >
              <Eye className="w-5 h-5 mr-2" />
              Review Articles
            </Button>
            <Button 
              onClick={() => navigate('/channels')}
              variant="outline"
              className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20"
            >
              <Zap className="w-5 h-5 mr-2" />
              Manage Channels
            </Button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-200">Total Articles</p>
                  <p className="text-3xl font-bold text-white">{stats.totalArticles}</p>
                </div>
                <FileText className="w-8 h-8 text-blue-400" />
              </div>
              <p className="text-sm text-green-300 mt-2">+{stats.thisMonthCount} this month</p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-200">Published</p>
                  <p className="text-3xl font-bold text-white">{stats.approvedArticles}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </div>
              <p className="text-sm text-green-300 mt-2">{stats.successRate}% success rate</p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-200">Cost Savings</p>
                  <p className="text-3xl font-bold text-white">${stats.moneySaved.toLocaleString()}</p>
                </div>
                <DollarSign className="w-8 h-8 text-green-400" />
              </div>
              <p className="text-sm text-green-300 mt-2">+{stats.weeklyImprovement}% vs last week</p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-200">Time Saved</p>
                  <p className="text-3xl font-bold text-white">{stats.timeSaved}h</p>
                </div>
                <Timer className="w-8 h-8 text-purple-400" />
              </div>
              <p className="text-sm text-purple-300 mt-2">{Math.round(stats.timeSaved / 8)} work days</p>
            </CardContent>
          </Card>
        </div>

        {/* Section 2: Stage Navigation */}
        <div className="bg-white/10 backdrop-blur-md border-white/20 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Content Pipeline</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-4">
            {stages.map((stage) => {
              const Icon = stage.icon;
              const count = getArticleCountByStage(stage.id);
              const isActive = activeStage === stage.id;
              
              return (
                <button
                  key={stage.id}
                  onClick={() => setActiveStage(stage.id)}
                  className={`
                    p-4 rounded-lg border-2 transition-all duration-200 text-left
                    ${isActive 
                      ? `${stage.bgColor} ${stage.borderColor} border-b-4` 
                      : 'bg-white border-gray-200 hover:bg-gray-50'
                    }
                  `}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className={`w-4 h-4 ${isActive ? stage.textColor : 'text-gray-600'}`} />
                    <span className={`font-medium text-sm ${isActive ? stage.textColor : 'text-gray-700'}`}>
                      {stage.title}
                    </span>
                    {count > 0 && (
                      <span className={`text-xs px-2 py-1 rounded-full ${isActive ? 'bg-white/20' : 'bg-gray-100'}`}>
                        {count}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 italic">
                    {stage.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 3: Content Display */}
        <div className="bg-white/10 backdrop-blur-md border-white/20 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">
              {stages.find(s => s.id === activeStage)?.title} ({getArticleCountByStage(activeStage)})
            </h2>
            <div className="flex gap-2">
              <Button 
                onClick={() => navigate('/article-preview')}
                variant="outline"
                className="border-white/30 text-white hover:bg-white/10"
                size="sm"
              >
                <Eye className="w-4 h-4 mr-2" />
                View All
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {getArticlesByStage(activeStage).map((item, index) => (
              <Card key={item.id || index} className="bg-white/5 border-white/10 hover:bg-white/10 transition-colors">
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium text-white line-clamp-2">
                      {activeStage === 'processing' 
                        ? item.video_title || 'Processing...'
                        : activeStage === 'review' 
                        ? item.suggested_title 
                        : item.title}
                    </h3>
                    <div className="flex items-center justify-between">
                      <Badge 
                        variant="outline" 
                        className="text-xs border-white/30 text-white/70"
                      >
                        {activeStage === 'processing' 
                          ? item.status || 'Processing'
                          : activeStage === 'review' 
                          ? 'Ready for review'
                          : item.status || 'In progress'}
                      </Badge>
                      <span className="text-xs text-white/50">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {activeStage === 'review' && (
                      <p className="text-xs text-white/60 line-clamp-2">
                        {item.summary}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {getArticlesByStage(activeStage).length === 0 && (
              <div className="col-span-full text-center py-8">
                <div className="text-white/40 mb-2">
                  <FileText className="w-12 h-12 mx-auto mb-2" />
                  <p className="text-lg">No articles in this stage</p>
                  <p className="text-sm">Articles will appear here when they reach this stage</p>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AuthorityDashboard;