
import React from 'react';
import { Badge } from '@/components/ui/badge';

interface BadgeListProps {
  items: string[];
  variant?: 'default' | 'secondary' | 'outline' | 'destructive';
  className?: string;
}

const BadgeList: React.FC<BadgeListProps> = ({ 
  items, 
  variant = 'secondary',
  className = '' 
}) => {
  return (
    <div className="space-y-1">
      {items.map((item, index) => (
        <Badge 
          key={index} 
          variant={variant} 
          className={`mr-1 mb-1 ${variant === 'outline' ? 'text-white border-white/20' : ''} ${className}`}
        >
          {item}
        </Badge>
      ))}
    </div>
  );
};

export default BadgeList;
