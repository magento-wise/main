import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export interface BannerAnalytics {
  banners_generated: number;
  success_rate: number;
  average_quality: number;
  total_cost_saved: number;
  recent_banners: {
    article_title: string;
    quality_score: number;
    created_at: string;
  }[];
  insights: string[];
}

export const useBannerAnalytics = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<BannerAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Get this month's analytics
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { data: analyticsData, error } = await supabase
        .from('banner_analytics')
        .select('*')
        .eq('user_id', user.id)
        .gte('created_at', startOfMonth.toISOString())
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Process analytics data
      const totalBanners = analyticsData?.length || 0;
      const successfulBanners = analyticsData?.filter(b => b.success).length || 0;
      const successRate = totalBanners > 0 ? (successfulBanners / totalBanners) * 100 : 0;
      
      const qualityScores = analyticsData?.filter(b => b.quality_score).map(b => b.quality_score) || [];
      const averageQuality = qualityScores.length > 0 
        ? qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length 
        : 0;

      const recentBanners = analyticsData?.slice(0, 3).map(b => ({
        article_title: b.article_title || 'Untitled Article',
        quality_score: b.quality_score || 0,
        created_at: b.created_at
      })) || [];

      // Calculate cost savings (assume $2 per banner vs hiring designer)
      const costSaved = totalBanners * 2;

      // Generate insights
      const insights = generateInsights(analyticsData || []);

      setAnalytics({
        banners_generated: totalBanners,
        success_rate: Math.round(successRate),
        average_quality: Math.round(averageQuality * 10) / 10,
        total_cost_saved: costSaved,
        recent_banners: recentBanners,
        insights
      });

    } catch (error) {
      console.error('Error fetching banner analytics:', error);
      toast({
        title: "Error",
        description: "Failed to load analytics",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const generateInsights = (data: any[]): string[] => {
    const insights: string[] = [];
    
    if (data.length === 0) {
      insights.push("Generate your first banner to see insights!");
      return insights;
    }

    // Quality insights
    const avgQuality = data.filter(d => d.quality_score).reduce((a, b) => a + b.quality_score, 0) / data.filter(d => d.quality_score).length;
    if (avgQuality > 4.0) {
      insights.push(`Your banners score ${avgQuality.toFixed(1)}/5 - excellent quality!`);
    } else if (avgQuality > 3.5) {
      insights.push(`Your banners score ${avgQuality.toFixed(1)}/5 - good quality, room for improvement`);
    }

    // Settings insights
    const settingsUsed = data.map(d => d.settings_used).filter(Boolean);
    if (settingsUsed.length > 0) {
      insights.push("Consider adjusting color intensity for better engagement");
    }

    // Cost insights
    const costSaved = data.length * 2;
    insights.push(`You've saved approximately $${costSaved} vs hiring designers`);

    return insights;
  };

  const recordBannerGeneration = async (data: {
    banner_id?: string;
    article_title?: string;
    generation_type: 'preview' | 'production';
    quality_score?: number;
    cost_usd?: number;
    processing_time_seconds?: number;
    ai_service_used?: string;
    settings_used?: any;
    success: boolean;
    error_message?: string;
  }) => {
    if (!user) return;

    try {
      // Get customer_id
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      await supabase.from('banner_analytics').insert([{
        user_id: user.id,
        user_id: customerData.user_id,
        ...data
      }]);

      // Refresh analytics
      await fetchAnalytics();
    } catch (error) {
      console.error('Error recording banner generation:', error);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [user]);

  return {
    analytics,
    loading,
    fetchAnalytics,
    recordBannerGeneration
  };
};