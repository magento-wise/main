
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowUp, Clock, User, Settings2, Eye, Trash2, MoreHorizontal, Send } from 'lucide-react';
import { useArticlePublishing } from '@/hooks/useArticlePublishing';
import type { SmartQueueItem, QueueTableProps } from '@/types/queue';

export const QueueTable: React.FC<QueueTableProps> = ({
  queueData,
  loading,
  selectedItems,
  onSelectItem,
  onSelectAll,
  onPriorityEdit,
  onUrgencyChange
}) => {
  const { publishArticle, isArticlePublishing } = useArticlePublishing();

  const getPriorityColor = (score: number) => {
    if (score >= 100) return 'bg-red-500/20 text-red-400';
    if (score >= 75) return 'bg-orange-500/20 text-orange-400';
    if (score >= 50) return 'bg-blue-500/20 text-blue-400';
    return 'bg-gray-500/20 text-gray-400';
  };

  const getUrgencyColor = (urgency: string) => {
    const colors = {
      urgent: 'bg-red-500/20 text-red-400',
      high: 'bg-orange-500/20 text-orange-400',
      normal: 'bg-blue-500/20 text-blue-400',
      low: 'bg-gray-500/20 text-gray-400'
    };
    return colors[urgency as keyof typeof colors] || colors.normal;
  };

  const getPlanColor = (plan: string) => {
    const colors = {
      enterprise: 'bg-purple-500/20 text-purple-400',
      pro: 'bg-blue-500/20 text-blue-400',
      starter: 'bg-green-500/20 text-green-400'
    };
    return colors[plan as keyof typeof colors] || colors.starter;
  };

  const formatWaitTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  const handlePublish = async (item: SmartQueueItem) => {
    await publishArticle(item.id);
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center py-8 text-gray-400">Loading queue...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4">
      {/* Header with Select All */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Publishing Queue</h2>
        <div className="flex items-center space-x-2">
          <Checkbox
            checked={selectedItems.length === queueData?.length && queueData.length > 0}
            onCheckedChange={onSelectAll}
          />
          <span className="text-gray-300 text-sm">Select All</span>
        </div>
      </div>

      {/* Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {queueData?.map((item, index) => (
          <Card 
            key={item.id} 
            className="bg-zinc-900 rounded-xl p-4 min-h-[120px] flex flex-col justify-between shadow-md hover:ring-2 hover:ring-purple-400 transition"
          >
            <CardContent className="p-0">
              {/* Top Row - Title + Status */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-white truncate flex-1 mr-2">
                  {item.video_title}
                </h3>
                <Badge className="text-xs bg-purple-600 text-white px-2 py-1 rounded-full">
                  {item.status || 'pending'}
                </Badge>
              </div>

              {/* Metadata Row */}
              <div className="text-xs text-muted-foreground mt-1 space-y-1 mb-3">
                <div className="flex items-center space-x-2">
                  <User className="w-3 h-3" />
                  <span>{item.customer_name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={getPlanColor(item.customer_plan)}>
                    {item.customer_plan}
                  </Badge>
                  <span>LTV: ${item.customer_lifetime_value}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-3 h-3" />
                  <span>{formatWaitTime(item.estimated_wait_time || 0)}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>Priority: </span>
                  <Badge className={getPriorityColor(item.business_priority_score)}>
                    {item.business_priority_score}
                  </Badge>
                </div>
              </div>

              {/* Bottom Action Row */}
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center space-x-1">
                  {/* Publish Button */}
                  <Button
                    variant="default"
                    size="sm"
                    className="text-sm px-3"
                    onClick={() => handlePublish(item)}
                    disabled={isArticlePublishing(item.id)}
                  >
                    {isArticlePublishing(item.id) ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-1" />
                    ) : (
                      <Send className="w-3 h-3 mr-1" />
                    )}
                    Publish
                  </Button>

                  {/* Action Buttons */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-8 h-8 text-muted-foreground hover:text-white"
                    onClick={() => onPriorityEdit(item)}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-8 h-8 text-muted-foreground hover:text-white"
                    onClick={() => onPriorityEdit(item)}
                  >
                    <Settings2 className="w-4 h-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-8 h-8 text-muted-foreground hover:text-white"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>

                {/* Image Thumbnail (if available) */}
                <div className="flex-shrink-0">
                  {item.metadata?.featured_image_url && (
                    <img
                      src={item.metadata.featured_image_url}
                      alt="Article thumbnail"
                      className="w-12 h-8 object-cover rounded"
                    />
                  )}
                </div>
              </div>

              {/* Urgency Selector */}
              <div className="mt-3">
                <Select
                  defaultValue={item.urgency_level}
                  onValueChange={(value) => onUrgencyChange({ itemId: item.id, urgencyLevel: value })}
                >
                  <SelectTrigger className="w-full bg-white/10 border-white/20 text-xs">
                    <SelectValue placeholder="Set urgency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">
                      <Badge className={getUrgencyColor('low')}>Low</Badge>
                    </SelectItem>
                    <SelectItem value="normal">
                      <Badge className={getUrgencyColor('normal')}>Normal</Badge>
                    </SelectItem>
                    <SelectItem value="high">
                      <Badge className={getUrgencyColor('high')}>High</Badge>
                    </SelectItem>
                    <SelectItem value="urgent">
                      <Badge className={getUrgencyColor('urgent')}>Urgent</Badge>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {(!queueData || queueData.length === 0) && (
        <div className="text-center py-12">
          <Clock className="w-12 h-12 mx-auto mb-4 text-gray-400 opacity-50" />
          <p className="text-gray-400 text-lg">No articles in publishing queue</p>
          <p className="text-gray-500 text-sm mt-2">Articles will appear here when they're ready for publishing</p>
        </div>
      )}
    </div>
  );
};
