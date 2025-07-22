
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usePipelineData } from '@/services/PipelineDataService';
import { 
  Play, 
  Clock, 
  Zap, 
  Eye, 
  Calendar, 
  Plus, 
  Search, 
  Filter,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
  Loader,
  Settings,
  Database,
  Activity,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { SystemHealthIndicator } from '@/components/dashboard/SystemHealthIndicator';
import ArticleWorkflowCard from './ArticleWorkflowCard';
import ContentPreviewCard from './ContentPreviewCard';
import PipelineStageIndicator from './PipelineStageIndicator';
import { usePipelineTransitions } from '@/hooks/usePipelineTransitions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usePipelineData } from '@/services/PipelineDataService';
import { 
  Play, 
  Clock, 
  Zap, 
  Eye, 
  Calendar, 
  Plus, 
  Search, 
  Filter,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
  Loader,
  Settings,
  Database,
  Activity,
  Sparkles
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { SystemHealthIndicator } from '@/components/dashboard/SystemHealthIndicator';
import ArticleWorkflowCard from './ArticleWorkflowCard';
import ContentPreviewCard from './ContentPreviewCard';
import PipelineStageIndicator from './PipelineStageIndicator';
import { usePipelineTransitions } from '@/hooks/usePipelineTransitions';

const PipelineDashboard = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannel, setSelectedChannel] = useState('all');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [isTransitionPanelOpen, setIsTransitionPanelOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { user } = useAuth();

  const { transitionState, initiateTransition } = usePipelineTransitions(
    'awaiting_review',
    (newStage, oldStage) => {
      console.log(`Article transitioned from ${oldStage} to ${newStage}`);
      refresh(); // Refresh data after transition
    }
  );
  
  // Use real pipeline data service
  const { 
    overview, 
    items, 
    tables, 
    mappings, 
    loading, 
    error, 
    lastUpdated,
    refresh 
  } = usePipelineData();

  // Group items by stage for kanban display
  const groupedItems = items.reduce((acc, item) => {
    const stage = item.stage || 'unknown';
    if (!acc[stage]) acc[stage] = [];
    acc[stage].push(item);
    return acc;
  }, {} as Record<string, typeof items>);

  // Define stage configurations
  const stageConfig = {
    awaiting_review: { name: 'Awaiting Review', color: 'orange', icon: Eye },
    final_approval: { name: 'Awaiting Final Approval', color: 'purple', icon: CheckCircle },
    publishing: { name: 'Publishing Queue', color: 'indigo', icon: Zap },
    complete: { name: 'Recently Published', color: 'green', icon: CheckCircle },
    unknown: { name: 'Processing & Generation', color: 'gray', icon: Activity }
  };

  const stages = Object.keys(stageConfig);

  const getThumbnailClass = (stage: string) => {
    const classes = {
      awaiting_review: 'bg-gradient-to-br from-orange-500 to-orange-700',
      final_approval: 'bg-gradient-to-br from-purple-500 to-purple-700',
      publishing: 'bg-gradient-to-br from-indigo-500 to-indigo-700',
      complete: 'bg-gradient-to-br from-green-500 to-green-700',
      unknown: 'bg-gradient-to-br from-gray-500 to-gray-700'
    };
    return classes[stage] || classes['unknown'];
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'ready': <Badge className="bg-green-500/20 text-green-400 border-green-500/20">Ready</Badge>,
      'extracting': <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/20 animate-pulse">Extracting...</Badge>,
      'generating': <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/20 animate-pulse">Generating...</Badge>,
      'review': <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/20">Review</Badge>,
      'needs-review': <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/20">Needs Review</Badge>,
      'scheduled': <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/20">Scheduled</Badge>,
      'publishing': <Badge className="bg-green-500/20 text-green-400 border-green-500/20 animate-pulse">Publishing...</Badge>
    };
    return badges[status] || badges['ready'];
  };

  const handleDeleteAllContent = async () => {
    if (!user) return;
    
    const confirmed = window.confirm(
      'Are you sure you want to delete ALL articles and previews from your pipeline? This action cannot be undone.'
    );
    
    if (!confirmed) return;

    setIsDeleting(true);
    
    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customer) {
        // Delete all articles for this customer
        const { error: articlesError } = await supabase
          .from('articles')
          .delete()
          .eq('customer_id', customer.id);

        if (articlesError) throw articlesError;
      }

      // Delete all article previews for this user
      const { error: previewsError } = await supabase
        .from('article_previews')
        .delete()
        .eq('user_id', user.id);

      if (previewsError) throw previewsError;

      toast({
        title: "Pipeline Cleared",
        description: "All articles and previews have been deleted from your pipeline.",
      });

      // Refresh the data
      refresh();
      
    } catch (error) {
      console.error('Error deleting content:', error);
      toast({
        title: "Error",
        description: "Failed to delete content. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Content Generation Pipeline</h1>
            <p className="text-gray-300 text-lg">Transform YouTube videos into authority-building articles</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="w-4 h-4 mr-2" />
              Add YouTube URL
            </Button>
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
              Fetch Latest Videos
            </Button>
            <Button
              onClick={handleDeleteAllContent}
              disabled={isDeleting}
              variant="destructive"
              size="sm"
              className="bg-red-500/20 hover:bg-red-500/30 text-red-100 border-red-400/20"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleting ? 'Clearing...' : 'Clear All Pipeline'}
            </Button>
            <SystemHealthIndicator />
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Items</p>
                  <p className="text-2xl font-bold text-white">{overview.total}</p>
                </div>
                <Database className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Recent Activity</p>
                  <p className="text-2xl font-bold text-white">{overview.recentActivity}</p>
                </div>
                <Activity className="w-8 h-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Processing Progress</p>
                  <p className="text-2xl font-bold text-white">{overview.processingProgress}%</p>
                </div>
                <Zap className="w-8 h-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Tables Found</p>
                  <p className="text-2xl font-bold text-white">{tables.length}</p>
                </div>
                <Settings className="w-8 h-8 text-indigo-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search videos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/20 text-white placeholder-gray-400"
            />
          </div>
          <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
            <Filter className="w-4 h-4 mr-2" />
            Channel Filter
          </Button>
        </div>
      </div>

      {/* Pipeline Kanban Board */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader className="w-8 h-8 text-white animate-spin mr-2" />
          <span className="text-white">Discovering pipeline data...</span>
        </div>
      ) : error ? (
        <Card className="bg-red-500/20 border-red-500/20 p-6 text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <Button onClick={refresh} variant="outline" className="border-red-500/20 text-red-400">
            Retry Discovery
          </Button>
        </Card>
      ) : (
        <div className="relative">
          {/* Flowing Arrow Animation Layer */}
          <div className="absolute inset-0 hidden lg:block pointer-events-none">
            {stages.slice(0, -1).map((stage, index) => (
              <div
                key={`arrow-${stage}`}
                className="absolute top-1/2 transform -translate-y-1/2"
                style={{
                  left: `${((index + 1) * (100 / stages.length)) - (50 / stages.length)}%`,
                  zIndex: 1
                }}
              >
                <div className="flex items-center">
                  {/* Flowing dots animation */}
                  <div className="relative w-16 h-1 overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/60 to-transparent animate-pulse">
                       <div className="absolute left-0 top-0 w-2 h-1 bg-blue-400 rounded-full animate-flow-right"></div>
                       <div className="absolute left-4 top-0 w-1 h-1 bg-blue-300 rounded-full animate-flow-right delay-300"></div>
                       <div className="absolute left-8 top-0 w-1 h-1 bg-blue-200 rounded-full animate-flow-right delay-700"></div>
                    </div>
                  </div>
                  {/* Arrow head */}
                  <div className="w-0 h-0 border-l-[8px] border-l-blue-400 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>

          <div className={`grid grid-cols-1 ${stages.length <= 3 ? 'lg:grid-cols-3' : stages.length <= 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-6'} gap-6 mb-8 relative z-10`}>
            {stages.map((stage) => {
            const stageItems = groupedItems[stage] || [];
            const config = stageConfig[stage];
            const IconComponent = config.icon;
            
            return (
              <div key={stage} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white flex items-center">
                    <div className={`w-3 h-3 bg-${config.color}-500 rounded-full mr-2`}></div>
                    {config.name}
                    {stage === 'publishing' && stageItems.length > 0 && (
                      <div className="ml-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                        {stageItems.length}
                      </div>
                    )}
                  </h3>
                  <Badge className={`bg-${config.color}-500/20 text-${config.color}-400`}>
                    {stageItems.length}
                  </Badge>
                </div>
                
                {stageItems.map((item) => {
                  const isSelected = selectedArticleId === item.id;
                  
                  return (
                    <div 
                      key={item.id}
                      className={`transition-all duration-300 ${
                        isSelected ? 'ring-2 ring-blue-400/50 scale-105 shadow-lg' : ''
                      }`}
                      onClick={() => {
                        setSelectedArticleId(item.id);
                        setIsTransitionPanelOpen(true);
                      }}
                    >
                      {// Use ContentPreviewCard for awaiting_review stage
                      stage === 'awaiting_review' ? (
                        <ContentPreviewCard
                          item={item.metadata.originalData}
                          onUpdate={() => {
                            refresh();
                            // Simulate stage transition when updating
                            initiateTransition('awaiting_review', 'final_approval');
                          }}
                        />
                      ) : 
                      // Use ArticleWorkflowCard for final_approval stage
                      stage === 'final_approval' && user ? (
                        <ArticleWorkflowCard
                          article={item.metadata.originalData}
                          userId={user.id}
                          onUpdate={() => {
                            refresh();
                            // Simulate stage transition when updating
                            initiateTransition('final_approval', 'publishing');
                          }}
                        />
                      ) : (
                        <Card className={`bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer ${
                          isSelected ? 'ring-2 ring-blue-400/50 bg-white/15' : ''
                        }`}>
                          <CardContent className="p-4">
                            <div className={`w-full h-24 ${getThumbnailClass(stage)} rounded-lg mb-3 flex items-center justify-center group relative overflow-hidden`}>
                              <IconComponent className="w-6 h-6 text-white" />
                              
                              {/* Processing animation overlay */}
                              {transitionState.isTransitioning && isSelected && (
                                <div className="absolute inset-0 bg-blue-500/30 flex items-center justify-center">
                                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                                </div>
                              )}
                              
                              {item.progress && item.progress > 0 && item.progress < 100 && (
                                <div className="absolute bottom-1 left-1 right-1">
                                  <div className="w-full bg-black/30 rounded-full h-1">
                                    <div 
                                      className="bg-white h-1 rounded-full transition-all duration-300"
                                      style={{ width: `${item.progress}%` }}
                                    ></div>
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="space-y-2">
                              <h4 className="text-white text-sm font-medium line-clamp-2">
                                {item.title}
                              </h4>
                              <div className="flex items-center justify-between text-xs text-gray-400">
                                <span>{item.channelName || 'Unknown Channel'}</span>
                                <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                              </div>
                              {item.progress !== undefined && (
                                <div className="space-y-1">
                                  <div className="flex justify-between text-xs text-gray-400">
                                    <span>{item.status}</span>
                                    <span>{item.progress}%</span>
                                  </div>
                                </div>
                              )}
                              <div className="flex items-center justify-between">
                                <Badge className={`bg-${config.color}-500/20 text-${config.color}-400`}>
                                  {item.status}
                                </Badge>
                                {isSelected && (
                                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  );
                })}
                
                {stageItems.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <IconComponent className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No items in {config.name.toLowerCase()}</p>
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* Stage Transition Panel */}
      {isTransitionPanelOpen && selectedArticleId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-xl border border-white/10 shadow-2xl max-w-md w-full max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Pipeline Progress</h3>
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={() => setIsTransitionPanelOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </Button>
            </div>
            <div className="p-4 overflow-y-auto">
              <PipelineStageIndicator
                currentStage={transitionState.currentStage}
                previousStage={transitionState.previousStage}
                progress={transitionState.progress}
                isTransitioning={transitionState.isTransitioning}
                articleTitle={
                  items.find(item => item.id === selectedArticleId)?.title ||
                  items.find(item => item.id === selectedArticleId)?.metadata?.originalData?.suggested_title ||
                  'Article'
                }
                onTransitionComplete={() => {
                  console.log('Transition completed for article:', selectedArticleId);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Status Bar */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10 fixed bottom-4 left-4 right-4 mx-auto max-w-6xl">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-6 text-sm text-gray-300">
              <span>Pipeline Status: <span className="text-green-400">{error ? 'Error' : 'Active'}</span></span>
              <span>Total Items: <span className="text-blue-400">{overview.total}</span></span>
              <span>Tables: <span className="text-purple-400">{tables.length} discovered</span></span>
              <span>Last Updated: <span className="text-gray-400">{lastUpdated.toLocaleTimeString()}</span></span>
              {transitionState.isTransitioning && (
                <span className="flex items-center">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse mr-2"></div>
                  <span className="text-blue-400">Processing transition...</span>
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <Button size="sm" onClick={refresh} variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Activity className="w-4 h-4 mr-2" />
                Refresh Data
              </Button>
              <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Settings className="w-4 h-4 mr-2" />
                Pipeline Settings
              </Button>
              {selectedArticleId && (
                <Button 
                  size="sm" 
                  onClick={() => setIsTransitionPanelOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  View Progress
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PipelineDashboard;
