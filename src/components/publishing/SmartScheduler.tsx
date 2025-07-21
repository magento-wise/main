import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Brain,
  Calendar,
  Clock,
  TrendingUp,
  Target,
  Zap,
  BarChart3,
  CheckCircle,
  AlertCircle,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface OptimalTimeSlot {
  datetime: string;
  engagement_score: number;
  confidence: number;
  reasoning: string;
}

interface SmartScheduleResponse {
  success: boolean;
  scheduled_count: number;
  optimal_slots: OptimalTimeSlot[];
  scheduled_articles: any[];
  engagement_insights: {
    total_patterns: number;
    best_days: string[];
    best_hours: number[];
  };
}

interface SmartSchedulerProps {
  selectedArticles: string[];
  onScheduleComplete: () => void;
  userId: string;
}

const SmartScheduler: React.FC<SmartSchedulerProps> = ({ 
  selectedArticles, 
  onScheduleComplete, 
  userId 
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [optimalSlots, setOptimalSlots] = useState<OptimalTimeSlot[]>([]);
  const [insights, setInsights] = useState<any>(null);
  const [daysAhead, setDaysAhead] = useState(7);
  const [maxPostsPerDay, setMaxPostsPerDay] = useState(2);
  const [preferredHours, setPreferredHours] = useState<number[]>([9, 10, 14, 15, 16]);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);

  useEffect(() => {
    if (selectedArticles.length > 0) {
      analyzeOptimalTimes();
    }
  }, [selectedArticles, daysAhead, maxPostsPerDay]);

  const analyzeOptimalTimes = async () => {
    setAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('smart-publishing-scheduler', {
        body: {
          user_id: userId,
          article_ids: selectedArticles,
          days_ahead: daysAhead,
          max_posts_per_day: maxPostsPerDay,
          preferred_time_slots: preferredHours
        }
      });

      if (error) throw error;

      const response: SmartScheduleResponse = data;
      if (response.success) {
        setOptimalSlots(response.optimal_slots);
        setInsights(response.engagement_insights);
        setSelectedSlots(response.optimal_slots.slice(0, selectedArticles.length).map(slot => slot.datetime));
        
        toast({
          title: "✨ Smart Analysis Complete",
          description: `Found ${response.optimal_slots.length} optimal time slots based on your engagement patterns.`,
        });
      } else {
        throw new Error('Smart scheduling analysis failed');
      }
    } catch (error) {
      console.error('Smart scheduling error:', error);
      toast({
        title: "Analysis Error",
        description: "Failed to analyze optimal times. Using default recommendations.",
        variant: "destructive"
      });
      // Set default slots as fallback
      setDefaultOptimalSlots();
    } finally {
      setAnalyzing(false);
    }
  };

  const setDefaultOptimalSlots = () => {
    const slots: OptimalTimeSlot[] = [];
    const now = new Date();
    
    for (let day = 1; day <= daysAhead; day++) {
      const date = new Date(now);
      date.setDate(date.getDate() + day);
      
      [9, 14].forEach((hour, index) => {
        if (slots.length < selectedArticles.length * 2) {
          date.setHours(hour, 0, 0, 0);
          slots.push({
            datetime: date.toISOString(),
            engagement_score: 85,
            confidence: 70,
            reasoning: "Default optimal time based on industry best practices"
          });
        }
      });
    }
    
    setOptimalSlots(slots);
    setSelectedSlots(slots.slice(0, selectedArticles.length).map(slot => slot.datetime));
  };

  const executeSmartSchedule = async () => {
    setLoading(true);
    try {
      // Update selected articles with their scheduled times
      const schedulePromises = selectedArticles.slice(0, selectedSlots.length).map(async (articleId, index) => {
        const scheduledTime = selectedSlots[index];
        if (!scheduledTime) return null;

        const { error } = await supabase
          .from('publishing_queue')
          .update({
            scheduled_date: scheduledTime,
            status: 'scheduled',
            updated_at: new Date().toISOString()
          })
          .eq('article_id', articleId)
          .eq('user_id', userId);

        if (error) throw error;
        return { articleId, scheduledTime };
      });

      const results = await Promise.all(schedulePromises);
      const successCount = results.filter(r => r !== null).length;

      toast({
        title: "🎯 Smart Scheduling Complete",
        description: `Successfully scheduled ${successCount} articles using AI-optimized time slots.`,
      });

      onScheduleComplete();
    } catch (error) {
      console.error('Execute smart schedule error:', error);
      toast({
        title: "Scheduling Error",
        description: "Failed to apply smart schedule. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-400';
    if (confidence >= 60) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const getEngagementColor = (score: number) => {
    if (score >= 100) return 'text-green-400';
    if (score >= 80) return 'text-blue-400';
    return 'text-gray-400';
  };

  const formatTimeSlot = (datetime: string) => {
    try {
      const date = parseISO(datetime);
      return {
        date: format(date, 'MMM dd, yyyy'),
        time: format(date, 'h:mm a'),
        day: format(date, 'EEEE')
      };
    } catch {
      return { date: 'Invalid', time: 'Invalid', day: 'Invalid' };
    }
  };

  const toggleSlotSelection = (datetime: string) => {
    setSelectedSlots(prev => 
      prev.includes(datetime) 
        ? prev.filter(slot => slot !== datetime)
        : [...prev, datetime].slice(0, selectedArticles.length)
    );
  };

  if (selectedArticles.length === 0) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-8 text-center">
          <Brain className="w-16 h-16 mx-auto mb-4 text-purple-400 opacity-50" />
          <h3 className="text-xl font-semibold text-white mb-2">Smart Scheduling</h3>
          <p className="text-gray-400">Select articles to analyze optimal publishing times using AI.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Smart Analysis Header */}
      <Card className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 backdrop-blur-md border-purple-300/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Sparkles className="w-5 h-5 text-purple-400" />
            AI-Powered Smart Scheduling
          </CardTitle>
          <CardDescription className="text-purple-200">
            Analyzing {selectedArticles.length} articles for optimal publishing times based on engagement patterns
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Configuration Controls */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Target className="w-5 h-5" />
            Scheduling Parameters
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white mb-2 block">Days to Schedule Ahead</Label>
              <Select value={daysAhead.toString()} onValueChange={(value) => setDaysAhead(parseInt(value))}>
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 days</SelectItem>
                  <SelectItem value="7">1 week</SelectItem>
                  <SelectItem value="14">2 weeks</SelectItem>
                  <SelectItem value="30">1 month</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label className="text-white mb-2 block">Max Posts Per Day</Label>
              <Select value={maxPostsPerDay.toString()} onValueChange={(value) => setMaxPostsPerDay(parseInt(value))}>
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 post</SelectItem>
                  <SelectItem value="2">2 posts</SelectItem>
                  <SelectItem value="3">3 posts</SelectItem>
                  <SelectItem value="4">4 posts</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button 
            onClick={analyzeOptimalTimes} 
            disabled={analyzing}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {analyzing ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                Re-analyze Optimal Times
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Engagement Insights */}
      {insights && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-400" />
              Engagement Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-gray-400 text-sm">Best Publishing Days</Label>
                <div className="flex gap-1 mt-1">
                  {insights.best_days.map((day: string, index: number) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {day}
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <Label className="text-gray-400 text-sm">Optimal Hours</Label>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {insights.best_hours.map((hour: number, index: number) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {hour}:00
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <Label className="text-gray-400 text-sm">Data Points</Label>
                <p className="text-white font-semibold">{insights.total_patterns} patterns analyzed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Optimal Time Slots */}
      {optimalSlots.length > 0 && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-green-400" />
              Recommended Time Slots
              <Badge variant="outline" className="ml-auto">
                {selectedSlots.length} of {selectedArticles.length} selected
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {optimalSlots.slice(0, 10).map((slot, index) => {
                const { date, time, day } = formatTimeSlot(slot.datetime);
                const isSelected = selectedSlots.includes(slot.datetime);
                
                return (
                  <div 
                    key={index}
                    className={`p-4 rounded-lg border transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-green-500/20 border-green-400/50' 
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                    onClick={() => toggleSlotSelection(slot.datetime)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Checkbox 
                          checked={isSelected}
                          onChange={() => {}} // Handled by parent onClick
                          className="pointer-events-none"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-white font-medium">{date}</span>
                            <Badge variant="outline" className="text-xs">{day}</Badge>
                          </div>
                          <div className="flex items-center gap-4 mt-1">
                            <span className="text-blue-400 font-semibold">{time}</span>
                            <span className={`text-sm ${getEngagementColor(slot.engagement_score)}`}>
                              📊 Score: {slot.engagement_score}
                            </span>
                            <span className={`text-sm ${getConfidenceColor(slot.confidence)}`}>
                              🎯 {slot.confidence}% confidence
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {isSelected && <CheckCircle className="w-5 h-5 text-green-400" />}
                    </div>
                    
                    <div className="mt-2 text-sm text-gray-400">
                      💡 {slot.reasoning}
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="mt-6 flex gap-3">
              <Button 
                onClick={executeSmartSchedule}
                disabled={loading || selectedSlots.length === 0}
                className="bg-green-600 hover:bg-green-700 flex-1"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Scheduling...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Apply Smart Schedule ({selectedSlots.length})
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SmartScheduler;