
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Save, Check, AlertCircle, Clock } from 'lucide-react';

interface AutoSaveIndicatorProps {
  status: 'idle' | 'saving' | 'saved' | 'error';
  lastSaved: Date | null;
}

const AutoSaveIndicator: React.FC<AutoSaveIndicatorProps> = ({ status, lastSaved }) => {
  const formatLastSaved = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) {
      return 'Just now';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours}h ago`;
    }
  };

  const getStatusInfo = () => {
    switch (status) {
      case 'saving':
        return {
          icon: Clock,
          text: 'Auto-saving...',
          color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
          iconColor: 'text-blue-400',
          animate: true
        };
      case 'saved':
        return {
          icon: Check,
          text: `Auto-saved ${lastSaved ? formatLastSaved(lastSaved) : ''}`,
          color: 'bg-green-500/10 text-green-400 border-green-500/20',
          iconColor: 'text-green-400',
          animate: false
        };
      case 'error':
        return {
          icon: AlertCircle,
          text: 'Auto-save failed',
          color: 'bg-red-500/10 text-red-400 border-red-500/20',
          iconColor: 'text-red-400',
          animate: false
        };
      default:
        return null;
    }
  };

  const statusInfo = getStatusInfo();

  if (!statusInfo || status === 'idle') {
    return null;
  }

  const StatusIcon = statusInfo.icon;

  return (
    <Card className={`${statusInfo.color} transition-all duration-300`}>
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <StatusIcon 
              className={`h-4 w-4 ${statusInfo.iconColor} ${statusInfo.animate ? 'animate-spin' : ''}`} 
            />
            <span className="text-sm font-medium">{statusInfo.text}</span>
          </div>
          <Badge variant="outline" className={`${statusInfo.color} border-current`}>
            Auto-save
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
};

export default AutoSaveIndicator;
