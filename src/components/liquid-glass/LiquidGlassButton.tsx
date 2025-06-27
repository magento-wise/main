
import React from 'react';
import { cn } from '@/lib/utils';

interface LiquidGlassButtonProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
}

const LiquidGlassButton: React.FC<LiquidGlassButtonProps> = ({ 
  children, 
  className,
  onClick,
  variant = 'primary'
}) => {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "liquid-glass-button",
        `liquid-glass-button-${variant}`,
        className
      )}
    >
      <div className="liquid-glass-button-reflection" />
      <span className="liquid-glass-button-content">
        {children}
      </span>
    </button>
  );
};

export default LiquidGlassButton;
