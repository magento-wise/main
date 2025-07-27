import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Calendar,
  Clock,
  Plus,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Upload,
  Eye,
  Settings
} from 'lucide-react';

interface PublishingQueueItem {
  id: string;
  article_id: string;
  customer_id: string;
  user_id: string;
  scheduled_date: string;
  publish_method: string;
  status: string;
  created_at: string;
  updated_at: string;
  article: {
    id: string;
    title: string;
    content: string;
    video_title: string;
    featured_image_url?: string;
  };
}

interface PublishingCalendarProps {
  userId: string;
  onRefresh: () => void;
}

const PublishingCalendar: React.FC<PublishingCalendarProps> = ({ userId, onRefresh }) => {
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [queueItems, setQueueItems] = useState<PublishingQueueItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedItem, setSelectedItem] = useState<PublishingQueueItem | null>(null);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [newScheduleDate, setNewScheduleDate] = useState('');
  const [newScheduleTime, setNewScheduleTime] = useState('10:00');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCalendarData();
  }, [userId, currentDate]);

  const fetchCalendarData = async () => {
    try {
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

      const { data, error } = await supabase
        .from('publishing_queue')
        .select(`
          *,
          article:articles(id, title, content, customer_id, status, workflow_stage, created_at, final_approval_at, scheduled_publish_date, auto_publish_enabled, featured_image_url)
        `)
        .eq('user_id', userId)
        .gte('scheduled_date', startOfMonth.toISOString())
        .lte('scheduled_date', endOfMonth.toISOString())
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setQueueItems((data || []).map(item => ({
        ...item,
        article: {
          ...item.article,
          video_title: item.article.title // Use title as fallback for video_title
        }
      })));
    } catch (error) {
      console.error('Error fetching calendar data:', error);
      toast({
        title: "Error",
        description: "Failed to load calendar data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const getItemsForDate = (date: Date) => {
    if (!date) return [];
    const dateStr = date.toDateString();
    return queueItems.filter(item => {
      const itemDate = new Date(item.scheduled_date);
      return itemDate.toDateString() === dateStr;
    });
  };

  const handlePreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleReschedule = async () => {
    if (!selectedItem || !newScheduleDate || !newScheduleTime) return;

    try {
      const newDateTime = `${newScheduleDate}T${newScheduleTime}:00.000Z`;
      
      const { error } = await supabase
        .from('publishing_queue')
        .update({ 
          scheduled_date: newDateTime,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedItem.id);

      if (error) throw error;

      toast({
        title: "Article Rescheduled",
        description: `Article has been rescheduled to ${new Date(newDateTime).toLocaleString()}`
      });

      setIsScheduleDialogOpen(false);
      setSelectedItem(null);
      fetchCalendarData();
      onRefresh();
    } catch (error) {
      console.error('Error rescheduling article:', error);
      toast({
        title: "Error",
        description: "Failed to reschedule article",
        variant: "destructive"
      });
    }
  };

  const handlePublishNow = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('publishing_queue')
        .update({ 
          status: 'publishing',
          updated_at: new Date().toISOString()
        })
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Publishing Started",
        description: "Article is being published now."
      });

      fetchCalendarData();
      onRefresh();
    } catch (error) {
      console.error('Error publishing article:', error);
      toast({
        title: "Error",
        description: "Failed to start publishing",
        variant: "destructive"
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-blue-500';
      case 'scheduled': return 'bg-yellow-500';
      case 'publishing': return 'bg-purple-500';
      case 'published': return 'bg-green-500';
      case 'failed': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const days = getDaysInMonth();
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-8 text-center">
          <div className="text-white">Loading calendar...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Calendar Header */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePreviousMonth} className="border-white/20 text-white hover:bg-white/10">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleNextMonth} className="border-white/20 text-white hover:bg-white/10">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="p-2 text-center text-gray-400 font-medium text-sm">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              const dayItems = day ? getItemsForDate(day) : [];
              const isToday = day && day.toDateString() === new Date().toDateString();

              return (
                <div
                  key={index}
                  className={`min-h-[100px] p-2 border border-white/10 rounded-lg ${
                    day ? 'bg-white/5 hover:bg-white/10 cursor-pointer' : 'bg-transparent'
                  } ${isToday ? 'ring-2 ring-purple-400' : ''}`}
                  onClick={() => day && setSelectedDate(day)}
                >
                  {day && (
                    <>
                      <div className={`text-sm font-medium mb-1 ${
                        isToday ? 'text-purple-400' : 'text-white'
                      }`}>
                        {day.getDate()}
                      </div>
                      <div className="space-y-1">
                        {dayItems.slice(0, 2).map(item => (
                          <div
                            key={item.id}
                            className={`text-xs p-1 rounded truncate text-white ${getStatusColor(item.status)}`}
                            title={item.article.title}
                          >
                            {item.article.title.substring(0, 20)}
                            {item.article.title.length > 20 ? '...' : ''}
                          </div>
                        ))}
                        {dayItems.length > 2 && (
                          <div className="text-xs text-gray-400">
                            +{dayItems.length - 2} more
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Date Details */}
      {selectedDate && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">
              Articles for {selectedDate.toLocaleDateString()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {getItemsForDate(selectedDate).length === 0 ? (
              <div className="text-gray-400 text-center py-8">
                No articles scheduled for this date
              </div>
            ) : (
              <div className="space-y-3">
                {getItemsForDate(selectedDate).map(item => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-white/10 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-white mb-1">{item.article.title}</h4>
                      <p className="text-sm text-gray-400">
                        {new Date(item.scheduled_date).toLocaleTimeString()} • {item.publish_method}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.status === 'published' ? 'default' : 'secondary'}>
                        {item.status}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedItem(item);
                          setNewScheduleDate(item.scheduled_date.split('T')[0]);
                          setNewScheduleTime(item.scheduled_date.split('T')[1].substring(0, 5));
                          setIsScheduleDialogOpen(true);
                        }}
                        className="text-white hover:bg-white/10"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      {item.status === 'pending' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePublishNow(item.id)}
                          className="text-green-400 hover:bg-green-500/10"
                        >
                          <Upload className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Reschedule Dialog */}
      <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Reschedule Article</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-white">Article</Label>
              <div className="text-sm text-gray-400 mt-1">
                {selectedItem?.article.title}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date" className="text-white">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={newScheduleDate}
                  onChange={(e) => setNewScheduleDate(e.target.value)}
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
              <div>
                <Label htmlFor="time" className="text-white">Time</Label>
                <Input
                  id="time"
                  type="time"
                  value={newScheduleTime}
                  onChange={(e) => setNewScheduleTime(e.target.value)}
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleReschedule} className="flex-1">
                <Clock className="w-4 h-4 mr-2" />
                Reschedule
              </Button>
              <Button variant="outline" onClick={() => setIsScheduleDialogOpen(false)} className="border-white/20 text-white">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PublishingCalendar;