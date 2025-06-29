
import React from 'react';
import { cn } from '@/lib/utils';

interface LiquidGlassContainerProps {
  children: React.ReactNode;
  className?: string;
}

const LiquidGlassContainer: React.FC<LiquidGlassContainerProps> = ({ 
  children, 
  className 
}) => {
  return (
    <div className={cn(
      "liquid-glass-container",
      className
    )}>
      {children}
    </div>
  );
};

export default LiquidGlassContainer;
