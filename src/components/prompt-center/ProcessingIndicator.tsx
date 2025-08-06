import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, RefreshCw, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface ProcessingIndicatorProps {
  isProcessing: boolean;
  isError: boolean;
  isSuccess: boolean;
  message: string;
  progress?: number;
  onRetry?: () => void;
  onCancel?: () => void;
  showRetryButton?: boolean;
  showCancelButton?: boolean;
  className?: string;
}

const ProcessingIndicator: React.FC<ProcessingIndicatorProps> = ({
  isProcessing,
  isError,
  isSuccess,
  message,
  progress,
  onRetry,
  onCancel,
  showRetryButton = true,
  showCancelButton = false,
  className = ''
}) => {
  if (!isProcessing && !isError && !isSuccess) {
    return null;
  }

  const getStatusIcon = () => {
    if (isError) return <AlertCircle className="w-5 h-5 text-red-400" />;
    if (isSuccess) return <CheckCircle className="w-5 h-5 text-green-400" />;
    return <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />;
  };

  const getStatusColor = () => {
    if (isError) return 'border-red-500/30 bg-red-500/10';
    if (isSuccess) return 'border-green-500/30 bg-green-500/10';
    return 'border-blue-500/30 bg-blue-500/10';
  };

  const getStatusText = () => {
    if (isError) return 'Error';
    if (isSuccess) return 'Completed';
    return 'Processing';
  };

  return (
    <Card className={`backdrop-blur-sm border ${getStatusColor()} ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {getStatusIcon()}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-white">{message}</span>
                <Badge 
                  variant={isError ? "destructive" : isSuccess ? "default" : "secondary"}
                  className="text-xs"
                >
                  {getStatusText()}
                </Badge>
              </div>
              
              {isProcessing && progress !== undefined && (
                <div className="mt-2">
                  <div className="flex items-center gap-2 text-xs text-gray-300">
                    <Clock className="w-3 h-3" />
                    <span>Processing article data...</span>
                    {progress > 0 && <span>{Math.round(progress)}%</span>}
                  </div>
                  <div className="mt-1 w-full bg-gray-700 rounded-full h-1">
                    <div 
                      className="bg-blue-400 h-1 rounded-full transition-all duration-300"
                      style={{ width: `${progress || 0}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {isError && showRetryButton && onRetry && (
              <Button
                size="sm"
                variant="outline"
                onClick={onRetry}
                className="text-white border-white/20 hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Retry
              </Button>
            )}
            
            {isProcessing && showCancelButton && onCancel && (
              <Button
                size="sm"
                variant="outline"
                onClick={onCancel}
                className="text-white border-white/20 hover:bg-white/10"
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProcessingIndicator; 