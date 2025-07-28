import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Send, 
  CheckCircle,
  Clock,
  AlertCircle,
  Play,
  Pause
} from 'lucide-react';

interface CompactArticleCardProps {
  id: string;
  title: string;
  thumbnail?: string;
  status: 'ready' | 'scheduled' | 'processing' | 'error' | 'draft' | 'paused';
  addedAt: Date;
  isSelected: boolean;
  isPublishing?: boolean;
  onSelect: (id: string) => void;
  onPublish: (id: string) => void;
}

export const CompactArticleCard: React.FC<CompactArticleCardProps> = ({
  id,
  title,
  thumbnail,
  status,
  addedAt,
  isSelected,
  isPublishing = false,
  onSelect,
  onPublish
}) => {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'ready':
        return { 
          label: 'Ready', 
          color: 'bg-green-500', 
          icon: CheckCircle,
          textColor: 'text-white'
        };
      case 'scheduled':
        return { 
          label: 'Scheduled', 
          color: 'bg-blue-500', 
          icon: Clock,
          textColor: 'text-white'
        };
      case 'processing':
        return { 
          label: 'Processing', 
          color: 'bg-yellow-500', 
          icon: Play,
          textColor: 'text-white'
        };
      case 'error':
        return { 
          label: 'Error', 
          color: 'bg-red-500', 
          icon: AlertCircle,
          textColor: 'text-white'
        };
      case 'draft':
        return { 
          label: 'Draft', 
          color: 'bg-gray-500', 
          icon: Pause,
          textColor: 'text-white'
        };
      case 'paused':
        return { 
          label: 'Paused', 
          color: 'bg-red-500', 
          icon: Pause,
          textColor: 'text-white'
        };
      default:
        return { 
          label: 'Ready', 
          color: 'bg-green-500', 
          icon: CheckCircle,
          textColor: 'text-white'
        };
    }
  };

  const statusConfig = getStatusConfig(status);
  const StatusIcon = statusConfig.icon;

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="w-full min-h-[180px] rounded-xl border border-zinc-700 bg-zinc-900 p-4 transition-all duration-200 hover:border-zinc-600 group">
      {/* Thumbnail */}
      <div className="w-full h-24 bg-zinc-800 rounded-lg border border-zinc-700 overflow-hidden flex-shrink-0 mb-3">
        {thumbnail ? (
          <img 
            src={thumbnail} 
            alt="Article thumbnail" 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-zinc-700 flex items-center justify-center">
            <span className="text-xs text-zinc-400">No Image</span>
          </div>
        )}
      </div>
      
      {/* Title */}
      <div className="mb-3">
        <h3 className="text-base font-semibold text-white truncate line-clamp-2">
          {title}
        </h3>
      </div>

      {/* Added Date */}
      <div className="mb-3">
        <div className="text-xs text-muted-foreground">
          Added: {formatDate(addedAt)}
        </div>
      </div>

      {/* Status Badge */}
      <div className="mb-4">
        <Badge className="text-xs bg-green-600 text-white px-2 py-1 rounded-md">
          {statusConfig.label}
        </Badge>
      </div>

      {/* Publish Button */}
      <div className="flex items-center justify-between">
        <Button
          variant="default"
          onClick={() => onPublish(id)}
          disabled={isPublishing || status === 'processing'}
          className="flex-1"
        >
          {isPublishing ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
          ) : (
            <Send className="w-4 h-4 mr-2" />
          )}
          {isPublishing ? 'Publishing...' : 'Publish'}
        </Button>

        {/* Selection Checkbox */}
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect(id)}
          className="w-4 h-4 ml-2"
        />
      </div>
    </div>
  );
}; 