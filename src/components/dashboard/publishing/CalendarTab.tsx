import React, { useState, useEffect } from 'react';
import { Calendar, momentLocalizer, Views } from 'react-big-calendar';
import moment from 'moment';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Upload, 
  Eye, 
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  List,
  Layers,
  Filter,
  Move,
  Plus,
  Send,
  Trash2
} from 'lucide-react';
// CSS is imported globally in index.css

const localizer = momentLocalizer(moment);

interface CalendarTabProps {
  queueItems: any[];
  onReschedule: (itemId: string, newDate: string) => void;
  onPublishNow: (itemIds: string[]) => void;
}

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: any;
  status: 'ready' | 'scheduled' | 'published';
}

export const CalendarTab: React.FC<CalendarTabProps> = ({ 
  queueItems, 
  onReschedule, 
  onPublishNow 
}) => {
  const { toast } = useToast();
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [date, setDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [unscheduledItems, setUnscheduledItems] = useState<any[]>([]);
  const [showMonthly, setShowMonthly] = useState(false);

  // Convert queue items to calendar events
  useEffect(() => {
    const scheduledEvents: CalendarEvent[] = [];
    const unscheduled: any[] = [];

    queueItems.forEach(item => {
      if (item.scheduled_date && item.scheduled_date !== 'null') {
        const startDate = new Date(item.scheduled_date);
        const endDate = new Date(startDate);
        endDate.setHours(startDate.getHours() + 1); // 1-hour duration

        scheduledEvents.push({
          id: item.id,
          title: item.article.title,
          start: startDate,
          end: endDate,
          resource: item,
          status: item.article.workflow_stage === 'published' ? 'published' : 
                  item.status === 'pending' ? 'ready' : 'scheduled'
        });
      } else {
        unscheduled.push(item);
      }
    });

    setEvents(scheduledEvents);
    setUnscheduledItems(unscheduled);
  }, [queueItems]);

  const handleDragEnd = async (result: any) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;

    // Handle dragging from unscheduled to calendar or between calendar slots
    if (source.droppableId === 'unscheduled') {
      const item = unscheduledItems.find(item => item.id === draggableId);
      if (!item) return;

      // Get the target date from the destination
      let scheduleDate: Date;
      
      if (destination.droppableId.startsWith('day-')) {
        // Extract day index from droppableId (e.g., "day-0" -> 0)
        const dayIndex = parseInt(destination.droppableId.split('-')[1]);
        scheduleDate = new Date();
        scheduleDate.setDate(scheduleDate.getDate() + dayIndex);
        scheduleDate.setHours(9, 0, 0, 0); // Set to 9 AM
      } else {
        // Default to today at current time
        scheduleDate = new Date();
      }
      
      try {
        const { error } = await supabase
          .from('articles')
          .update({ scheduled_publish_date: scheduleDate.toISOString() })
          .eq('id', draggableId);

        if (error) throw error;

        onReschedule(draggableId, scheduleDate.toISOString());
        
        toast({
          title: "Article Scheduled Successfully",
          description: `"${item.article.title}" scheduled for ${moment(scheduleDate).format('MMM DD, YYYY at h:mm A')}`
        });
      } catch (error) {
        console.error('Error scheduling:', error);
        toast({
          title: "Error",
          description: "Failed to schedule article",
          variant: "destructive"
        });
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-purple-500';
      case 'scheduled': return 'bg-blue-500';
      case 'published': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  // Weekly view with drag & drop
  const getWeeklyView = () => {
    const today = new Date();
    const weekDays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    
    const weekDates = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      return date;
    });

    const getItemsForDate = (date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      return queueItems.filter(item => {
        if (!item.scheduled_date) return false;
        const itemDate = new Date(item.scheduled_date).toISOString().split('T')[0];
        return itemDate === dateStr;
      });
    };

    return (
      <div className="grid grid-cols-7 gap-4">
        {weekDates.map((date, index) => {
          const dayItems = getItemsForDate(date);
          const isToday = date.toDateString() === today.toDateString();
          
          return (
            <Card key={index} className={`bg-[#1A1A1A] border-[#333] min-h-[200px] ${isToday ? 'ring-2 ring-blue-400' : ''}`}>
              <CardHeader className="pb-2">
                <div className="text-center">
                  <div className="text-sm text-gray-400">{weekDays[index]}</div>
                  <div className="text-lg font-semibold text-white">{date.getDate()}</div>
                  {isToday && <div className="text-xs text-blue-400">Today</div>}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Droppable droppableId={`day-${index}`}>
                  {(provided) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className="min-h-[120px]"
                    >
                      {dayItems.map((item, itemIndex) => (
                        <Draggable key={item.id} draggableId={item.id} index={itemIndex}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`p-2 rounded-lg cursor-move border border-[#333] ${getStatusColor(item.status)} bg-opacity-20 hover:bg-opacity-30 transition-all mb-2 ${
                                snapshot.isDragging ? 'opacity-50' : ''
                              }`}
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
                                  <Send className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      
                      {dayItems.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-24 text-gray-400 border-2 border-dashed border-[#333] rounded-lg">
                          <Plus className="w-6 h-6 mb-1" />
                          <span className="text-xs">Drop here</span>
                        </div>
                      )}
                    </div>
                  )}
                </Droppable>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  // Monthly view using react-big-calendar
  const getMonthlyView = () => {
    const EventComponent = ({ event }: { event: CalendarEvent }) => (
      <div className="p-1 text-xs text-white font-medium truncate">
        <div className="flex items-center gap-1">
          <div className={`w-2 h-2 rounded-full ${
            event.status === 'published' ? 'bg-green-300' :
            event.status === 'scheduled' ? 'bg-blue-300' : 'bg-purple-300'
          }`} />
          {event.title}
        </div>
      </div>
    );

    const getEventStyle = (event: CalendarEvent) => {
      const statusColors = {
        ready: { backgroundColor: '#8b5cf6', borderColor: '#7c3aed' },
        scheduled: { backgroundColor: '#3b82f6', borderColor: '#2563eb' },
        published: { backgroundColor: '#10b981', borderColor: '#059669' }
      };
      return {
        style: statusColors[event.status] || statusColors.ready
      };
    };

    return (
      <div className="h-96 bg-[#1A1A1A] rounded-lg">
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: '100%' }}
          view="month"
          date={date}
          onNavigate={setDate}
          components={{
            event: EventComponent
          }}
          eventPropGetter={getEventStyle}
        />
      </div>
    );
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-6 h-full">
        {/* Unscheduled Articles Sidebar */}
        <div className="w-80 space-y-4">
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Layers className="w-5 h-5" />
                Unscheduled Articles ({unscheduledItems.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Droppable droppableId="unscheduled">
                {(provided) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="space-y-3 max-h-96 overflow-y-auto"
                  >
                    {unscheduledItems.map((item, index) => (
                      <Draggable key={item.id} draggableId={item.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`p-3 bg-[#262626] rounded-lg border border-[#333] hover:border-[#444] transition cursor-move ${
                              snapshot.isDragging ? 'opacity-50' : ''
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <div className="w-12 h-12 bg-[#333] rounded flex items-center justify-center">
                                {item.article.featured_image_url ? (
                                  <img 
                                    src={item.article.featured_image_url} 
                                    alt="" 
                                    className="w-full h-full rounded object-cover"
                                  />
                                ) : (
                                  <span className="text-gray-400 text-xs">📄</span>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-white text-sm font-medium truncate">
                                  {item.article.title}
                                </h4>
                                <p className="text-gray-400 text-xs truncate">
                                  {item.article.video_title}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                                    <Badge variant="secondary" className="text-xs">
                    Ready
                  </Badge>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="p-1 h-6 text-gray-400 hover:text-white"
                                    onClick={() => onPublishNow([item.id])}
                                  >
                                    <Send className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {unscheduledItems.length === 0 && (
                      <div className="text-center py-8 text-gray-400">
                        <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">All articles are scheduled</p>
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </CardContent>
          </Card>

          {/* Status Legend */}
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardHeader>
              <CardTitle className="text-white text-sm">Article Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-500 rounded"></div>
                <span className="text-white text-sm">Ready to Publish</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded"></div>
                <span className="text-white text-sm">Scheduled</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded"></div>
                <span className="text-white text-sm">Published</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Calendar View */}
        <div className="flex-1">
          <Card className="bg-[#1A1A1A] border-[#333] h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5" />
                  Publishing Calendar
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowMonthly(!showMonthly)}
                    className="border-[#333] text-white hover:bg-[#262626]"
                  >
                    {showMonthly ? 'Weekly' : 'Monthly'} View
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {showMonthly ? getMonthlyView() : getWeeklyView()}
            </CardContent>
          </Card>
        </div>
      </div>
    </DragDropContext>
  );
};