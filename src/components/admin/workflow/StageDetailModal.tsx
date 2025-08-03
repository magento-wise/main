import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  BarChart3, 
  Activity, 
  Eye, 
  RefreshCw,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  Database,
  Server,
  Zap
} from 'lucide-react';

interface StageData {
  id: string;
  name: string;
  status: 'healthy' | 'warning' | 'error' | 'inactive';
  duration?: string;
  successRate?: number;
  lastActivity?: string;
  details: Record<string, any>;
  count?: number;
}

interface ErrorLog {
  timestamp: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  details?: Record<string, any>;
}

interface StageDetailModalProps {
  stage: StageData;
  children: React.ReactNode;
  onRetry?: () => void;
  onRefresh?: () => void;
}

const StageDetailModal: React.FC<StageDetailModalProps> = ({ 
  stage, 
  children, 
  onRetry,
  onRefresh 
}) => {
  const [activeTab, setActiveTab] = useState('overview');

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'error': return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'inactive': return <Clock className="w-4 h-4 text-gray-500" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-500/20 text-green-300 border-green-500/50';
      case 'warning': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50';
      case 'error': return 'bg-red-500/20 text-red-300 border-red-500/50';
      case 'inactive': return 'bg-gray-500/20 text-gray-300 border-gray-500/50';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/50';
    }
  };

  // Mock error logs - in real implementation, these would come from the API
  const errorLogs: ErrorLog[] = [
    {
      timestamp: '2024-01-15T10:30:00Z',
      message: 'API rate limit exceeded',
      severity: 'error',
      details: { endpoint: '/api/channels', limit: 100, usage: 105 }
    },
    {
      timestamp: '2024-01-15T10:15:00Z',
      message: 'Channel processing timeout',
      severity: 'warning',
      details: { channelId: 'UC123456', timeout: 30000 }
    },
    {
      timestamp: '2024-01-15T10:00:00Z',
      message: 'Successfully processed channel',
      severity: 'info',
      details: { channelId: 'UC789012', duration: 2500 }
    }
  ];

  const getMetricsCards = () => {
    const baseMetrics = [
      { 
        label: 'Success Rate', 
        value: `${stage.successRate || 0}%`, 
        icon: <TrendingUp className="w-4 h-4" />,
        trend: stage.successRate && stage.successRate > 80 ? 'up' : 'down'
      },
      { 
        label: 'Duration', 
        value: stage.duration || 'N/A', 
        icon: <Clock className="w-4 h-4" />,
        trend: 'neutral'
      },
      { 
        label: 'Items Processed', 
        value: `${stage.count || 0}`, 
        icon: <Database className="w-4 h-4" />,
        trend: 'up'
      },
      { 
        label: 'Last Activity', 
        value: stage.lastActivity ? new Date(stage.lastActivity).toLocaleTimeString() : 'N/A', 
        icon: <Activity className="w-4 h-4" />,
        trend: 'neutral'
      }
    ];

    return baseMetrics;
  };

  const getStageSpecificDetails = () => {
    switch (stage.id) {
      case 'account_setup':
        return [
          { label: 'Website Analyzed', value: stage.details.websiteAnalyzed ? 'Yes' : 'No' },
          { label: 'Setup Complete', value: stage.details.setupComplete ? 'Yes' : 'No' },
          { label: 'Onboarding Step', value: stage.details.onboardingStep || 'Not started' },
          { label: 'Industry Detected', value: stage.details.industryDetected || 'Unknown' }
        ];
      case 'channel_discovery':
        return [
          { label: 'Channels Found', value: `${stage.details.channelsFound || 0}` },
          { label: 'API Status', value: stage.details.apiStatus || 'Unknown' },
          { label: 'Processing Duration', value: stage.details.processingDuration || 'N/A' },
          { label: 'Recommendations Accuracy', value: `${stage.details.recommendationsAccuracy || 0}%` }
        ];
      case 'content_monitoring':
        return [
          { label: 'Videos Monitored', value: `${stage.details.videosMonitored || 0}` },
          { label: 'New Videos Found', value: `${stage.details.newVideosFound || 0}` },
          { label: 'Monitoring Interval', value: stage.details.monitoringInterval || 'N/A' },
          { label: 'Last Check', value: stage.details.lastCheck || 'N/A' }
        ];
      case 'content_generation':
        return [
          { label: 'Articles Generated', value: `${stage.details.articlesGenerated || 0}` },
          { label: 'Success Rate', value: `${stage.details.generationSuccessRate || 0}%` },
          { label: 'Queue Length', value: `${stage.details.queueLength || 0}` },
          { label: 'Avg Generation Time', value: stage.details.avgGenerationTime || 'N/A' }
        ];
      case 'user_review':
        return [
          { label: 'Pending Reviews', value: `${stage.details.pendingReviews || 0}` },
          { label: 'Approved Articles', value: `${stage.details.approvedArticles || 0}` },
          { label: 'Rejected Articles', value: `${stage.details.rejectedArticles || 0}` },
          { label: 'Avg Review Time', value: stage.details.avgReviewTime || 'N/A' }
        ];
      case 'publishing':
        return [
          { label: 'Published Articles', value: `${stage.details.publishedArticles || 0}` },
          { label: 'Failed Publications', value: `${stage.details.failedPublications || 0}` },
          { label: 'Scheduled Posts', value: `${stage.details.scheduledPosts || 0}` },
          { label: 'Next Publish', value: stage.details.nextPublish || 'N/A' }
        ];
      case 'performance':
        return [
          { label: 'Total Views', value: `${stage.details.totalViews || 0}` },
          { label: 'Avg Engagement', value: `${stage.details.avgEngagement || 0}%` },
          { label: 'Top Performing', value: stage.details.topPerforming || 'N/A' },
          { label: 'Last Updated', value: stage.details.lastUpdated || 'N/A' }
        ];
      default:
        return [];
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-slate-900 border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center space-x-2">
            {getStatusIcon(stage.status)}
            <span>{stage.name} - Stage Details</span>
            <Badge className={`ml-2 ${getStatusBadgeClass(stage.status)}`}>
              {stage.status}
            </Badge>
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            View detailed information and manage this workflow stage
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-slate-800 border-slate-700">
            <TabsTrigger value="overview" className="data-[state=active]:bg-slate-700">Overview</TabsTrigger>
            <TabsTrigger value="metrics" className="data-[state=active]:bg-slate-700">Metrics</TabsTrigger>
            <TabsTrigger value="logs" className="data-[state=active]:bg-slate-700">Logs</TabsTrigger>
            <TabsTrigger value="actions" className="data-[state=active]:bg-slate-700">Actions</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white text-sm flex items-center">
                    <Server className="w-4 h-4 mr-2" />
                    Stage Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {getStageSpecificDetails().map((detail, index) => (
                    <div key={index} className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">{detail.label}</span>
                      <span className="text-white font-medium">{detail.value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white text-sm flex items-center">
                    <Activity className="w-4 h-4 mr-2" />
                    Performance Overview
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-400">Current Status</span>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(stage.status)}
                      <span className="text-white font-medium capitalize">{stage.status}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-400">Success Rate</span>
                    <span className="text-white font-medium">{stage.successRate || 0}%</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-400">Processing Time</span>
                    <span className="text-white font-medium">{stage.duration || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-400">Items in Queue</span>
                    <span className="text-white font-medium">{stage.count || 0}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="metrics" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {getMetricsCards().map((metric, index) => (
                <Card key={index} className="bg-slate-800 border-slate-700">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {metric.icon}
                        <span className="text-sm text-gray-400">{metric.label}</span>
                      </div>
                      {metric.trend === 'up' && <TrendingUp className="w-4 h-4 text-green-500" />}
                      {metric.trend === 'down' && <TrendingDown className="w-4 h-4 text-red-500" />}
                    </div>
                    <div className="mt-2">
                      <span className="text-xl font-bold text-white">{metric.value}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <Eye className="w-4 h-4 mr-2" />
                  Recent Activity Logs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {errorLogs.map((log, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-slate-700/50 rounded border border-slate-600">
                      <div className="flex-shrink-0 mt-1">
                        {log.severity === 'error' && <AlertCircle className="w-4 h-4 text-red-500" />}
                        {log.severity === 'warning' && <AlertTriangle className="w-4 h-4 text-yellow-500" />}
                        {log.severity === 'info' && <CheckCircle className="w-4 h-4 text-green-500" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-white">{log.message}</span>
                          <span className="text-xs text-gray-400">
                            {new Date(log.timestamp).toLocaleString()}
                          </span>
                        </div>
                        {log.details && (
                          <div className="mt-2 text-xs text-gray-300">
                            <pre className="whitespace-pre-wrap">{JSON.stringify(log.details, null, 2)}</pre>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="actions" className="space-y-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <Zap className="w-4 h-4 mr-2" />
                  Available Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button 
                    onClick={onRefresh}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh Data
                  </Button>
                  <Button 
                    onClick={onRetry}
                    variant="outline"
                    className="border-slate-600 text-white hover:bg-slate-700"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retry Stage
                  </Button>
                  <Button 
                    variant="outline"
                    className="border-slate-600 text-white hover:bg-slate-700"
                  >
                    <BarChart3 className="w-4 h-4 mr-2" />
                    View Analytics
                  </Button>
                  <Button 
                    variant="outline"
                    className="border-slate-600 text-white hover:bg-slate-700"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    View Users
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default StageDetailModal;