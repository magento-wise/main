import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useNavigate } from 'react-router-dom';
import { 
  Trophy, Flame, Star, Zap, Target, Timer, DollarSign, FileText,
  TrendingUp, Award, Crown, Sparkles, Rocket, CheckCircle2
} from 'lucide-react';
import { GamificationPanel } from '@/components/authority-dashboard/GamificationPanel';
import { SmartAlerts } from '@/components/authority-dashboard/SmartAlerts';
import { ContentPipeline } from '@/components/authority-dashboard/ContentPipeline';
import { useRealtimeData } from '@/hooks/useRealtimeData';

interface UserStats {
  totalArticles: number;
  approvedArticles: number;
  pendingArticles: number;
  moneySaved: number;
  timeSaved: number;
  successRate: number;
  authorityLevel: number;
  currentXP: number;
  nextLevelXP: number;
  streak: number;
  achievements: string[];
  thisMonthCount: number;
  weeklyImprovement: number;
}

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
    authorityLevel: 0,
    currentXP: 0,
    nextLevelXP: 1000,
    streak: 0,
    achievements: [],
    thisMonthCount: 0,
    weeklyImprovement: 0
  });
  const [customerId, setCustomerId] = useState<string>('');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);

  // Real-time data hook
  const { 
    articles, 
    articlePreviews, 
    contentQueue, 
    loading: realtimeLoading 
  } = useRealtimeData(customerId);

  // XP Calculation Logic
  const calculateXP = (article: any) => {
    let xp = 50; // base approval XP
    if (article.quality_score && article.quality_score > 90) xp += 100; // quality bonus
    if (article.approved_within_deadline) xp += 25; // speed bonus
    if (stats.streak >= 7) xp += 20; // streak bonus
    return xp;
  };

  // Calculate user stats from real data
  const calculateUserStats = (articles: any[], previews: any[]) => {
    const approved = articles.filter(a => a.status === 'published');
    const thisMonth = articles.filter(a => 
      new Date(a.created_at).getMonth() === new Date().getMonth()
    );
    
    const totalXP = approved.length * 50 + (approved.length * 0.1) * 100; // Base + quality bonuses
    const authorityLevel = Math.min(100, Math.floor(approved.length / 5)); // Level up every 5 articles
    const nextLevelXP = ((Math.floor(authorityLevel / 10) + 1) * 1000);
    
    return {
      totalArticles: articles.length,
      approvedArticles: approved.length,
      pendingArticles: previews.filter(p => p.status === 'pending').length,
      moneySaved: approved.length * 25,
      timeSaved: Math.round(articles.length * 2.5),
      successRate: articles.length > 0 ? Math.round((approved.length / articles.length) * 100) : 0,
      authorityLevel,
      currentXP: totalXP % nextLevelXP,
      nextLevelXP,
      streak: 5, // Calculate from daily activity
      achievements: [
        ...(approved.length >= 10 ? ['Quality Master'] : []),
        ...(thisMonth.length >= 20 ? ['Speed Demon'] : []),
        ...(approved.length >= 100 ? ['Authority Expert'] : [])
      ],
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

  if (loading || realtimeLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-400 border-t-transparent mx-auto mb-4"></div>
          <p className="text-xl text-white font-semibold">Loading Authority Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 p-6">
      <div className="max-w-[1440px] mx-auto space-y-6">
        
        {/* Top Section: Enhanced Gamification Panel (25% of screen) */}
        <GamificationPanel 
          userName={userName}
          stats={stats}
          onNavigate={navigate}
        />

        {/* Middle Section: Smart Alerts & Micro-Gamification (10% of screen) */}
        <SmartAlerts 
          stats={stats}
          pendingCount={stats.pendingArticles}
        />

        {/* Bottom Section: Gamified Content Pipeline (65% of screen) */}
        <ContentPipeline 
          articles={articles || []}
          articlePreviews={articlePreviews || []}
          contentQueue={contentQueue || []}
          onNavigate={navigate}
          calculateXP={calculateXP}
          currentStreak={stats.streak}
        />

      </div>
    </div>
  );
};

export default AuthorityDashboard;