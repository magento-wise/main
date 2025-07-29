import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Play, 
  Pause, 
  RefreshCw, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Zap,
  Activity,
  Loader2,
  TrendingUp,
  Eye
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface ProcessingStatusHeaderProps {
  newVideosCount?: number;
  pendingCount?: number;
  processingCount?: number;
  completedCount?: number;
  isProcessing?: boolean;
  onRefresh?: () => void;
  onStartProcessing?: () => void;
  onPauseProcessing?: () => void;
}

const ProcessingStatusHeader: React.FC<ProcessingStatusHeaderProps> = ({
  newVideosCount = 37,
  pendingCount = 18,
  processingCount = 5,
  completedCount = 12,
  isProcessing = false,
  onRefresh,
  onStartProcessing,
  onPauseProcessing
}) => {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [estimatedTime, setEstimatedTime] = useState('');

  // Simulate progress updates when processing
  useEffect(() => {
    if (isProcessing) {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            setCurrentStep('Finalizing...');
            return 100;
          }
          const newProgress = prev + Math.random() * 5;
          if (newProgress < 30) setCurrentStep('Analyzing videos...');
          else if (newProgress < 60) setCurrentStep('Generating content...');
          else if (newProgress < 90) setCurrentStep('Creating articles...');
          else setCurrentStep('Finalizing...');
          return newProgress;
        });
      }, 2000);

      return () => clearInterval(interval);
    } else {
      setProgress(0);
      setCurrentStep('');
    }
  }, [isProcessing]);

  // Calculate estimated time based on queue size
  useEffect(() => {
    const totalItems = newVideosCount + pendingCount;
    const estimatedMinutes = Math.ceil(totalItems * 2.5); // ~2.5 minutes per item
    const hours = Math.floor(estimatedMinutes / 60);
    const minutes = estimatedMinutes % 60;
    
    if (hours > 0) {
      setEstimatedTime(`${hours}h ${minutes}m`);
    } else {
      setEstimatedTime(`${minutes}m`);
    }
  }, [newVideosCount, pendingCount]);

  const totalItems = newVideosCount + pendingCount + processingCount + completedCount;
  const activeItems = newVideosCount + pendingCount + processingCount;

  return (
    <div className="space-y-4">
      {/* Main Status Header */}
      <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Activity className={`w-6 h-6 ${isProcessing ? 'text-blue-400 animate-pulse' : 'text-gray-400'}`} />
                <CardTitle className="text-white text-xl">
                  New Videos Detected
                </CardTitle>
              </div>
              
              {/* Status Badges */}
              <div className="flex items-center space-x-3">
                <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30">
                  🆕 {newVideosCount} New
                </Badge>
                <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                  ⏳ {pendingCount} Pending
                </Badge>
                {processingCount > 0 && (
                  <Badge variant="secondary" className="bg-blue-500/20 text-blue-400 border-blue-500/30 animate-pulse">
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                    {processingCount} Processing
                  </Badge>
                )}
                {completedCount > 0 && (
                  <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30">
                    ✅ {completedCount} Completed
                  </Badge>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-3">
              {isProcessing ? (
                <Button
                  onClick={onPauseProcessing}
                  variant="outline"
                  className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
                >
                  <Pause className="w-4 h-4 mr-2" />
                  Pause Processing
                </Button>
              ) : (
                <Button
                  onClick={onStartProcessing}
                  disabled={activeItems === 0}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Processing
                </Button>
              )}
              
              <Button
                onClick={onRefresh}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Processing Progress */}
        {isProcessing && (
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-300">{currentStep}</span>
                <span className="text-gray-400">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Estimated time remaining: {estimatedTime}</span>
                <span>{activeItems} items remaining</span>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Processing Status Alert */}
      {isProcessing && (
        <Alert className="border-blue-500/20 bg-blue-500/10">
          <Zap className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-blue-300">
            <div className="flex items-center justify-between">
              <span>Processing videos and generating articles...</span>
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Queue Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">New Videos</p>
                <p className="text-2xl font-bold text-green-400">{newVideosCount}</p>
              </div>
              <Eye className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Pending</p>
                <p className="text-2xl font-bold text-yellow-400">{pendingCount}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Processing</p>
                <p className="text-2xl font-bold text-blue-400">{processingCount}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Completed</p>
                <p className="text-2xl font-bold text-green-400">{completedCount}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Processing Tips */}
      {activeItems > 0 && !isProcessing && (
        <Alert className="border-yellow-500/20 bg-yellow-500/10">
          <AlertTriangle className="h-4 w-4 text-yellow-400" />
          <AlertDescription className="text-yellow-300">
            You have {activeItems} videos waiting to be processed. Click "Start Processing" to begin generating articles.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default ProcessingStatusHeader; 