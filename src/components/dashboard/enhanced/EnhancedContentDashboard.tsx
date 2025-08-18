import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  Clock, 
  CheckCircle,
  BarChart3,
  RefreshCw,
  Settings,
  AlertTriangle
} from 'lucide-react';
import { SystemStatusBar } from './SystemStatusBar';
import { NewSuggestionsCard } from './NewSuggestionsCard';
import { AwaitingApprovalCard } from './AwaitingApprovalCard';
import { PublishingQueueCard } from './PublishingQueueCard';
import { JobQueueModal } from './JobQueueModal';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface PipelineStats {
  newSuggestions: number;
  awaitingApproval: number;
  publishingQueue: number;
  published: number;
  totalProcessed: number;
}

interface EnhancedContentDashboardProps {
  stats?: PipelineStats;
  onRefresh?: () => void;
}

export const EnhancedContentDashboard: React.FC<EnhancedContentDashboardProps> = ({
  stats: propStats,
  onRefresh
}) => {
  console.log('🔍 EnhancedContentDashboard: Component rendering');
  const { user } = useAuth();
  const [selectedQueueStage, setSelectedQueueStage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [realStats, setRealStats] = useState<PipelineStats>({
    newSuggestions: 0,
    awaitingApproval: 0,
    publishingQueue: 0,
    published: 0,
    totalProcessed: 0
  });
  const [loading, setLoading] = useState(true);

  // Fetch real stats from database
  const fetchRealStats = async () => {
    console.log('🔍 EnhancedContentDashboard: fetchRealStats called, user:', user?.email);
    if (!user) {
      console.log('🔍 EnhancedContentDashboard: No user, returning early');
      return;
    }
    
    try {
      setLoading(true);
      
      // Get customer ID first
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();
        
      if (!customer) return;

      // Fetch real data from database
      const [
        { data: articlePreviews },
        { data: articles },
        { data: publishedArticles }
      ] = await Promise.all([
        supabase
          .from('article_previews')
          .select('id, status')
          .eq('user_id', user.id),
        supabase
          .from('articles')
          .select('id, workflow_stage, status, published_at')
          .eq('user_id', user.id),
        supabase
          .from('articles')
          .select('id')
          .eq('user_id', user.id)
          .eq('status', 'published')
      ]);

      // Calculate real stats
      const newSuggestions = articlePreviews?.filter(p => p.status === 'pending').length || 0;
      const awaitingApproval = articles?.filter(a => 
        a.workflow_stage === 'awaiting_final_approval' || 
        a.workflow_stage === 'queued_for_generation'
      ).length || 0;
      const publishingQueue = articles?.filter(a => 
        a.workflow_stage === 'publishing_queue' || 
        a.workflow_stage === 'publishing'
      ).length || 0;
      const published = publishedArticles?.length || 0;
      const totalProcessed = articles?.length || 0;

      setRealStats({
        newSuggestions,
        awaitingApproval,
        publishingQueue,
        published,
        totalProcessed
      });
    } catch (error) {
      console.error('Error fetching real stats:', error);
      
      // Set safe fallback state on error
      setRealStats({
        newSuggestions: 0,
        awaitingApproval: 0,
        publishingQueue: 0,
        published: 0,
        totalProcessed: 0
      });
      
      // Could show error toast here if needed
      // toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch stats on component mount and when user changes
  useEffect(() => {
    let isMounted = true;
    
    const safeFetchStats = async () => {
      if (!isMounted) return;
      await fetchRealStats();
    };
    
    safeFetchStats();
    
    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchRealStats();
      await onRefresh?.();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleViewQueue = (stage: string) => {
    setSelectedQueueStage(stage);
  };

  const handleCloseQueue = () => {
    setSelectedQueueStage(null);
  };

  const handleMoreSystemDetails = () => {
    // TODO: Open system details modal or navigate to system monitor page
    console.log('Opening system details...');
  };

  // Use real stats or fallback to prop stats
  const stats = propStats || realStats;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen dark-gradient-bg">
      <div className="space-y-6 p-6">
        {/* Enhanced System Status Bar */}
        <SystemStatusBar onMoreDetails={handleMoreSystemDetails} />

      {/* Pipeline Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-900">{stats.totalProcessed}</div>
              <p className="text-sm text-blue-700">Total Articles Processed</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{stats.published}</div>
              <p className="text-sm text-green-700">Successfully Published</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-900">
                {stats.awaitingApproval + stats.publishingQueue}
              </div>
              <p className="text-sm text-purple-700">In Pipeline</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Header with Actions */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600">Real-time status of your content generation workflow</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          
          <Button variant="outline" size="sm" className="gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </Button>
        </div>
      </div>

      {/* Enhanced Pipeline Stage Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* New Suggestions Stage */}
        <NewSuggestionsCard 
          count={stats.newSuggestions}
          onViewQueue={() => handleViewQueue('new_suggestions')}
        />

        {/* Awaiting Final Approval Stage */}
        <AwaitingApprovalCard 
          count={stats.awaitingApproval}
          onViewDetails={() => handleViewQueue('awaiting_approval')}
          onViewQueue={() => handleViewQueue('awaiting_approval')}
        />

        {/* Publishing Queue Stage */}
        <PublishingQueueCard 
          count={stats.publishingQueue}
          onViewSchedule={() => console.log('View publishing schedule')}
          onViewQueue={() => handleViewQueue('publishing_queue')}
        />
      </div>

      {/* Performance Metrics - Only show if we have meaningful data */}
      {stats.totalProcessed > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              Pipeline Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-2xl font-bold text-blue-700">
                  {stats.totalProcessed > 0 ? Math.round((stats.published / stats.totalProcessed) * 100) : 0}%
                </div>
                <div className="text-sm text-blue-600">Success Rate</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="text-2xl font-bold text-green-700">{stats.published}</div>
                <div className="text-sm text-green-600">Published Articles</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-2xl font-bold text-purple-700">
                  {stats.awaitingApproval + stats.publishingQueue}
                </div>
                <div className="text-sm text-purple-600">In Progress</div>
              </div>
              <div className="text-center p-4 bg-amber-50 rounded-lg border border-amber-200">
                <div className="text-2xl font-bold text-amber-700">{stats.newSuggestions}</div>
                <div className="text-sm text-amber-600">New Ideas</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Job Queue Modal */}
      {selectedQueueStage && (
        <JobQueueModal
          stage={selectedQueueStage}
          isOpen={!!selectedQueueStage}
          onClose={handleCloseQueue}
        />
      )}
      </div>
    </div>
  );
};