
import React from 'react';
import { cn } from '@/lib/utils';

interface LiquidGlassCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

const LiquidGlassCard: React.FC<LiquidGlassCardProps> = ({ 
  children, 
  className,
  hover = true,
  onClick
}) => {
  return (
    <div 
      className={cn(
        "liquid-glass-card",
        hover && "liquid-glass-hover",
        onClick && "cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      <div className="liquid-glass-reflection" />
      <div className="liquid-glass-content">
        {children}
      </div>
    </div>
  );
};

export default LiquidGlassCard;
