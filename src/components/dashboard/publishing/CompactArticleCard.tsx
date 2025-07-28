import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Send, 
  Eye, 
  Trash2, 
  MoreHorizontal,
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
  channelName: string;
  status: 'ready' | 'scheduled' | 'processing' | 'error' | 'draft';
  addedAt: Date;
  scheduledAt?: Date;
  isSelected: boolean;
  isPublishing?: boolean;
  onSelect: (id: string) => void;
  onPublish: (id: string) => void;
  onPreview: (id: string) => void;
  onRemove: (id: string) => void;
  onMore: (id: string) => void;
}

export const CompactArticleCard: React.FC<CompactArticleCardProps> = ({
  id,
  title,
  thumbnail,
  channelName,
  status,
  addedAt,
  scheduledAt,
  isSelected,
  isPublishing = false,
  onSelect,
  onPublish,
  onPreview,
  onRemove,
  onMore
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
    <div className="w-full h-[140px] bg-[#1A1A1A] border border-[#333] rounded-lg p-3 transition-all duration-200 hover:border-[#3B82F6] group">
      {/* Row 1: Thumbnail + Title (40px) */}
      <div className="flex items-start gap-3 mb-3">
        {/* Thumbnail */}
        <div className="w-[60px] h-[40px] bg-[#262626] rounded border border-[#333] overflow-hidden flex-shrink-0">
          {thumbnail ? (
            <img 
              src={thumbnail} 
              alt="Article thumbnail" 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[#333] flex items-center justify-center">
              <span className="text-[10px] text-[#737373]">No Image</span>
            </div>
          )}
        </div>
        
        {/* Title */}
        <div className="flex-1 min-w-0">
          <h3 className="text-[14px] font-medium text-white leading-tight line-clamp-2">
            {title}
          </h3>
        </div>
      </div>

      {/* Row 2: Source Channel (24px) */}
      <div className="flex items-center justify-between mb-4">
        <div className="text-[12px] text-[#A3A3A3] font-normal">
          Source: {channelName}
        </div>
        <StatusIcon className="w-3 h-3 text-[#A3A3A3]" />
      </div>

      {/* Row 3: Status + Timestamp (24px) */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`text-[11px] px-[6px] py-[2px] rounded ${statusConfig.color} ${statusConfig.textColor} font-medium`}>
            {statusConfig.label}
          </span>
        </div>
        <div className="text-[11px] text-[#737373] font-normal">
          Added: {formatDate(addedAt)}
        </div>
      </div>

      {/* Row 4: Action Buttons (36px) */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          {/* Publish Button */}
          <Button
            size="sm"
            onClick={() => onPublish(id)}
            disabled={isPublishing || status === 'processing'}
            className="h-[28px] px-2 bg-green-500 text-white border border-green-500 hover:bg-green-600 text-[11px] font-medium"
          >
            {isPublishing ? (
              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-1" />
            ) : (
              <Send className="w-3 h-3 mr-1" />
            )}
            {isPublishing ? 'Pub...' : 'Publish'}
          </Button>

          {/* Preview Button */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onPreview(id)}
            className="h-[28px] px-2 text-[#A3A3A3] hover:text-white hover:bg-[#262626] border border-transparent hover:border-[#333] text-[11px] font-medium"
          >
            <Eye className="w-3 h-3 mr-1" />
            Preview
          </Button>

          {/* Remove Button */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onRemove(id)}
            className="h-[28px] px-2 text-[#A3A3A3] hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/30 text-[11px] font-medium"
          >
            <Trash2 className="w-3 h-3 mr-1" />
            Remove
          </Button>

          {/* More Options */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onMore(id)}
            className="h-[28px] px-2 text-[#A3A3A3] hover:text-white hover:bg-[#262626] border border-transparent hover:border-[#333]"
          >
            <MoreHorizontal className="w-3 h-3" />
          </Button>
        </div>

        {/* Selection Checkbox */}
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect(id)}
          className="w-4 h-4"
        />
      </div>
    </div>
  );
}; 