import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  RefreshCw,
  Clock,
  Activity,
  Zap,
  Eye,
  EyeOff,
  TrendingUp,
  Target
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface FallbackStats {
  totalGenerations: number;
  fallbackTriggered: number;
  fallbackRate: number;
  primarySuccessRate: number;
  modelPerformance: {
    [key: string]: {
      attempts: number;
      successes: number;
      avgResponseTime: number;
      tier: string;
    };
  };
  recentAttempts: any[];
}

const FallbackMonitoring = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<FallbackStats | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [timeRange, setTimeRange] = useState('24h');

  useEffect(() => {
    if (user) {
      loadFallbackStats();
    }
  }, [user, timeRange]);

  const loadFallbackStats = async () => {
    setLoading(true);
    try {
      const timeFilter = getTimeFilter(timeRange);
      
      // Get AI service usage data
      const { data: usageData, error } = await supabase
        .from('ai_service_usage')
        .select('*')
        .eq('user_id', user?.id)
        .eq('usage_type', 'article_generation')
        .gte('created_at', timeFilter)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const processedStats = processUsageData(usageData || []);
      setStats(processedStats);

    } catch (error) {
      console.error('Error loading fallback stats:', error);
      toast({
        title: "Error",
        description: "Failed to load fallback monitoring data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getTimeFilter = (range: string) => {
    const now = new Date();
    switch (range) {
      case '1h':
        return new Date(now.getTime() - 60 * 60 * 1000).toISOString();
      case '24h':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      default:
        return new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    }
  };

  const processUsageData = (data: any[]): FallbackStats => {
    const totalGenerations = data.length;
    let fallbackTriggered = 0;
    let primarySuccesses = 0;
    const modelPerformance: { [key: string]: any } = {};
    const recentAttempts: any[] = [];

    data.forEach(usage => {
      const metadata = usage.metadata || {};
      const attempts = metadata.generation_attempts || [];
      const fallbackUsed = metadata.fallback_triggered || false;
      
      if (fallbackUsed) fallbackTriggered++;
      
      // Track primary model success
      if (attempts.length > 0) {
        const firstAttempt = attempts[0];
        if (firstAttempt.success && firstAttempt.tier === 'primary') {
          primarySuccesses++;
        }
        
        // Process each attempt for model performance
        attempts.forEach((attempt: any) => {
          const key = `${attempt.provider}/${attempt.modelName}`;
          if (!modelPerformance[key]) {
            modelPerformance[key] = {
              attempts: 0,
              successes: 0,
              totalResponseTime: 0,
              tier: attempt.tier
            };
          }
          
          modelPerformance[key].attempts++;
          if (attempt.success) {
            modelPerformance[key].successes++;
            modelPerformance[key].totalResponseTime += attempt.responseTime || 0;
          }
        });
      }

      // Add to recent attempts for detailed view
      if (recentAttempts.length < 10) {
        recentAttempts.push({
          ...usage,
          timestamp: usage.created_at,
          modelUsed: metadata.model_used,
          tierUsed: metadata.tier_used,
          attempts: metadata.attempts || 1,
          fallbackTriggered: fallbackUsed
        });
      }
    });

    // Calculate averages
    Object.keys(modelPerformance).forEach(key => {
      const perf = modelPerformance[key];
      perf.successRate = perf.attempts > 0 ? (perf.successes / perf.attempts) * 100 : 0;
      perf.avgResponseTime = perf.successes > 0 ? perf.totalResponseTime / perf.successes : 0;
    });

    return {
      totalGenerations,
      fallbackTriggered,
      fallbackRate: totalGenerations > 0 ? (fallbackTriggered / totalGenerations) * 100 : 0,
      primarySuccessRate: totalGenerations > 0 ? (primarySuccesses / totalGenerations) * 100 : 0,
      modelPerformance,
      recentAttempts
    };
  };

  const getHealthColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-500';
    if (percentage >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getHealthBadge = (percentage: number) => {
    if (percentage >= 90) return 'default';
    if (percentage >= 70) return 'secondary';
    return 'destructive';
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-white mx-auto mb-4" />
          <p className="text-white">Loading fallback monitoring data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!stats) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-12">
          <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">No Data Available</h3>
          <p className="text-gray-300 mb-4">No content generation data found for the selected time period.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Activity className="w-5 h-5" />
          AI Model Fallback Monitoring
        </CardTitle>
        <CardDescription className="text-gray-300">
          Monitor the performance and reliability of the AI fallback system
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Time Range Selector */}
        <div className="flex gap-2">
          {['1h', '24h', '7d', '30d'].map((range) => (
            <Button
              key={range}
              variant={timeRange === range ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeRange(range)}
              className={timeRange === range ? "bg-blue-600" : "border-white/20 text-white"}
            >
              {range}
            </Button>
          ))}
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white/5 p-4 rounded-lg border border-white/10">
            <div className="text-2xl font-bold text-white mb-1">
              {stats.totalGenerations}
            </div>
            <div className="text-sm text-gray-400">Total Generations</div>
          </div>
          
          <div className="bg-white/5 p-4 rounded-lg border border-white/10">
            <div className={`text-2xl font-bold mb-1 ${getHealthColor(stats.primarySuccessRate)}`}>
              {stats.primarySuccessRate.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-400">Primary Success Rate</div>
          </div>
          
          <div className="bg-white/5 p-4 rounded-lg border border-white/10">
            <div className="text-2xl font-bold text-yellow-400 mb-1">
              {stats.fallbackTriggered}
            </div>
            <div className="text-sm text-gray-400">Fallbacks Used</div>
          </div>
          
          <div className="bg-white/5 p-4 rounded-lg border border-white/10">
            <div className="text-2xl font-bold text-blue-400 mb-1">
              {stats.fallbackRate.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-400">Fallback Rate</div>
          </div>
        </div>

        {/* System Health Indicator */}
        <div className="bg-white/5 p-4 rounded-lg border border-white/10">
          <h4 className="text-white font-medium mb-3 flex items-center gap-2">
            <Target className="w-4 h-4" />
            System Health Status
          </h4>
          <div className="flex items-center gap-4">
            <Badge variant={getHealthBadge(stats.primarySuccessRate)} className="flex items-center gap-2">
              {stats.primarySuccessRate >= 90 ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : stats.primarySuccessRate >= 70 ? (
                <AlertTriangle className="w-3 h-3" />
              ) : (
                <XCircle className="w-3 h-3" />
              )}
              {stats.primarySuccessRate >= 90 ? 'Excellent' : stats.primarySuccessRate >= 70 ? 'Good' : 'Needs Attention'}
            </Badge>
            <span className="text-gray-300 text-sm">
              {stats.primarySuccessRate >= 90 
                ? 'Primary models are working reliably'
                : stats.primarySuccessRate >= 70 
                ? 'Some fallbacks needed but system is stable'
                : 'Frequent fallbacks detected - check primary models'
              }
            </span>
          </div>
        </div>

        {/* Model Performance Breakdown */}
        {Object.keys(stats.modelPerformance).length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-white font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Model Performance
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
                className="border-white/20 text-white"
              >
                {showDetails ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                {showDetails ? 'Hide Details' : 'Show Details'}
              </Button>
            </div>
            
            <div className="space-y-2">
              {Object.entries(stats.modelPerformance).map(([model, perf]: [string, any]) => (
                <div key={model} className="bg-white/5 p-3 rounded border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-white font-medium">{model}</span>
                      <Badge 
                        variant="outline" 
                        className={`border-white/20 text-xs ${
                          perf.tier === 'primary' ? 'text-blue-400' : 
                          perf.tier === 'secondary' ? 'text-yellow-400' : 'text-red-400'
                        }`}
                      >
                        {perf.tier}
                      </Badge>
                    </div>
                    <Badge variant={getHealthBadge(perf.successRate)}>
                      {perf.successRate.toFixed(1)}%
                    </Badge>
                  </div>
                  
                  {showDetails && (
                    <div className="grid grid-cols-3 gap-4 text-sm text-gray-400">
                      <div>
                        <span>Attempts: </span>
                        <span className="text-white">{perf.attempts}</span>
                      </div>
                      <div>
                        <span>Successes: </span>
                        <span className="text-white">{perf.successes}</span>
                      </div>
                      <div>
                        <span>Avg Time: </span>
                        <span className="text-white">{perf.avgResponseTime.toFixed(0)}ms</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Activity */}
        {showDetails && stats.recentAttempts.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-white font-medium flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Recent Generation Attempts
            </h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {stats.recentAttempts.map((attempt, index) => (
                <div key={index} className="bg-white/5 p-3 rounded border border-white/10 text-sm">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-white font-medium">
                      {attempt.service_name}/{attempt.modelUsed || 'Unknown'}
                    </span>
                    <div className="flex items-center gap-2">
                      {attempt.fallbackTriggered && (
                        <Badge variant="secondary" className="text-xs">
                          Fallback Used
                        </Badge>
                      )}
                      <span className="text-gray-400">
                        {new Date(attempt.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                  <div className="text-gray-400">
                    Tier: {attempt.tierUsed || 'Unknown'} • Attempts: {attempt.attempts}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <Button 
          onClick={loadFallbackStats}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh Data
        </Button>
      </CardContent>
    </Card>
  );
};

export default FallbackMonitoring;