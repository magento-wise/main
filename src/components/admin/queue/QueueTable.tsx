
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowUp, ArrowDown, Clock, User, Settings2 } from 'lucide-react';
import { formatWaitTime } from '@/utils/priorityEngine';
import type { SmartQueueItem } from '@/hooks/admin/useSmartQueue';

interface QueueTableProps {
  queueData: SmartQueueItem[] | undefined;
  loading: boolean;
  selectedItems: string[];
  onSelectItem: (itemId: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onPriorityEdit: (item: SmartQueueItem) => void;
  onUrgencyChange: (params: { itemId: string; urgencyLevel: string }) => void;
}

export const QueueTable: React.FC<QueueTableProps> = ({
  queueData,
  loading,
  selectedItems,
  onSelectItem,
  onSelectAll,
  onPriorityEdit,
  onUrgencyChange
}) => {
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
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white">Smart Priority Queue</CardTitle>
          <div className="flex items-center space-x-2">
            <Checkbox
              checked={selectedItems.length === queueData?.length && queueData.length > 0}
              onCheckedChange={onSelectAll}
            />
            <span className="text-gray-300 text-sm">Select All</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Select</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Position</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Customer</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Content</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Priority</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Urgency</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Est. Wait</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {queueData?.map((item, index) => (
                <tr key={item.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4">
                    <Checkbox
                      checked={selectedItems.includes(item.id)}
                      onCheckedChange={(checked) => onSelectItem(item.id, checked as boolean)}
                    />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="border-white/20 text-white">
                        #{item.queue_position || index + 1}
                      </Badge>
                      {index < 3 && <ArrowUp className="w-4 h-4 text-green-400" />}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <div className="text-white font-medium flex items-center space-x-2">
                        <User className="w-4 h-4" />
                        <span>{item.customer_name}</span>
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge className={getPlanColor(item.customer_plan)}>
                          {item.customer_plan}
                        </Badge>
                        <span className="text-gray-400 text-sm">
                          LTV: ${item.customer_lifetime_value}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <div className="text-white font-medium">{item.video_title}</div>
                      <div className="text-gray-400 text-sm">{item.channel}</div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge className={getPriorityColor(item.business_priority_score)}>
                      {item.business_priority_score}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Select
                      defaultValue={item.urgency_level}
                      onValueChange={(value) => onUrgencyChange({ itemId: item.id, urgencyLevel: value })}
                    >
                      <SelectTrigger className="w-24 bg-white/10 border-white/20">
                        <SelectValue />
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
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="text-white">
                        {formatWaitTime(item.estimated_wait_time || 0)}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                      onClick={() => onPriorityEdit(item)}
                    >
                      <Settings2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {(!queueData || queueData.length === 0) && (
            <div className="text-center py-8 text-gray-400">
              <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No items in queue</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
