import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2, RefreshCw, Clock, FileText, Zap } from 'lucide-react';

interface LoadingIndicatorProps {
  variant?: 'default' | 'tab' | 'processing' | 'banner' | 'article';
  size?: 'sm' | 'md' | 'lg';
  message?: string;
  className?: string;
}

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  variant = 'default',
  size = 'md',
  message,
  className
}) => {
  const getIcon = () => {
    switch (variant) {
      case 'tab':
        return <RefreshCw className="animate-spin" />;
      case 'processing':
        return <Loader2 className="animate-spin" />;
      case 'banner':
        return <FileText className="animate-pulse" />;
      case 'article':
        return <Zap className="animate-pulse" />;
      default:
        return <Loader2 className="animate-spin" />;
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'w-4 h-4';
      case 'lg':
        return 'w-8 h-8';
      default:
        return 'w-6 h-6';
    }
  };

  const getContainerClasses = () => {
    switch (variant) {
      case 'tab':
        return 'flex items-center justify-center gap-2 py-8 text-muted-foreground animate-fade-in';
      case 'processing':
        return 'flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg animate-scale-in';
      case 'banner':
        return 'flex items-center gap-2 px-3 py-2 bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg animate-scale-in';
      case 'article':
        return 'flex items-center gap-2 px-3 py-2 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-lg animate-scale-in';
      default:
        return 'flex items-center justify-center gap-2 animate-fade-in';
    }
  };

  return (
    <div className={cn(getContainerClasses(), className)}>
      <div className={cn(getSizeClasses(), "text-current")}>
        {getIcon()}
      </div>
      {message && (
        <span className={cn(
          "font-medium",
          size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm'
        )}>
          {message}
        </span>
      )}
    </div>
  );
};

export default LoadingIndicator;