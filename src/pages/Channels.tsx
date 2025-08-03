import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Youtube, 
  Plus, 
  Settings, 
  Activity,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import ProcessingStatusHeader from '@/components/admin/youtube/ProcessingStatusHeader';
import { useProcessingStatus } from '@/hooks/admin/useProcessingStatus';
import QuickChannelSetup from '@/components/admin/QuickChannelSetup';

export const Channels: React.FC = () => {
  const {
    isProcessing,
    progress,
    currentStep,
    estimatedTime,
    stats,
    error,
    isLoading,
    startProcessing,
    pauseProcessing,
    refresh
  } = useProcessingStatus();

  const [activeTab, setActiveTab] = React.useState('overview');

  return (
    <div className="space-y-6">
      {/* Processing Status Header */}
      {isLoading ? (
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          <span className="ml-2 text-white">Loading your data...</span>
        </div>
      ) : (
        <ProcessingStatusHeader
          newVideosCount={stats.newVideosCount}
          pendingCount={stats.pendingCount}
          processingCount={stats.processingCount}
          completedCount={stats.completedCount}
          isProcessing={isProcessing}
          onRefresh={refresh}
          onStartProcessing={startProcessing}
          onPauseProcessing={pauseProcessing}
        />
      )}

      {/* Error Alert */}
      {error && (
        <Card className="bg-red-500/10 border-red-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <span className="text-red-300">{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 bg-white/10">
          <TabsTrigger value="overview" className="text-white data-[state=active]:bg-blue-600">
            Overview
          </TabsTrigger>
          <TabsTrigger value="channels" className="text-white data-[state=active]:bg-blue-600">
            Channels
          </TabsTrigger>
          <TabsTrigger value="articles" className="text-white data-[state=active]:bg-blue-600">
            Articles
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-white data-[state=active]:bg-blue-600">
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Active Channels</CardTitle>
                <Youtube className="h-4 w-4 text-red-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{stats.activeChannelsCount}</div>
                <p className="text-xs text-gray-400">Monitoring for new content</p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Articles Generated</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{stats.articlesGeneratedThisMonth}</div>
                <p className="text-xs text-gray-400">This month</p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Processing Queue</CardTitle>
                <Activity className="h-4 w-4 text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{stats.totalItems}</div>
                <p className="text-xs text-gray-400">Items in queue</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    <span className="text-white">New article generated from @thecalumjohnsonshow</span>
                  </div>
                  <span className="text-gray-400 text-sm">2 minutes ago</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                    <span className="text-white">Processing video from @techchannel</span>
                  </div>
                  <span className="text-gray-400 text-sm">5 minutes ago</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                    <span className="text-white">New video detected from @businesschannel</span>
                  </div>
                  <span className="text-gray-400 text-sm">8 minutes ago</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="channels" className="space-y-6">
          <QuickChannelSetup customerId="demo-customer" />
          
          {/* Channel List */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Your Channels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                      <Youtube className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-medium">@thecalumjohnsonshow</h4>
                      <p className="text-gray-400 text-sm">Last updated: 2 hours ago</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-green-500/20 text-green-400">
                      Active
                    </Badge>
                    <Button variant="outline" size="sm">
                      <Settings className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="articles" className="space-y-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Generated Articles</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div>
                    <h4 className="text-white font-medium">How to Build a Successful Business Strategy</h4>
                    <p className="text-gray-400 text-sm">Generated from @thecalumjohnsonshow</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-green-500/20 text-green-400">
                      Published
                    </Badge>
                    <span className="text-gray-400 text-sm">2 hours ago</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Processing Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-white font-medium">Auto-processing</h4>
                    <p className="text-gray-400 text-sm">Automatically process new videos</p>
                  </div>
                  <Button variant="outline" size="sm">
                    <Settings className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}; 