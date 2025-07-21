import React from 'react';
import { cn } from '@/lib/utils';
import LoadingIndicator from './loading-indicator';

interface ProcessingOverlayProps {
  isVisible: boolean;
  message?: string;
  variant?: 'default' | 'processing' | 'banner' | 'article';
  className?: string;
  children?: React.ReactNode;
}

const ProcessingOverlay: React.FC<ProcessingOverlayProps> = ({
  isVisible,
  message = 'Processing...',
  variant = 'processing',
  className,
  children
}) => {
  if (!isVisible) {
    return <>{children}</>;
  }

  return (
    <div className={cn("relative", className)}>
      {/* Content with reduced opacity */}
      <div className={cn(
        "transition-opacity duration-300",
        isVisible ? "opacity-30 pointer-events-none" : "opacity-100"
      )}>
        {children}
      </div>
      
      {/* Loading overlay */}
      <div className={cn(
        "absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm",
        "animate-fade-in rounded-lg"
      )}>
        <LoadingIndicator 
          variant={variant}
          size="md"
          message={message}
          className="shadow-lg bg-background border"
        />
      </div>
    </div>
  );
};

export default ProcessingOverlay;