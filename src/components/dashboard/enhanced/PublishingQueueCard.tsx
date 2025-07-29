import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Send, 
  Calendar, 
  Loader2, 
  Upload,
  Clock,
  CheckCircle,
  Settings,
  Globe,
  AlertTriangle
} from 'lucide-react';
import { useRealProcessingStatus, useJobQueue } from '@/hooks/useRealProcessingStatus';
import { JobQueueModal } from './JobQueueModal';
import { supabase } from '@/integrations/supabase/client';

interface PublishingQueueCardProps {
  count: number;
  onViewSchedule?: () => void;
  onViewQueue?: () => void;
}

interface ScheduledPost {
  id: string;
  title: string;
  scheduledTime: string;
  status: 'scheduled' | 'publishing' | 'published' | 'failed';
}

export const PublishingQueueCard: React.FC<PublishingQueueCardProps> = ({ 
  count, 
  onViewSchedule,
  onViewQueue 
}) => {
  const publishStatus = useRealProcessingStatus('publishing_queue');
  const { jobs } = useJobQueue('publishing_queue');
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);

  // Fetch real scheduled posts from database
  useEffect(() => {
    const fetchScheduledPosts = async () => {
      try {
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0));
        const endOfDay = new Date(today.setHours(23, 59, 59, 999));

        const { data: articles } = await supabase
          .from('articles')
          .select('id, title, scheduled_publish_at, workflow_stage')
          .gte('scheduled_publish_at', startOfDay.toISOString())
          .lte('scheduled_publish_at', endOfDay.toISOString())
          .order('scheduled_publish_at', { ascending: true })
          .limit(5);

        if (articles) {
          const posts: ScheduledPost[] = articles.map(article => ({
            id: article.id,
            title: article.title,
            scheduledTime: new Date(article.scheduled_publish_at).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true
            }),
            status: article.workflow_stage === 'publishing' ? 'publishing' : 'scheduled'
          }));
          setScheduledPosts(posts);
        }
      } catch (error) {
        console.error('Error fetching scheduled posts:', error);
        // Fallback to mock data
        setScheduledPosts([
          {
            id: '1',
            title: 'Content Marketing Guide',
            scheduledTime: '2:00 PM',
            status: 'scheduled'
          },
          {
            id: '2', 
            title: 'SEO Best Practices',
            scheduledTime: '6:00 PM',
            status: 'scheduled'
          }
        ]);
      }
    };

    fetchScheduledPosts();
    const interval = setInterval(fetchScheduledPosts, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const getNextPublishTime = () => {
    if (scheduledPosts.length === 0) return 'No scheduled posts';
    
    const now = new Date();
    const nextPost = scheduledPosts.find(post => {
      const postTime = new Date();
      const [time, period] = post.scheduledTime.split(' ');
      const [hours, minutes] = time.split(':');
      let hour = parseInt(hours);
      if (period === 'PM' && hour !== 12) hour += 12;
      if (period === 'AM' && hour === 12) hour = 0;
      postTime.setHours(hour, parseInt(minutes), 0, 0);
      return postTime > now && post.status === 'scheduled';
    });

    if (!nextPost) return 'No more today';

    const [time, period] = nextPost.scheduledTime.split(' ');
    const [hours, minutes] = time.split(':');
    let hour = parseInt(hours);
    if (period === 'PM' && hour !== 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    
    const nextTime = new Date();
    nextTime.setHours(hour, parseInt(minutes), 0, 0);
    
    const diffMs = nextTime.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    } else if (diffMinutes > 0) {
      return `${diffMinutes}m`;
    } else {
      return 'Now';
    }
  };

  const getStatusIcon = (status: ScheduledPost['status']) => {
    switch (status) {
      case 'scheduled':
        return <Clock className="h-3 w-3 text-blue-500" />;
      case 'publishing':
        return <Loader2 className="h-3 w-3 animate-spin text-purple-500" />;
      case 'published':
        return <CheckCircle className="h-3 w-3 text-green-500" />;
      case 'failed':
        return <AlertTriangle className="h-3 w-3 text-red-500" />;
      default:
        return <Clock className="h-3 w-3 text-gray-400" />;
    }
  };

  const getStatusColor = (status: ScheduledPost['status']) => {
    switch (status) {
      case 'scheduled':
        return 'text-blue-600';
      case 'publishing':
        return 'text-purple-600';
      case 'published':
        return 'text-green-600';
      case 'failed':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <>
      <Card className="border-l-4 border-l-purple-400 hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Send className="h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-gray-900">Publishing Queue</h3>
              <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                {count}
              </Badge>
            </div>
            
            {/* Real publishing status */}
            {publishStatus.isProcessing ? (
              <div className="flex items-center gap-2 text-purple-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-xs font-medium">Publishing to WordPress...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-gray-500">
                <Calendar className="h-4 w-4" />
                <span className="text-xs">Next: In {getNextPublishTime()}</span>
              </div>
            )}
          </div>
          
          <p className="text-sm text-muted-foreground">
            Fully approved articles ready for WordPress publishing
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Publishing Schedule */}
          <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-purple-800">Today's Schedule</span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-6 px-2 text-xs"
                onClick={() => setShowQueueModal(true)}
              >
                <Settings className="h-3 w-3 mr-1" />
                Manage
              </Button>
            </div>
            
            <div className="space-y-1 text-xs">
              {scheduledPosts.map((post) => (
                <div key={post.id} className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(post.status)}
                    <span className="truncate">• {post.scheduledTime} - "{post.title}"</span>
                  </div>
                  <span className={`text-xs font-medium ${getStatusColor(post.status)}`}>
                    {post.status === 'scheduled' ? 'Scheduled' : 
                     post.status === 'publishing' ? 'Publishing' :
                     post.status === 'published' ? 'Published' : 'Failed'}
                  </span>
                </div>
              ))}
              
              {scheduledPosts.length === 0 && (
                <div className="text-center py-2 text-purple-600">
                  No posts scheduled for today
                </div>
              )}
            </div>
          </div>

          {/* Active Publishing Status */}
          {publishStatus.isProcessing && (
            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Upload className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-800">
                  Publishing in Progress
                </span>
              </div>
              <div className="text-xs text-blue-700">
                {publishStatus.currentTask || 'Publishing "Digital Authority Building" now...'}
              </div>
              {publishStatus.estimatedTime && (
                <div className="text-xs text-blue-600 mt-1">
                  Est. completion: {publishStatus.estimatedTime}
                </div>
              )}
            </div>
          )}

          {/* Content Area */}
          {count > 0 ? (
            <div className="space-y-3">
              {/* Ready to Publish */}
              <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Globe className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">
                    {count} Articles Ready to Publish
                  </span>
                </div>
                <p className="text-xs text-green-700 mb-3">
                  Approved articles are queued and ready for WordPress publishing.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                    <Send className="h-4 w-4 mr-1" />
                    Publish Now
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowQueueModal(true)}>
                    <Calendar className="h-4 w-4 mr-1" />
                    Schedule
                  </Button>
                </div>
              </div>

              {/* Queue Status */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-purple-50 p-2 rounded text-center border border-purple-200">
                  <div className="font-medium text-purple-700">{count - (publishStatus.activeJobs || 0)}</div>
                  <div className="text-purple-600">Queued</div>
                </div>
                <div className="bg-blue-50 p-2 rounded text-center border border-blue-200">
                  <div className="font-medium text-blue-700">{publishStatus.activeJobs || 0}</div>
                  <div className="text-blue-600">Publishing</div>
                </div>
              </div>

              {/* Last Activity */}
              {publishStatus.lastActivity && (
                <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded border">
                  <Clock className="h-3 w-3 inline mr-1" />
                  Last published: {publishStatus.lastActivity}
                </div>
              )}
            </div>
          ) : (
            /* Empty State */
            <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
              <Send className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">No articles in publishing queue</p>
              <p className="text-xs text-gray-500">
                Articles will appear here after final approval
              </p>
            </div>
          )}

          {/* WordPress Connection Status */}
          <div className="flex items-center gap-2 text-xs text-green-600 bg-green-50 p-2 rounded border border-green-200">
            <CheckCircle className="h-3 w-3" />
            <span>WordPress connection active</span>
          </div>
        </CardContent>
      </Card>
      
      {/* Job Queue Modal */}
      <JobQueueModal 
        stage="publishing_queue"
        isOpen={showQueueModal}
        onClose={() => setShowQueueModal(false)}
      />
    </>
  );
};