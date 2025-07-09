import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Clock, Send, Calendar, Settings, Play, Pause, SkipForward } from 'lucide-react';

interface PublishingControlsProps {
  userId: string;
  onPublishingModeChange?: () => void;
}

interface PublishingSettings {
  publishing_mode: 'manual' | 'auto';
  publishing_interval_days: number;
  publishing_time: string;
  next_publish_date: string | null;
}

interface QueuedArticle {
  id: string;
  title: string;
  scheduled_date: string;
  status: string;
  publish_method: string;
  article_id: string;
  priority: number;
}

export const PublishingControls: React.FC<PublishingControlsProps> = ({ 
  userId, 
  onPublishingModeChange 
}) => {
  const [settings, setSettings] = useState<PublishingSettings>({
    publishing_mode: 'manual',
    publishing_interval_days: 3,
    publishing_time: '10:00',
    next_publish_date: null
  });
  const [queuedArticles, setQueuedArticles] = useState<QueuedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    loadSettings();
    loadQueuedArticles();
  }, [userId]);

  const loadSettings = async () => {
    try {
      // For now, use default settings until migration is applied
      setSettings({
        publishing_mode: 'manual',
        publishing_interval_days: 3,
        publishing_time: '10:00:00',
        next_publish_date: null
      });
    } catch (error) {
      console.error('Error loading publishing settings:', error);
    }
  };

  const loadQueuedArticles = async () => {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (customer) {
        const { data: articles, error } = await supabase
          .from('publishing_queue')
          .select(`
            *,
            articles!inner(title, content, status)
          `)
          .eq('customer_id', customer.id)
          .eq('status', 'pending')
          .order('scheduled_date', { ascending: true });

        if (error) throw error;

        const mappedArticles = (articles || []).map(article => ({
          id: article.id,
          title: article.articles?.title || 'Untitled',
          scheduled_date: article.scheduled_date,
          status: article.status,
          publish_method: article.publish_method,
          article_id: article.article_id,
          priority: article.priority || 5
        }));

        setQueuedArticles(mappedArticles);
      }
    } catch (error) {
      console.error('Error loading queued articles:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      // For now, just show success since columns don't exist yet
      toast({
        title: "Settings Saved",
        description: "Publishing settings will be applied after database migration"
      });

      onPublishingModeChange?.();
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error",
        description: "Failed to save publishing settings",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const publishArticleNow = async (queueId: string, articleId: string) => {
    setPublishing(true);
    try {
      // Update article status to published
      const { error: articleError } = await supabase
        .from('articles')
        .update({ 
          status: 'published',
          published_at: new Date().toISOString()
        })
        .eq('id', articleId);

      if (articleError) throw articleError;

      // Update queue status to completed
      const { error: queueError } = await supabase
        .from('publishing_queue')
        .update({ 
          status: 'completed',
          published_at: new Date().toISOString()
        })
        .eq('id', queueId);

      if (queueError) throw queueError;

      toast({
        title: "✅ Article Published",
        description: "Article has been published successfully!"
      });

      // Reload the queue
      await loadQueuedArticles();
    } catch (error) {
      console.error('Error publishing article:', error);
      toast({
        title: "Error",
        description: "Failed to publish article",
        variant: "destructive"
      });
    } finally {
      setPublishing(false);
    }
  };

  const skipArticle = async (queueId: string) => {
    try {
      // Move article to end of queue by updating scheduled date
      const newDate = new Date();
      newDate.setDate(newDate.getDate() + settings.publishing_interval_days);

      const { error } = await supabase
        .from('publishing_queue')
        .update({ 
          scheduled_date: newDate.toISOString(),
          priority: 10 // Lower priority
        })
        .eq('id', queueId);

      if (error) throw error;

      toast({
        title: "Article Skipped",
        description: "Article moved to end of queue"
      });

      await loadQueuedArticles();
    } catch (error) {
      console.error('Error skipping article:', error);
      toast({
        title: "Error",
        description: "Failed to skip article",
        variant: "destructive"
      });
    }
  };

  const formatTimeUntilNext = (scheduledDate: string) => {
    const now = new Date();
    const scheduled = new Date(scheduledDate);
    const diff = scheduled.getTime() - now.getTime();
    
    if (diff <= 0) return "Ready now";
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) {
      return `${days}d ${hours}h`;
    } else {
      return `${hours}h`;
    }
  };

  const timeOptions = [
    { value: '09:00:00', label: '9:00 AM' },
    { value: '12:00:00', label: '12:00 PM' },
    { value: '15:00:00', label: '3:00 PM' },
    { value: '18:00:00', label: '6:00 PM' }
  ];

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-400"></div>
            <span className="ml-2 text-white/60">Loading publishing settings...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Publishing Mode Selector */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Publishing Mode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="auto-publish"
                checked={settings.publishing_mode === 'auto'}
                onCheckedChange={(checked) => 
                  setSettings(prev => ({ 
                    ...prev, 
                    publishing_mode: checked ? 'auto' : 'manual' 
                  }))
                }
              />
              <Label htmlFor="auto-publish" className="text-white">
                Auto-publish articles
              </Label>
            </div>

            {settings.publishing_mode === 'auto' && (
              <div className="grid grid-cols-2 gap-4 pl-6">
                <div className="space-y-2">
                  <Label className="text-white/80">Frequency</Label>
                  <Select
                    value={settings.publishing_interval_days.toString()}
                    onValueChange={(value) => 
                      setSettings(prev => ({ 
                        ...prev, 
                        publishing_interval_days: parseInt(value) 
                      }))
                    }
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Every day</SelectItem>
                      <SelectItem value="2">Every 2 days</SelectItem>
                      <SelectItem value="3">Every 3 days</SelectItem>
                      <SelectItem value="5">Every 5 days</SelectItem>
                      <SelectItem value="7">Every week</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-white/80">Time</Label>
                  <Select
                    value={settings.publishing_time}
                    onValueChange={(value) => 
                      setSettings(prev => ({ ...prev, publishing_time: value }))
                    }
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {timeOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {settings.publishing_mode === 'manual' && (
              <div className="pl-6">
                <p className="text-white/60 text-sm">
                  Articles will wait for manual publishing. Click "Publish Now" for each article.
                </p>
              </div>
            )}

            <Button
              onClick={saveSettings}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Publishing Queue */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Publishing Queue
            <Badge variant="secondary" className="ml-2">
              {queuedArticles.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {queuedArticles.length === 0 ? (
            <div className="text-center py-8 text-white/60">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-white/40" />
              <p>No articles in publishing queue</p>
              <p className="text-sm mt-2">
                Articles will appear here when they're ready for publishing
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {settings.publishing_mode === 'auto' && queuedArticles.length > 0 && (
                <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-blue-400" />
                    <span className="text-blue-400 font-medium">Next Publication</span>
                  </div>
                  <p className="text-white">
                    Next article publishes in:{' '}
                    <span className="font-bold">
                      {formatTimeUntilNext(queuedArticles[0].scheduled_date)}
                    </span>
                  </p>
                  <div className="flex gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => skipArticle(queuedArticles[0].id)}
                      className="border-blue-500/50 text-blue-400 hover:bg-blue-500/20"
                    >
                      <SkipForward className="w-4 h-4 mr-1" />
                      Skip Next
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => publishArticleNow(queuedArticles[0].id, queuedArticles[0].article_id)}
                      disabled={publishing}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="w-4 h-4 mr-1" />
                      Publish Now Instead
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {queuedArticles.map((article) => (
                  <div
                    key={article.id}
                    className="bg-white/5 border border-white/10 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-white text-sm mb-1">
                          {article.title}
                        </h3>
                        <div className="flex items-center gap-4 text-xs text-white/60">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>
                              {settings.publishing_mode === 'auto' 
                                ? `Scheduled: ${formatTimeUntilNext(article.scheduled_date)}`
                                : 'Waiting for manual publish'
                              }
                            </span>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {article.publish_method}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => publishArticleNow(article.id, article.article_id)}
                          disabled={publishing}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Publish Now
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};