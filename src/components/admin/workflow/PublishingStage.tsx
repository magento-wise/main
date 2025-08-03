import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle, Clock, AlertTriangle, Rocket, Eye, RotateCcw, AlertCircle, BarChart3 } from 'lucide-react';

interface StageData {
  id: string;
  name: string;
  status: 'healthy' | 'warning' | 'error' | 'inactive';
  duration?: string;
  successRate?: number;
  lastActivity?: string;
  details: Record<string, any>;
}

interface PublishingStageProps {
  data: StageData;
}

const PublishingStage: React.FC<PublishingStageProps> = ({ data }) => {
  const getStatusIcon = () => {
    switch (data.status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      case 'inactive':
        return <Clock className="w-4 h-4 text-gray-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (data.status) {
      case 'healthy':
        return 'bg-green-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'error':
        return 'bg-red-500';
      case 'inactive':
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    if (data.details.publishedSuccessfully > 0) {
      return `Published Successfully (${data.details.publishedSuccessfully})`;
    } else if (data.details.queuedForPublishing > 0) {
      return 'Publishing Active';
    } else if (data.status === 'warning') {
      return 'Publishing Issues';
    } else if (data.status === 'error') {
      return 'Publishing Failed';
    } else {
      return 'Ready to Publish';
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-white flex items-center">
            <Rocket className="w-4 h-4 mr-2" />
            Stage 6: Publishing
          </CardTitle>
          <Badge variant="outline" className={`${getStatusColor()} text-white border-white/20 text-xs`}>
            {data.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status */}
        <div className="flex items-center space-x-2">
          {getStatusIcon()}
          <span className="text-sm text-white">{getStatusText()}</span>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-gray-400">Duration</p>
            <p className="text-white font-semibold">{data.duration}</p>
          </div>
          <div>
            <p className="text-gray-400">Success Rate</p>
            <p className="text-white font-semibold">{data.successRate}%</p>
          </div>
          <div>
            <p className="text-gray-400">Queued</p>
            <p className="text-white font-semibold">{data.details.queuedForPublishing}</p>
          </div>
          <div>
            <p className="text-gray-400">Published</p>
            <p className="text-white font-semibold">{data.details.publishedSuccessfully}</p>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400">WordPress Connected</span>
            <span className={`font-semibold ${data.details.wordpressConnected ? 'text-green-400' : 'text-red-400'}`}>
              {data.details.wordpressConnected ? '✓' : '✗'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400">Publishing Success Rate</span>
            <span className="text-white font-semibold">{data.details.publishingSuccessRate}%</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400">Last Published</span>
            <span className="text-white font-semibold">
              {data.details.lastPublished ? new Date(data.details.lastPublished).toLocaleString() : 'N/A'}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-2">
          <Button size="sm" variant="outline" className="text-xs px-2 py-1 h-7 text-white border-white/20 hover:bg-white/10">
            <Eye className="w-3 h-3 mr-1" />
            View Logs
          </Button>
          <Button size="sm" variant="outline" className="text-xs px-2 py-1 h-7 text-white border-white/20 hover:bg-white/10">
            <RotateCcw className="w-3 h-3 mr-1" />
            Retry
          </Button>
          <Button size="sm" variant="outline" className="text-xs px-2 py-1 h-7 text-white border-white/20 hover:bg-white/10">
            <BarChart3 className="w-3 h-3 mr-1" />
            Analytics
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PublishingStage;