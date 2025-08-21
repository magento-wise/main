import React, { useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { usePipeData, PipeFilters } from '@/hooks/usePipeData';
import { BulkActionsBar } from '@/components/pipe/BulkActionsBar';
import { MetricsWidget } from '@/components/pipe/MetricsWidget';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Play, 
  Pause, 
  RefreshCw, 
  Search, 
  Filter,
  Eye,
  EyeOff,
  Settings,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  AlertCircle,
  FileText,
  Globe,
  Calendar,
  Zap,
  Users,
  BarChart3,
  Target,
  Sparkles,
  Archive,
  Edit,
  Trash2,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  Check,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CleanApprovalService } from '@/services/CleanApprovalService';
import { TranscriptModal } from '@/components/transcript/TranscriptModal';

const Pipe: React.FC = () => {
  const { user } = useAuth();
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'compact' | 'detailed' | 'grid'>('grid');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Enhanced filters state
  const [filters, setFilters] = useState<PipeFilters>({
    search: '',
    channels: [],
    wordpressSite: '',
    status: [],
    priority: '',
    customerTier: '',
    dateRange: {
      from: null,
      to: null
    },
    workflowStage: [],
    minConfidenceScore: undefined,
    tags: []
  });

  // Use the enhanced hook
  const { data: pipeData, isLoading, error, refetch } = usePipeData(
    user?.id,
    filters,
    {
      enableRealTime: autoRefresh,
      refetchInterval: 30000,
      pageSize: 50,
      includeMetrics: true
    }
  );

  // Debug logging
  console.log('🔍 Pipe Debug Info:', {
    user: user?.id,
    userEmail: user?.email,
    isLoading,
    error: error?.message,
    pipeData: pipeData ? {
      previewsCount: pipeData.previews?.length || 0,
      articlesReadyCount: pipeData.articlesReady?.length || 0,
      scheduledCount: pipeData.scheduled?.length || 0,
      allItemsCount: pipeData.allItems?.length || 0,
      activeJobsCount: pipeData.activeJobsCount || 0
    } : null
  });

  // Simple debug alert
  if (user?.id) {
    console.log('🔍 User ID found:', user.id);
    console.log('🔍 User email:', user.email);
    console.log('🔍 User object:', user);
    // Add a simple alert to see the user ID
    if (!window.userIdShown) {
      alert(`Debug: User ID = ${user.id}, Email = ${user.email}`);
      window.userIdShown = true;
    }
  } else {
    console.log('🔍 No user ID found!');
    console.log('🔍 User object:', user);
    if (!window.userIdShown) {
      alert('Debug: No user ID found!');
      window.userIdShown = true;
    }
  }

  // Additional debug info
  console.log('🔍 User Debug Info:', {
    userId: user?.id,
    userEmail: user?.email,
    isAuthenticated: !!user,
    filters: filters
  });

  // Bulk actions
  const bulkActions = useMemo(() => [
    {
      id: 'approve',
      label: 'Approve Selected',
      icon: CheckCircle,
      action: (items: string[]) => {
        console.log('Approving items:', items);
        // Implement bulk approve logic
      }
    },
    {
      id: 'schedule',
      label: 'Schedule All',
      icon: Calendar,
      action: (items: string[]) => {
        console.log('Scheduling items:', items);
        // Implement bulk schedule logic
      }
    },
    {
      id: 'priority-high',
      label: 'Set High Priority',
      icon: Zap,
      action: (items: string[]) => {
        console.log('Setting high priority for items:', items);
        // Implement priority update logic
      }
    },
    {
      id: 'archive',
      label: 'Archive Selected',
      icon: Archive,
      action: (items: string[]) => {
        console.log('Archiving items:', items);
        // Implement bulk archive logic
      }
    }
  ], []);

  const handleItemSelect = (itemId: string) => {
    setSelectedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleSelectAll = () => {
    if (selectedItems.length === pipeData?.allItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(pipeData?.allItems.map(item => item.id) || []);
    }
  };

  const clearSelection = () => {
    setSelectedItems([]);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="bg-red-900/20 border-red-500">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6 text-red-400" />
                <div>
                  <h3 className="text-lg font-semibold text-red-400">Error Loading Pipeline Data</h3>
                  <p className="text-red-300">{error.message}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <RefreshCw className="w-6 h-6 text-purple-400 animate-spin" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Loading Pipeline Data...</h3>
                  <p className="text-purple-200">Fetching your content pipeline information</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!pipeData || (!pipeData.previews?.length && !pipeData.articlesReady?.length && !pipeData.scheduled?.length)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-purple-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">No Pipeline Data Found</h3>
                  <p className="text-purple-200">
                    {!user ? 'Please log in to view your pipeline data.' : 
                     'No articles or previews found in your pipeline. Start by adding some content!'}
                  </p>
                  {user && (
                    <div className="mt-4">
                      <Button 
                        onClick={() => refetch()} 
                        variant="outline" 
                        size="sm"
                        className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Refresh Data
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Section */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Enhanced Pipeline Dashboard</h1>
            <p className="text-purple-200">Real-time monitoring and management of your content pipeline</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-white">
              <Checkbox
                id="autoRefresh"
                checked={autoRefresh}
                onCheckedChange={(checked) => setAutoRefresh(checked as boolean)}
              />
              <label htmlFor="autoRefresh" className="text-sm">Auto-refresh</label>
            </div>
            <Button
              onClick={() => refetch()}
              disabled={isLoading}
              variant="outline"
              size="sm"
              className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              onClick={() => setShowFilters(!showFilters)}
              variant="outline"
              size="sm"
              className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
            <Button
              onClick={() => setViewMode(viewMode === 'compact' ? 'detailed' : 'compact')}
              variant="outline"
              size="sm"
              className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
            >
              {viewMode === 'compact' ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
              {viewMode === 'compact' ? 'Detailed' : 'Compact'}
            </Button>
          </div>
        </header>

        {/* Bulk Actions Bar */}
        <AnimatePresence>
          {selectedItems.length > 0 && (
            <BulkActionsBar
              selectedCount={selectedItems.length}
              actions={bulkActions}
              onClear={clearSelection}
            />
          )}
        </AnimatePresence>

        {/* Advanced Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="text-sm text-slate-300 mb-2 block">Search</label>
                      <Input
                        placeholder="Search titles, channels..."
                        value={filters.search}
                        onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-300 mb-2 block">Priority</label>
                      <Select value={filters.priority} onValueChange={(value) => setFilters(prev => ({ ...prev, priority: value }))}>
                        <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                          <SelectValue placeholder="All priorities" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All priorities</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm text-slate-300 mb-2 block">Customer Tier</label>
                      <Select value={filters.customerTier} onValueChange={(value) => setFilters(prev => ({ ...prev, customerTier: value }))}>
                        <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                          <SelectValue placeholder="All tiers" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All tiers</SelectItem>
                          <SelectItem value="premium">Premium</SelectItem>
                          <SelectItem value="pro">Pro</SelectItem>
                          <SelectItem value="basic">Basic</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm text-slate-300 mb-2 block">Min Confidence</label>
                      <Input
                        type="number"
                        min="0"
                        max="1"
                        step="0.1"
                        placeholder="0.0"
                        value={filters.minConfidenceScore || ''}
                        onChange={(e) => setFilters(prev => ({ ...prev, minConfidenceScore: parseFloat(e.target.value) || undefined }))}
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Performance Metrics */}
        {pipeData?.metrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <MetricsWidget
              title="Total Processed"
              value={pipeData.metrics.totalProcessed}
              icon={BarChart3}
              color="blue"
              subtitle="Last 30 days"
            />
            <MetricsWidget
              title="Success Rate"
              value={`${pipeData.metrics.successRate.toFixed(1)}%`}
              icon={CheckCircle}
              color="green"
              subtitle="Completion rate"
              trend="+2.1% this week"
            />
            <MetricsWidget
              title="Avg Processing Time"
              value={`${(pipeData.metrics.averageProcessingTime / 60).toFixed(1)} min`}
              icon={Clock}
              color="orange"
              subtitle="Per article"
              trend="15% faster"
            />
            <MetricsWidget
              title="Daily Publications"
              value={pipeData.metrics.dailyPublications}
              icon={Globe}
              color="purple"
              subtitle="Average"
              trend="+8% this month"
            />
          </div>
        )}

        {/* Pipeline Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          <Card className="bg-blue-900/20 border-blue-500">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-400">{pipeData?.previews.length || 0}</div>
              <div className="text-sm text-blue-300">Pending Reviews</div>
            </CardContent>
          </Card>
          <Card className="bg-orange-900/20 border-orange-500">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-400">{pipeData?.processingQueue.length || 0}</div>
              <div className="text-sm text-orange-300">In Progress</div>
            </CardContent>
          </Card>
          <Card className="bg-yellow-900/20 border-yellow-500">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-400">{pipeData?.articlesReady.length || 0}</div>
              <div className="text-sm text-yellow-300">Ready to Publish</div>
            </CardContent>
          </Card>
          <Card className="bg-purple-900/20 border-purple-500">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-400">{pipeData?.scheduled.length || 0}</div>
              <div className="text-sm text-purple-300">Scheduled</div>
            </CardContent>
          </Card>
          <Card className="bg-green-900/20 border-green-500">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-400">{pipeData?.publishedRecent.length || 0}</div>
              <div className="text-sm text-green-300">Recently Published</div>
            </CardContent>
          </Card>
          <Card className="bg-red-900/20 border-red-500">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-400">{pipeData?.failedItems.length || 0}</div>
              <div className="text-sm text-red-300">Failed</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="all" className="w-full">
          {/* View Mode Toggle */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-slate-400">View:</span>
              <div className="flex bg-slate-800 rounded-lg p-1">
                <Button
                  variant={viewMode === 'detailed' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('detailed')}
                  className={`h-8 px-3 ${viewMode === 'detailed' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  <FileText className="w-4 h-4 mr-1" />
                  List
                </Button>
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className={`h-8 px-3 ${viewMode === 'grid' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  <BarChart3 className="w-4 h-4 mr-1" />
                  Grid
                </Button>
                <Button
                  variant={viewMode === 'compact' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('compact')}
                  className={`h-8 px-3 ${viewMode === 'compact' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  <ChevronDown className="w-4 h-4 mr-1" />
                  Compact
                </Button>
              </div>
            </div>
            
            {/* Auto-refresh toggle */}
            <div className="flex items-center space-x-2">
              <span className="text-sm text-slate-400">Auto-refresh:</span>
              <Button
                variant={autoRefresh ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`h-8 px-3 ${autoRefresh ? 'bg-green-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <RefreshCw className={`w-4 h-4 mr-1 ${autoRefresh ? 'animate-spin' : ''}`} />
                {autoRefresh ? 'On' : 'Off'}
              </Button>
            </div>
          </div>

          <TabsList className="grid w-full grid-cols-6 bg-slate-800/80">
            <TabsTrigger value="all" className="data-[state=active]:bg-purple-600">All Items</TabsTrigger>
            <TabsTrigger value="pending" className="data-[state=active]:bg-blue-600">Pending</TabsTrigger>
            <TabsTrigger value="processing" className="data-[state=active]:bg-orange-600">Processing</TabsTrigger>
            <TabsTrigger value="ready" className="data-[state=active]:bg-yellow-600">Ready</TabsTrigger>
            <TabsTrigger value="scheduled" className="data-[state=active]:bg-purple-600">Scheduled</TabsTrigger>
            <TabsTrigger value="published" className="data-[state=active]:bg-green-600">Published</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6">
            <PipelineItemsList
              items={pipeData?.allItems || []}
              selectedItems={selectedItems}
              onItemSelect={handleItemSelect}
              onSelectAll={handleSelectAll}
              viewMode={viewMode}
              isLoading={isLoading}
            />
          </TabsContent>

          <TabsContent value="pending" className="mt-6">
            <PipelineItemsList
              items={pipeData?.previews || []}
              selectedItems={selectedItems}
              onItemSelect={handleItemSelect}
              onSelectAll={handleSelectAll}
              viewMode={viewMode}
              isLoading={isLoading}
            />
          </TabsContent>

          <TabsContent value="processing" className="mt-6">
            <PipelineItemsList
              items={pipeData?.processingQueue || []}
              selectedItems={selectedItems}
              onItemSelect={handleItemSelect}
              onSelectAll={handleSelectAll}
              viewMode={viewMode}
              isLoading={isLoading}
            />
          </TabsContent>

          <TabsContent value="ready" className="mt-6">
            <PipelineItemsList
              items={pipeData?.articlesReady || []}
              selectedItems={selectedItems}
              onItemSelect={handleItemSelect}
              onSelectAll={handleSelectAll}
              viewMode={viewMode}
              isLoading={isLoading}
            />
          </TabsContent>

          <TabsContent value="scheduled" className="mt-6">
            <PipelineItemsList
              items={pipeData?.scheduled || []}
              selectedItems={selectedItems}
              onItemSelect={handleItemSelect}
              onSelectAll={handleSelectAll}
              viewMode={viewMode}
              isLoading={isLoading}
            />
          </TabsContent>

          <TabsContent value="published" className="mt-6">
            <PipelineItemsList
              items={pipeData?.publishedRecent || []}
              selectedItems={selectedItems}
              onItemSelect={handleItemSelect}
              onSelectAll={handleSelectAll}
              viewMode={viewMode}
              isLoading={isLoading}
            />
          </TabsContent>
        </Tabs>

        {/* WordPress Sites Status */}
        {pipeData?.wordPressSites && pipeData.wordPressSites.length > 0 && (
          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">WordPress Sites</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pipeData.wordPressSites.map((site) => (
                  <div key={site.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                    <div>
                      <h4 className="text-white font-medium">{site.site_name}</h4>
                      <p className="text-slate-400 text-sm">{site.base_url}</p>
                    </div>
                    <Badge 
                      variant={site.connection_status === 'connected' ? 'default' : 'destructive'}
                      className={site.connection_status === 'connected' ? 'bg-green-600' : 'bg-red-600'}
                    >
                      {site.connection_status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

// Pipeline Items List Component
interface PipelineItemsListProps {
  items: any[];
  selectedItems: string[];
  onItemSelect: (itemId: string) => void;
  onSelectAll: () => void;
  viewMode: 'compact' | 'detailed' | 'grid';
  isLoading: boolean;
}

const PipelineItemsList: React.FC<PipelineItemsListProps> = ({
  items,
  selectedItems,
  onItemSelect,
  onSelectAll,
  viewMode,
  isLoading
}) => {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading pipeline data...</div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
        <CardContent className="p-8 text-center">
          <FileText className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No items found</h3>
          <p className="text-slate-400">Try adjusting your filters or check back later.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Select All Header */}
      <div className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-lg">
        <Checkbox
          checked={selectedItems.length === items.length && items.length > 0}
          onCheckedChange={onSelectAll}
        />
        <span className="text-white font-medium">
          {selectedItems.length} of {items.length} selected
        </span>
      </div>

      {/* Items List/Grid */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((item) => (
            <PipelineItemCard
              key={item.id}
              item={item}
              isSelected={selectedItems.includes(item.id)}
              onSelect={() => onItemSelect(item.id)}
              viewMode={viewMode}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <PipelineItemCard
              key={item.id}
              item={item}
              isSelected={selectedItems.includes(item.id)}
              onSelect={() => onItemSelect(item.id)}
              viewMode={viewMode}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Pipeline Item Card Component
interface PipelineItemCardProps {
  item: any;
  isSelected: boolean;
  onSelect: () => void;
  viewMode: 'compact' | 'detailed' | 'grid';
}

const PipelineItemCard: React.FC<PipelineItemCardProps> = ({
  item,
  isSelected,
  onSelect,
  viewMode
}) => {
  const [isApproving, setIsApproving] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const { user } = useAuth();

  // Check if user is admin (yacov@ygl.co.il)
  const isAdmin = user?.email === 'yacov@ygl.co.il';

  const handleApprove = async () => {
    if (isApproving) return;
    
    setIsApproving(true);
    try {
      const result = await CleanApprovalService.approveAndGenerate(item.id, user?.id);
      if (result.success) {
        // The service will show success toast
        console.log('✅ Preview approved successfully:', result);
      } else {
        console.error('❌ Approval failed:', result.message);
      }
    } catch (error) {
      console.error('❌ Approval error:', error);
    } finally {
      setIsApproving(false);
    }
  };
  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      pending: 'bg-yellow-500',
      approved: 'bg-green-500',
      rejected: 'bg-red-500',
      generating: 'bg-blue-500',
      ready: 'bg-green-500',
      scheduled: 'bg-purple-500',
      published: 'bg-green-500',
      failed: 'bg-red-500'
    };
    return colorMap[status] || 'bg-gray-500';
  };

  const getPriorityColor = (priority: string) => {
    const colorMap: Record<string, string> = {
      high: 'bg-red-500',
      medium: 'bg-yellow-500',
      low: 'bg-green-500'
    };
    return colorMap[priority] || 'bg-gray-500';
  };

  return (
    <Card className={`bg-slate-800/80 backdrop-blur border-slate-700 hover:border-purple-500 transition-all duration-200 ${isSelected ? 'ring-2 ring-purple-500' : ''}`}>
      <CardContent className="p-4">
        {viewMode === 'grid' ? (
          // Grid View Layout (similar to dashboard)
          <div className="space-y-3">
            {/* Checkbox positioned absolutely */}
            <div className="relative">
              <Checkbox 
                checked={isSelected} 
                onCheckedChange={onSelect} 
                className="absolute top-2 left-2 z-10 bg-black/50 rounded"
              />
              
              {/* YouTube Thumbnail with Gradient Shadow */}
              {item.video_id && (
                <div className="relative w-full">
                  <img 
                    src={`https://img.youtube.com/vi/${item.video_id}/hqdefault.jpg`}
                    alt="YouTube thumbnail"
                    className="w-full h-32 object-cover rounded-lg"
                    onError={(e) => {
                      // Fallback to default thumbnail if hqdefault fails
                      e.currentTarget.src = `https://img.youtube.com/vi/${item.video_id}/default.jpg`;
                    }}
                  />
                  {/* Gray-black gradient overlay on 50% of height */}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-900/40 to-black/80 rounded-lg"></div>
                  <button
                    onClick={() => window.open(`https://www.youtube.com/watch?v=${item.video_id}`, '_blank')}
                    className="absolute top-2 right-2 bg-blue-500 hover:bg-blue-600 text-white text-xs px-2 py-1 rounded-full transition-colors duration-200 cursor-pointer flex items-center gap-1"
                    title="Click to open YouTube video"
                  >
                    <Play className="h-3 w-3" />
                    YouTube
                  </button>
                </div>
              )}
            </div>
            
            {/* Content below thumbnail */}
            <div className="space-y-2">
              <div className="flex items-start justify-between">
                <h3 className="text-white font-medium text-sm leading-tight line-clamp-2">
                  {item.title || item.suggested_title}
                </h3>
              </div>
              
              {/* Status and Priority Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className={`w-2 h-2 rounded-full ${getStatusColor(item.status || item.workflow_stage)}`}></div>
                <Badge variant="outline" className="text-xs">
                  {item.status || item.workflow_stage}
                </Badge>
                {item.priority && (
                  <Badge variant="outline" className="text-xs">
                    <div className={`w-2 h-2 rounded-full ${getPriorityColor(item.priority)} mr-1`}></div>
                    {item.priority}
                  </Badge>
                )}
              </div>
              
              {/* Channel and Date Info */}
              <div className="text-xs text-slate-400 space-y-1">
                <div className="flex items-center gap-1">
                  <Play className="h-3 w-3" />
                  <span className="truncate">{item.channel_name || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>{new Date(item.created_at).toLocaleDateString()}</span>
                </div>
                {item.ai_confidence_score && (
                  <div className="flex items-center gap-1">
                    <Target className="h-3 w-3" />
                    <span>{(item.ai_confidence_score * 100).toFixed(1)}% confidence</span>
                  </div>
                )}
              </div>
              
              {/* Action Buttons */}
              <div className="flex items-center gap-1 pt-2">
                {/* Approve Button - Only show for pending previews */}
                {(item.status === 'pending' || item.workflow_stage === 'pending') && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleApprove}
                    disabled={isApproving}
                    className="text-green-400 hover:text-green-300 hover:bg-green-500/20 h-8 w-8 p-0"
                    title="Approve and generate full article"
                  >
                    {isApproving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                  </Button>
                )}
                
                {/* Transcript Button - Only show for admin */}
                {isAdmin && item.video_id && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setShowTranscript(true)}
                    className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 h-8 w-8 p-0"
                    title="View transcript"
                  >
                    <FileText className="w-4 h-4" />
                  </Button>
                )}
                
                <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white h-8 w-8 p-0">
                  <Eye className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white h-8 w-8 p-0">
                  <Edit className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white h-8 w-8 p-0">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          // List/Detailed View Layout
          <div className="flex items-start gap-4">
            <Checkbox checked={isSelected} onCheckedChange={onSelect} className="mt-1" />
            
            {/* YouTube Thumbnail with Gradient Shadow */}
            {item.video_id && (
              <div className="relative w-24 h-16 flex-shrink-0">
                <img 
                  src={`https://img.youtube.com/vi/${item.video_id}/hqdefault.jpg`}
                  alt="YouTube thumbnail"
                  className="w-full h-full object-cover rounded-lg"
                  onError={(e) => {
                    // Fallback to default thumbnail if hqdefault fails
                    e.currentTarget.src = `https://img.youtube.com/vi/${item.video_id}/default.jpg`;
                  }}
                />
                {/* Gray-black gradient overlay on 50% of height */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-900/40 to-black/80 rounded-lg"></div>
                <button
                  onClick={() => window.open(`https://www.youtube.com/watch?v=${item.video_id}`, '_blank')}
                  className="absolute top-1 right-1 bg-blue-500 hover:bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full transition-colors duration-200 cursor-pointer flex items-center gap-1"
                  title="Click to open YouTube video"
                >
                  <Play className="h-2 w-2" />
                  <span className="text-xs">YT</span>
                </button>
              </div>
            )}
            
            {viewMode === 'detailed' ? (
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-white font-medium flex-1">{item.title || item.suggested_title}</h3>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(item.status || item.workflow_stage)}`}></div>
                    <Badge variant="outline" className="text-xs">
                      {item.status || item.workflow_stage}
                    </Badge>
                    {item.priority && (
                      <Badge variant="outline" className="text-xs">
                        <div className={`w-2 h-2 rounded-full ${getPriorityColor(item.priority)} mr-1`}></div>
                        {item.priority}
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-slate-400">
                  <div>
                    <span className="font-medium">Channel:</span> {item.channel_name || 'N/A'}
                  </div>
                  <div>
                    <span className="font-medium">Created:</span> {new Date(item.created_at).toLocaleDateString()}
                  </div>
                  {item.ai_confidence_score && (
                    <div>
                      <span className="font-medium">Confidence:</span> {(item.ai_confidence_score * 100).toFixed(1)}%
                    </div>
                  )}
                  {item.word_count && (
                    <div>
                      <span className="font-medium">Words:</span> {item.word_count}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-white font-medium">{item.title || item.suggested_title}</h3>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(item.status || item.workflow_stage)}`}></div>
                    <Badge variant="outline" className="text-xs">
                      {item.status || item.workflow_stage}
                    </Badge>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              {/* Approve Button - Only show for pending previews */}
              {(item.status === 'pending' || item.workflow_stage === 'pending') && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleApprove}
                  disabled={isApproving}
                  className="text-green-400 hover:text-green-300 hover:bg-green-500/20"
                  title="Approve and generate full article"
                >
                  {isApproving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </Button>
              )}
              
              {/* Transcript Button - Only show for admin */}
              {isAdmin && item.video_id && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowTranscript(true)}
                  className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"
                  title="View transcript"
                >
                  <FileText className="w-4 h-4" />
                </Button>
              )}
              
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                <Eye className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                <Edit className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
      
      {/* Transcript Modal */}
      <TranscriptModal
        isOpen={showTranscript}
        onClose={() => setShowTranscript(false)}
        videoId={item.video_id}
        videoTitle={item.title || item.suggested_title}
        channelName={item.channel_name}
      />
    </Card>
  );
};

export default Pipe;
