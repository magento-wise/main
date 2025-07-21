import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Clock,
  Calendar,
  Repeat,
  Save,
  Play,
  Pause,
  Settings,
  Target,
  TrendingUp,
  BarChart3,
  Zap,
  AlertCircle,
  CheckCircle
} from 'lucide-react';

interface FrequencyRule {
  id: string;
  name: string;
  frequency_type: 'daily' | 'weekly' | 'monthly';
  frequency_value: number;
  start_time: string;
  end_time?: string;
  days_of_week?: number[];
  day_of_month?: number;
  is_active: boolean;
  next_execution: string;
  content_filter: any;
  auto_approve: boolean;
  publishing_settings: any;
  user_id: string;
  created_at: string;
  updated_at: string;
}

interface FrequencySchedulerProps {
  userId: string;
  onRuleUpdate: () => void;
}

const FrequencyScheduler: React.FC<FrequencySchedulerProps> = ({ userId, onRuleUpdate }) => {
  const { toast } = useToast();
  const [rules, setRules] = useState<FrequencyRule[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newRule, setNewRule] = useState({
    name: '',
    frequency_type: 'weekly' as 'daily' | 'weekly' | 'monthly',
    frequency_value: 1,
    start_time: '10:00',
    end_time: '',
    days_of_week: [1, 3, 5], // Monday, Wednesday, Friday
    day_of_month: 1,
    auto_approve: true,
    content_filter: {
      min_views: 1000,
      min_duration: 300,
      exclude_keywords: [],
      include_keywords: []
    },
    publishing_settings: {
      wordpress_category: 'blog',
      social_media_enabled: false,
      email_notification: true
    }
  });

  useEffect(() => {
    fetchFrequencyRules();
  }, [userId]);

  const fetchFrequencyRules = async () => {
    try {
      // For now, we'll simulate frequency rules since the table might not exist
      // In a real implementation, you'd create a frequency_rules table
      const mockRules: FrequencyRule[] = [
        {
          id: '1',
          name: 'Weekly Tech Reviews',
          frequency_type: 'weekly',
          frequency_value: 1,
          start_time: '10:00',
          days_of_week: [1, 3, 5],
          is_active: true,
          next_execution: new Date(Date.now() + 86400000).toISOString(),
          content_filter: { min_views: 1000 },
          auto_approve: true,
          publishing_settings: { wordpress_category: 'tech' },
          user_id: userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          id: '2',
          name: 'Monthly Roundup',
          frequency_type: 'monthly',
          frequency_value: 1,
          start_time: '14:00',
          day_of_month: 15,
          is_active: false,
          next_execution: new Date(Date.now() + 86400000 * 30).toISOString(),
          content_filter: { min_views: 5000 },
          auto_approve: false,
          publishing_settings: { wordpress_category: 'roundup' },
          user_id: userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ];
      
      setRules(mockRules);
    } catch (error) {
      console.error('Error fetching frequency rules:', error);
      toast({
        title: "Error",
        description: "Failed to load frequency rules",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRule = async () => {
    try {
      // In a real implementation, you'd insert into frequency_rules table
      const newRuleWithId = {
        ...newRule,
        id: Date.now().toString(),
        user_id: userId,
        is_active: true,
        next_execution: calculateNextExecution(newRule),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      setRules([...rules, newRuleWithId]);
      setIsCreating(false);
      setNewRule({
        name: '',
        frequency_type: 'weekly',
        frequency_value: 1,
        start_time: '10:00',
        end_time: '',
        days_of_week: [1, 3, 5],
        day_of_month: 1,
        auto_approve: true,
        content_filter: {
          min_views: 1000,
          min_duration: 300,
          exclude_keywords: [],
          include_keywords: []
        },
        publishing_settings: {
          wordpress_category: 'blog',
          social_media_enabled: false,
          email_notification: true
        }
      });

      toast({
        title: "Frequency Rule Created",
        description: `Rule "${newRuleWithId.name}" has been created successfully.`
      });

      onRuleUpdate();
    } catch (error) {
      console.error('Error creating frequency rule:', error);
      toast({
        title: "Error",
        description: "Failed to create frequency rule",
        variant: "destructive"
      });
    }
  };

  const calculateNextExecution = (rule: any) => {
    const now = new Date();
    let nextExecution = new Date();

    switch (rule.frequency_type) {
      case 'daily':
        nextExecution.setDate(now.getDate() + rule.frequency_value);
        break;
      case 'weekly':
        const nextDay = rule.days_of_week[0];
        const daysUntilNext = (nextDay - now.getDay() + 7) % 7;
        nextExecution.setDate(now.getDate() + daysUntilNext);
        break;
      case 'monthly':
        nextExecution.setMonth(now.getMonth() + rule.frequency_value);
        nextExecution.setDate(rule.day_of_month);
        break;
    }

    const [hours, minutes] = rule.start_time.split(':');
    nextExecution.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    return nextExecution.toISOString();
  };

  const toggleRuleStatus = async (ruleId: string, isActive: boolean) => {
    try {
      setRules(rules.map(rule => 
        rule.id === ruleId 
          ? { ...rule, is_active: isActive, updated_at: new Date().toISOString() }
          : rule
      ));

      toast({
        title: isActive ? "Rule Activated" : "Rule Paused",
        description: `Frequency rule has been ${isActive ? 'activated' : 'paused'}.`
      });

      onRuleUpdate();
    } catch (error) {
      console.error('Error toggling rule status:', error);
      toast({
        title: "Error",
        description: "Failed to update rule status",
        variant: "destructive"
      });
    }
  };

  const deleteRule = async (ruleId: string) => {
    try {
      setRules(rules.filter(rule => rule.id !== ruleId));

      toast({
        title: "Rule Deleted",
        description: "Frequency rule has been deleted successfully."
      });

      onRuleUpdate();
    } catch (error) {
      console.error('Error deleting rule:', error);
      toast({
        title: "Error",
        description: "Failed to delete rule",
        variant: "destructive"
      });
    }
  };

  const getFrequencyDescription = (rule: FrequencyRule) => {
    switch (rule.frequency_type) {
      case 'daily':
        return `Every ${rule.frequency_value} day${rule.frequency_value > 1 ? 's' : ''} at ${rule.start_time}`;
      case 'weekly':
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const days = rule.days_of_week?.map(day => dayNames[day]).join(', ') || 'N/A';
        return `Weekly on ${days} at ${rule.start_time}`;
      case 'monthly':
        return `Monthly on day ${rule.day_of_month} at ${rule.start_time}`;
      default:
        return 'Unknown frequency';
    }
  };

  const formatNextExecution = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `In ${diffDays} day${diffDays > 1 ? 's' : ''}`;
    } else if (diffHours > 0) {
      return `In ${diffHours} hour${diffHours > 1 ? 's' : ''}`;
    } else {
      return 'Soon';
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-8 text-center">
          <div className="text-white">Loading frequency rules...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Repeat className="w-5 h-5" />
              Frequency-Based Publishing
            </CardTitle>
            <Button 
              onClick={() => setIsCreating(true)} 
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Repeat className="w-4 h-4 mr-2" />
              Add Rule
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Active Rules */}
      {rules.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Active Frequency Rules</h3>
          {rules.map((rule) => (
            <Card key={rule.id} className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-semibold text-white">{rule.name}</h4>
                      <Badge variant={rule.is_active ? 'default' : 'secondary'}>
                        {rule.is_active ? (
                          <>
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <Pause className="w-3 h-3 mr-1" />
                            Paused
                          </>
                        )}
                      </Badge>
                    </div>
                    
                    <p className="text-gray-300 mb-2">{getFrequencyDescription(rule)}</p>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        Next: {formatNextExecution(rule.next_execution)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Target className="w-4 h-4" />
                        {rule.auto_approve ? 'Auto-approve' : 'Manual review'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleRuleStatus(rule.id, !rule.is_active)}
                      className={`text-white hover:bg-white/10 ${
                        rule.is_active ? 'text-orange-400 hover:bg-orange-500/10' : 'text-green-400 hover:bg-green-500/10'
                      }`}
                    >
                      {rule.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteRule(rule.id)}
                      className="text-red-400 hover:bg-red-500/10"
                    >
                      <AlertCircle className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create New Rule */}
      {isCreating && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Create Frequency Rule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label className="text-white">Rule Name</Label>
              <Input
                value={newRule.name}
                onChange={(e) => setNewRule({...newRule, name: e.target.value})}
                placeholder="e.g., Weekly Tech Reviews"
                className="bg-white/5 border-white/20 text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Frequency Type</Label>
                <Select 
                  value={newRule.frequency_type} 
                  onValueChange={(value: any) => setNewRule({...newRule, frequency_type: value})}
                >
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-white">Publishing Time</Label>
                <Input
                  type="time"
                  value={newRule.start_time}
                  onChange={(e) => setNewRule({...newRule, start_time: e.target.value})}
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
            </div>

            {newRule.frequency_type === 'weekly' && (
              <div>
                <Label className="text-white">Days of Week</Label>
                <div className="flex gap-2 mt-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                    <Button
                      key={day}
                      variant={newRule.days_of_week.includes(index) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        const updatedDays = newRule.days_of_week.includes(index)
                          ? newRule.days_of_week.filter(d => d !== index)
                          : [...newRule.days_of_week, index];
                        setNewRule({...newRule, days_of_week: updatedDays});
                      }}
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      {day}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {newRule.frequency_type === 'monthly' && (
              <div>
                <Label className="text-white">Day of Month</Label>
                <Input
                  type="number"
                  min="1"
                  max="31"
                  value={newRule.day_of_month}
                  onChange={(e) => setNewRule({...newRule, day_of_month: parseInt(e.target.value)})}
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Switch
                  id="auto-approve"
                  checked={newRule.auto_approve}
                  onCheckedChange={(checked) => setNewRule({...newRule, auto_approve: checked})}
                />
                <Label htmlFor="auto-approve" className="text-white">
                  Auto-approve generated articles
                </Label>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleCreateRule} className="flex-1">
                <Save className="w-4 h-4 mr-2" />
                Create Rule
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setIsCreating(false)}
                className="border-white/20 text-white hover:bg-white/10"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {rules.length === 0 && !isCreating && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-8 text-center">
            <Repeat className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-semibold text-white mb-2">No Frequency Rules</h3>
            <p className="text-gray-400 mb-4">
              Create frequency rules to automatically schedule content publication based on your preferred schedule.
            </p>
            <Button onClick={() => setIsCreating(true)} className="bg-purple-600 hover:bg-purple-700">
              <Repeat className="w-4 h-4 mr-2" />
              Create Your First Rule
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FrequencyScheduler;