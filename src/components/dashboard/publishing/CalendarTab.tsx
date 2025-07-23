import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarIcon, Plus, Move } from 'lucide-react';

interface CalendarTabProps {
  queueItems: any[];
  onReschedule: (itemId: string, newDate: string) => void;
  onPublishNow: (itemIds: string[]) => void;
}

export const CalendarTab: React.FC<CalendarTabProps> = ({ queueItems, onReschedule, onPublishNow }) => {
  const today = new Date();
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  // Generate next 7 days
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    return date;
  });

  const getItemsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return queueItems.filter(item => {
      const itemDate = new Date(item.scheduled_date).toISOString().split('T')[0];
      return itemDate === dateStr;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-purple-500';
      case 'scheduled': return 'bg-blue-500';
      case 'published': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-white">Weekly Publishing Calendar</h3>
        <div className="flex items-center gap-2 text-sm text-white/60">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-purple-500 rounded"></div>
            <span>Ready</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span>Scheduled</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span>Published</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-4">
        {weekDates.map((date, index) => {
          const dayItems = getItemsForDate(date);
          const isToday = date.toDateString() === today.toDateString();
          
          return (
            <Card key={index} className={`bg-white/5 border-white/10 min-h-[200px] ${isToday ? 'ring-2 ring-blue-400' : ''}`}>
              <CardHeader className="pb-2">
                <div className="text-center">
                  <div className="text-sm text-white/60">{weekDays[index]}</div>
                  <div className="text-lg font-semibold text-white">{date.getDate()}</div>
                  {isToday && <div className="text-xs text-blue-400">Today</div>}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {dayItems.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2 rounded-lg cursor-move border border-white/10 ${getStatusColor(item.status)} bg-opacity-20 hover:bg-opacity-30 transition-all`}
                    draggable
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <Move className="w-3 h-3 text-white/40" />
                      <span className="text-xs text-white/80 truncate flex-1">{item.article.title}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">
                        {item.publish_method === 'auto' ? '🤖' : '👤'}
                      </Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-xs text-white/60 hover:text-white"
                        onClick={() => onPublishNow([item.id])}
                      >
                        Publish
                      </Button>
                    </div>
                  </div>
                ))}
                
                {dayItems.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-24 text-white/40">
                    <Plus className="w-6 h-6 mb-1" />
                    <span className="text-xs">Drop here</span>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};