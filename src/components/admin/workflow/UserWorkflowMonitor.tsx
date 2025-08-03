import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useUserWorkflowData } from '@/hooks/useUserWorkflowData';
import { 
  ArrowLeft, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle,
  Clock,
  Play,
  Pause,
  Settings,
  Eye,
  Activity,
  Users,
  FileText,
  Upload,
  MessageSquare,
  Globe
} from 'lucide-react';

interface StageData {
  id: string;
  name: string;
  status: 'healthy' | 'warning' | 'error' | 'inactive';
  count: number;
  duration?: string;
  successRate?: number;
  lastActivity?: string;
  details: Record<string, any>;
  metrics?: {
    total: number;
    processed: number;
    failed: number;
    avgProcessingTime?: number;
  };
}

const UserWorkflowMonitor = ({ userId }: { userId: string }) => {
  const navigate = useNavigate();
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  
  const { data: workflowData, isLoading, error, refetch } = useUserWorkflowData(userId || '');

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        refetch();
        setLastUpdated(new Date());
      }, 30000); // 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh, refetch]);

  const handleManualRefresh = () => {
    refetch();
    setLastUpdated(new Date());
  };

  const getSystemStatus = () => {
    if (!workflowData) return { status: 'Unknown', color: 'bg-gray-500' };
    
    const stages = workflowData.stages;
    const errorStages = stages.filter(s => s.status === 'error').length;
    const warningStages = stages.filter(s => s.status === 'warning').length;
    
    if (errorStages > 0) return { status: 'Critical', color: 'bg-red-500' };
    if (warningStages > 0) return { status: 'Warning', color: 'bg-yellow-500' };
    return { status: 'Healthy', color: 'bg-green-500' };
  };

  const getStageIcon = (stage: StageData) => {
    switch (stage.id) {
      case 'account_setup': return <Settings className="w-4 h-4" />;
      case 'channel_discovery': return <Eye className="w-4 h-4" />;
      case 'content_monitoring': return <Activity className="w-4 h-4" />;
      case 'content_generation': return <FileText className="w-4 h-4" />;
      case 'user_review': return <MessageSquare className="w-4 h-4" />;
      case 'publishing': return <Globe className="w-4 h-4" />;
      case 'performance': return <Activity className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-500';
      case 'warning': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      case 'inactive': return 'bg-gray-500';
      default: return 'bg-blue-500';
    }
  };

  const getStatusText = (stage: StageData) => {
    switch (stage.status) {
      case 'healthy': return stage.count > 0 ? `Active (${stage.count})` : 'Ready';
      case 'warning': return stage.count > 0 ? `Issues (${stage.count})` : 'Needs attention';
      case 'error': return stage.count > 0 ? `Failed (${stage.count})` : 'Error';
      case 'inactive': return 'Inactive';
      default: return 'Unknown';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading workflow data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-red-300 text-xl">Error: {error.message}</div>
      </div>
    );
  }

  const systemStatus = getSystemStatus();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/users')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Users
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white">User Workflow Monitor</h1>
              <p className="text-white/80">Real-time processing status and system health</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className={`px-3 py-1 rounded-full text-white text-sm ${systemStatus.color}`}>
              {systemStatus.status}
            </div>
            <Button
              variant="outline"
              onClick={handleManualRefresh}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* User Info Card */}
        {workflowData && (
          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white">{workflowData.user.name}</CardTitle>
                  <p className="text-white/80">{workflowData.user.email}</p>
                </div>
                <div className="flex items-center space-x-6 text-white/80">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{workflowData.user.totalArticles}</div>
                    <div className="text-sm">Total Articles</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{workflowData.user.successRate}%</div>
                    <div className="text-sm">Success Rate</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{workflowData.user.registeredDays}</div>
                    <div className="text-sm">Days Active</div>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>
        )}

        {/* Workflow Stages */}
        <div className="grid grid-cols-1 xl:grid-cols-7 gap-4">
          {workflowData?.stages.map((stage) => (
            <Card key={stage.id} className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getStageIcon(stage)}
                    <CardTitle className="text-white text-sm">{stage.name}</CardTitle>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(stage.status)}`} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-white/80">Status</span>
                    <Badge variant="outline" className="text-white border-white/20">
                      {getStatusText(stage)}
                    </Badge>
                  </div>
                  
                  {stage.duration && (
                    <div className="flex justify-between text-sm">
                      <span className="text-white/80">Duration</span>
                      <span className="text-white">{stage.duration}</span>
                    </div>
                  )}
                  
                  {stage.successRate && (
                    <div className="flex justify-between text-sm">
                      <span className="text-white/80">Success Rate</span>
                      <span className="text-white">{stage.successRate}%</span>
                    </div>
                  )}
                  
                  {stage.lastActivity && (
                    <div className="flex justify-between text-sm">
                      <span className="text-white/80">Last Activity</span>
                      <span className="text-white">{stage.lastActivity}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex space-x-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs px-2 py-1"
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    View
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs px-2 py-1"
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Retry
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Auto-refresh controls */}
        <div className="flex items-center justify-between text-white/80 text-sm">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded"
              />
              <span>Auto-refresh (30s)</span>
            </div>
            <div>Last updated: {lastUpdated.toLocaleTimeString()}</div>
          </div>
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4" />
            <span>Real-time monitoring active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserWorkflowMonitor;