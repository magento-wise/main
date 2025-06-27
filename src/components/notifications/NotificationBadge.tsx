
import React from 'react';
import { Badge } from '@/components/ui/badge';

interface NotificationBadgeProps {
  count: number;
  className?: string;
  showZero?: boolean;
}

const NotificationBadge: React.FC<NotificationBadgeProps> = ({ 
  count, 
  className = '', 
  showZero = false 
}) => {
  if (count === 0 && !showZero) return null;

  return (
    <Badge 
      variant="destructive" 
      className={`h-5 min-w-5 text-xs bg-red-500 text-white border-0 ${className}`}
    >
      {count > 99 ? '99+' : count}
    </Badge>
  );
};

export default NotificationBadge;
