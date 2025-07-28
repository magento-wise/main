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
  Trash2,
  FileText
} from 'lucide-react';
import { TimePickerModal } from './TimePickerModal';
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
  const [timePickerModal, setTimePickerModal] = useState<{
    isOpen: boolean;
    articleId: string;
    articleTitle: string;
    initialDate: Date;
  }>({
    isOpen: false,
    articleId: '',
    articleTitle: '',
    initialDate: new Date()
  });
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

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
        // Extract timestamp from droppableId (day-{timestamp})
        const timestamp = parseInt(destination.droppableId.split('-')[1]);
        scheduleDate = new Date(timestamp);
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

  const handleArticleClick = (itemId: string) => {
    const item = queueItems.find(item => item.id === itemId);
    if (item) {
      const scheduledDate = item.scheduled_date ? new Date(item.scheduled_date) : new Date();
      setTimePickerModal({
        isOpen: true,
        articleId: itemId,
        articleTitle: item.article.title,
        initialDate: scheduledDate
      });
    }
  };

  const handleTimeConfirm = (newDate: Date) => {
    onReschedule(timePickerModal.articleId, newDate.toISOString());
    setTimePickerModal(prev => ({ ...prev, isOpen: false }));
  };

  // Monthly view with drag & drop
  const getMonthlyView = () => {
    const today = new Date();
    
    // Get first day of month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay(); // 0 = Sunday
    
    // Create calendar grid
    const calendarDays = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startDayOfWeek; i++) {
      calendarDays.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      calendarDays.push(new Date(currentYear, currentMonth, day));
    }
    
    const weekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    const getItemsForDate = (date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      return queueItems.filter(item => {
        if (!item.scheduled_date) return false;
        const itemDate = new Date(item.scheduled_date).toISOString().split('T')[0];
        return itemDate === dateStr;
      });
    };

    return (
      <div className="space-y-4">
        {/* Month Header with Navigation */}
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (currentMonth === 0) {
                setCurrentMonth(11);
                setCurrentYear(currentYear - 1);
              } else {
                setCurrentMonth(currentMonth - 1);
              }
            }}
            className="p-2"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          
          <h3 className="text-xl font-semibold text-white">
            {new Date(currentYear, currentMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h3>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (currentMonth === 11) {
                setCurrentMonth(0);
                setCurrentYear(currentYear + 1);
              } else {
                setCurrentMonth(currentMonth + 1);
              }
            }}
            className="p-2"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
        
        {/* Week Days Header */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day, index) => (
            <div key={index} className="text-center p-2 text-sm font-medium text-gray-400">
              {day}
            </div>
          ))}
        </div>
        
        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((date, index) => {
            if (!date) {
              return <div key={index} className="h-32 bg-[#0F0F0F] border border-[#333] rounded-lg"></div>;
            }
            
            const dayItems = getItemsForDate(date);
            const isToday = date.toDateString() === today.toDateString();
            
            return (
              <Card key={index} className={`bg-[#1A1A1A] border-[#333] h-32 ${isToday ? 'ring-2 ring-blue-400' : ''}`}>
                <CardHeader className="pb-1">
                  <div className="text-center">
                    <div className="text-sm font-semibold text-white">{date.getDate()}</div>
                    {isToday && <div className="text-xs text-blue-400">Today</div>}
                  </div>
                </CardHeader>
                <CardContent className="p-2">
                  <Droppable droppableId={`day-${date.getTime()}`}>
                    {(provided) => (
                      <div
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                        className="min-h-[60px] max-h-[60px] overflow-y-auto"
                      >
                        {dayItems.map((item, itemIndex) => (
                          <Draggable key={item.id} draggableId={item.id} index={itemIndex}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`p-1 rounded cursor-pointer border border-[#333] ${getStatusColor(item.status)} bg-opacity-20 hover:bg-opacity-30 transition-all mb-1 ${
                                  snapshot.isDragging ? 'opacity-50 scale-75' : ''
                                }`}
                                style={{
                                  ...provided.draggableProps.style,
                                  ...(snapshot.isDragging && {
                                    transform: `${provided.draggableProps.style?.transform} scale(0.6)`,
                                    zIndex: 1000,
                                    pointerEvents: 'none'
                                  })
                                }}
                                onClick={() => handleArticleClick(item.id)}
                              >
                                <div className="flex items-center gap-1">
                                  <Move className="w-2 h-2 text-white/40" />
                                  <span className="text-xs text-white/80 truncate flex-1">{item.article.title}</span>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                        
                        {dayItems.length === 0 && (
                          <div className="flex flex-col items-center justify-center h-8 text-gray-400 border border-dashed border-[#333] rounded text-xs">
                            <Plus className="w-3 h-3 mb-1" />
                            <span>Drop</span>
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
      </div>
    );
  };



  return (
    <>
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
                              snapshot.isDragging ? 'opacity-50 scale-75' : ''
                            }`}
                            style={{
                              ...provided.draggableProps.style,
                              ...(snapshot.isDragging && {
                                transform: `${provided.draggableProps.style?.transform} scale(0.5)`,
                                zIndex: 1000,
                                pointerEvents: 'none',
                                width: '120px',
                                height: '60px'
                              })
                            }}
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
                                  <FileText className="w-3 h-3 text-gray-400" />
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

              </div>
            </CardHeader>
            <CardContent>
              {getMonthlyView()}
            </CardContent>
          </Card>
        </div>
      </div>
    </DragDropContext>
    
    {/* Time Picker Modal */}
    <TimePickerModal
      isOpen={timePickerModal.isOpen}
      onClose={() => setTimePickerModal(prev => ({ ...prev, isOpen: false }))}
      onConfirm={handleTimeConfirm}
      initialDate={timePickerModal.initialDate}
      articleTitle={timePickerModal.articleTitle}
    />
  </>
);
};