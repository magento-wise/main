import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProcessingIndicatorProps {
  isProcessing?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ProcessingIndicator: React.FC<ProcessingIndicatorProps> = ({ 
  isProcessing = false, 
  size = 'sm',
  className 
}) => {
  if (!isProcessing) return null;

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5', 
    lg: 'w-6 h-6'
  };

  return (
    <div className={cn(
      "absolute top-2 right-2 z-10",
      className
    )}>
      <div className="relative">
        {/* Spinning wheel */}
        <Loader2 
          className={cn(
            "animate-spin text-blue-500",
            sizeClasses[size]
          )}
        />
        
        {/* Glow effect */}
        <div className={cn(
          "absolute inset-0 rounded-full bg-blue-500/20 animate-pulse",
          sizeClasses[size]
        )} />
        
        {/* Tooltip indicator */}
        <div className="absolute -top-8 right-0 bg-black/80 text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          Generating full article...
        </div>
      </div>
    </div>
  );
};

export default ProcessingIndicator;