
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, XCircle } from 'lucide-react';

interface ConnectionBadgeProps {
  isConnected: boolean;
  hasCredentials: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const ConnectionBadge: React.FC<ConnectionBadgeProps> = ({
  isConnected,
  hasCredentials,
  size = 'md'
}) => {
  const getStatus = () => {
    if (isConnected && hasCredentials) {
      return {
        icon: <CheckCircle className="w-3 h-3" />,
        text: 'Connected',
        className: 'bg-green-500/20 text-green-400 border-green-500/20'
      };
    } else if (isConnected && !hasCredentials) {
      return {
        icon: <AlertCircle className="w-3 h-3" />,
        text: 'Setup Required',
        className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20'
      };
    } else {
      return {
        icon: <XCircle className="w-3 h-3" />,
        text: 'Not Connected',
        className: 'bg-red-500/20 text-red-400 border-red-500/20'
      };
    }
  };

  const status = getStatus();
  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1',
    lg: 'text-base px-4 py-2'
  };

  return (
    <Badge className={`${status.className} ${sizeClasses[size]} flex items-center gap-1`}>
      {status.icon}
      {status.text}
    </Badge>
  );
};

export default ConnectionBadge;
