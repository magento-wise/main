import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Clock, Send, Calendar, Settings, CheckCircle, AlertCircle, Youtube } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface PublishingControlsProps {
  userId: string;
  onPublishingModeChange?: (mode: 'auto' | 'manual') => void;
}

interface PublishingSettings {
  publishingMode: 'auto' | 'manual';
  intervalDays: number;
  publishingTime: string;
  nextPublishDate: string | null;
}

interface QueuedArticle {
  id: string;
  title: string;
  excerpt: string;
  video_title?: string; // Made optional since we're not fetching from articles_with_video_info anymore
  created_at: string;
  scheduled_publish_at: string | null;
  status: string;
  customer_id: string;
}

export const PublishingControls: React.FC<PublishingControlsProps> = ({ 
  userId, 
  onPublishingModeChange 
}) => {
  const [settings, setSettings] = useState<PublishingSettings>({
    publishingMode: 'manual',
    intervalDays: 3,
    publishingTime: '10:00',
    nextPublishDate: null
  });
  const [queuedArticles, setQueuedArticles] = useState<QueuedArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
    loadQueuedArticles();
  }, [userId]);

  const loadSettings = async () => {
    try {
      const { data: customer, error } = await supabase
        .from('customers')
        .select('publishing_mode, publishing_interval_days, publishing_time, next_publish_date')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      if (customer) {
        setSettings({
          publishingMode: (customer.publishing_mode === 'auto' ? 'auto' : 'manual'),
          intervalDays: customer.publishing_interval_days || 3,
          publishingTime: customer.publishing_time || '10:00',
          nextPublishDate: customer.next_publish_date
        });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      // Use defaults if loading fails
      setSettings({
        publishingMode: 'manual',
        intervalDays: 3,
        publishingTime: '10:00',
        nextPublishDate: null
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadQueuedArticles = async () => {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (!customer) return;

      const { data: articles, error } = await supabase
        .from('articles')
        .select('id, title, excerpt, created_at, scheduled_publish_at, status, customer_id')
        .eq('customer_id', customer.id)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setQueuedArticles((articles || []).map(article => ({
        ...article,
        video_title: article.title // Use title as fallback for video_title
      })));
    } catch (error) {
      console.error('Error loading queued articles:', error);
    }
  };

  const saveSettings = async () => {
    try {
      setIsSaving(true);
      
      const { error } = await supabase
        .from('customers')
        .update({
          publishing_mode: settings.publishingMode,
          publishing_interval_days: settings.intervalDays,
          publishing_time: settings.publishingTime + ':00'
        })
        .eq('user_id', userId);

      if (error) throw error;

      toast({
        title: "Settings Saved",
        description: "Publishing settings updated successfully",
      });

      onPublishingModeChange?.(settings.publishingMode);
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const publishArticleNow = async (queueId: string, articleId: string) => {
    try {
      setIsPublishing(queueId);
      
      // Update article status to published
      const { error: articleError } = await supabase
        .from('articles')
        .update({ 
          status: 'published',
          published_at: new Date().toISOString()
        })
        .eq('id', articleId);

      if (articleError) throw articleError;

      // Remove from queue by updating status
      const { error: queueError } = await supabase
        .from('publishing_queue')
        .update({ 
          status: 'completed',
          published_at: new Date().toISOString()
        })
        .eq('id', queueId);

      if (queueError) throw queueError;

      toast({
        title: "Article Published",
        description: "Article has been published successfully",
      });

      // Refresh the queue
      loadQueuedArticles();
    } catch (error) {
      console.error('Error publishing article:', error);
      toast({
        title: "Publishing Failed",
        description: "Failed to publish article",
        variant: "destructive"
      });
    } finally {
      setIsPublishing(null);
    }
  };

  const skipArticle = async (queueId: string) => {
    try {
      // Move article to end of queue by updating priority
      const { error } = await supabase
        .from('publishing_queue')
        .update({ 
          priority: 1,
          scheduled_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        })
        .eq('id', queueId);

      if (error) throw error;

      toast({
        title: "Article Skipped",
        description: "Article moved to end of queue",
      });

      loadQueuedArticles();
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
    
    if (diff <= 0) return 'Ready to publish';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) {
      return `${days}d ${hours}h`;
    } else {
      return `${hours}h`;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-white">Loading publishing controls...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Publishing Mode Settings */}
      <Card className="bg-white/10 backdrop-blur-md border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Publishing Mode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Switch 
                  checked={settings.publishingMode === 'auto'}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({ ...prev, publishingMode: checked ? 'auto' : 'manual' }))
                  }
                />
                <span className="text-white font-medium">
                  Auto-publish every {settings.intervalDays} days
                </span>
              </div>
              {settings.publishingMode === 'auto' && (
                <div className="flex items-center gap-4 ml-8">
                  <div className="flex items-center gap-2">
                    <span className="text-white/70">Every</span>
                    <Select 
                      value={settings.intervalDays.toString()} 
                      onValueChange={(value) => setSettings(prev => ({ ...prev, intervalDays: parseInt(value) }))}
                    >
                      <SelectTrigger className="w-20 bg-white/10 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1</SelectItem>
                        <SelectItem value="2">2</SelectItem>
                        <SelectItem value="3">3</SelectItem>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="7">7</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-white/70">days at</span>
                  </div>
                  <Select 
                    value={settings.publishingTime} 
                    onValueChange={(value) => setSettings(prev => ({ ...prev, publishingTime: value }))}
                  >
                    <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="09:00">9:00 AM</SelectItem>
                      <SelectItem value="10:00">10:00 AM</SelectItem>
                      <SelectItem value="12:00">12:00 PM</SelectItem>
                      <SelectItem value="15:00">3:00 PM</SelectItem>
                      <SelectItem value="18:00">6:00 PM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <Button 
              onClick={saveSettings}
              disabled={isSaving}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSaving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
          
          {settings.publishingMode === 'manual' && (
            <div className="text-white/70 text-sm">
              Manual mode: You'll need to publish each article individually
            </div>
          )}
        </CardContent>
      </Card>

      {/* Next Publish Schedule */}
      {settings.publishingMode === 'auto' && settings.nextPublishDate && (
        <Card className="bg-blue-500/20 border-blue-500/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-blue-300" />
                <div>
                  <div className="text-white font-medium">
                    Next article publishes in: {formatTimeUntilNext(settings.nextPublishDate)}
                  </div>
                  <div className="text-blue-200 text-sm">
                    {new Date(settings.nextPublishDate).toLocaleDateString()} at {settings.publishingTime}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  Skip Next
                </Button>
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                  Publish Now Instead
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Publishing Queue */}
      <Card className="bg-white/10 backdrop-blur-md border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Send className="w-5 h-5" />
            Publishing Queue ({queuedArticles.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {queuedArticles.length > 0 ? (
              queuedArticles.map((article) => (
                <Card key={article.id} className="bg-white/10 backdrop-blur-md border-white/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-white mb-1">{article.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-blue-200 mb-2">
                          <span className="flex items-center gap-1">
                            <Youtube className="w-4 h-4" />
                            {article.video_title}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(article.created_at).toLocaleDateString()}
                          </span>
                          <Badge variant="outline" className="border-green-500/50 text-green-400">
                            Ready to publish
                          </Badge>
                        </div>
                        <p className="text-white/80 text-sm line-clamp-1">{article.excerpt}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        {article.scheduled_publish_at && (
                          <div className="text-sm text-blue-200 mr-2">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTimeUntilNext(article.scheduled_publish_at)}
                            </div>
                          </div>
                        )}
                        <Button
                          size="sm"
                          onClick={() => publishArticleNow(article.id, article.id)}
                          disabled={isPublishing === article.id}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {isPublishing === article.id ? (
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                              Publishing...
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Send className="w-4 h-4" />
                              Publish Now
                            </div>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="text-white/70 mb-2">No articles ready to publish</div>
                <div className="text-white/50 text-sm">
                  Approve some articles to add them to the publishing queue
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};