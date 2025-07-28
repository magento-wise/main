import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Youtube, 
  Users, 
  ChevronDown, 
  ChevronRight,
  ExternalLink,
  CheckCircle,
  Clock,
  AlertTriangle,
  FileText,
  BarChart3
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

interface YouTubeChannel {
  id: string;
  channel_url: string;
  channel_name: string;
  channel_id: string;
  subscriber_count: number;
  active_status: boolean;
  articles_generated: number;
  created_at: string;
  video_count?: number;
  avatar_url?: string;
  channel_title?: string;
  customer_id: string;
}

interface ChannelStats {
  total: number;
  published: number;
  awaiting: number;
  drafts: number;
  lastCreated: string | null;
}

interface Article {
  id: string;
  title: string;
  status: string;
  created_at: string;
}

interface ChannelCardRedesignedProps {
  channel: YouTubeChannel;
  onToggle: (channelId: string, active: boolean) => void;
  onRemove: (channelId: string) => void;
}

const ChannelCardRedesigned: React.FC<ChannelCardRedesignedProps> = ({
  channel,
  onToggle,
  onRemove
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [stats, setStats] = useState<ChannelStats | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Load channel stats and articles when expanded
  useEffect(() => {
    if (isExpanded && !stats) {
      loadChannelData();
    }
  }, [isExpanded, channel.id]);

  const loadChannelData = async () => {
    setLoading(true);
    try {
      // Load channel-wide stats
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_channel_article_stats', { channel_id_param: channel.id });

      if (statsError) throw statsError;

      // Load recent articles
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select('id, title, status, created_at')
        .eq('channel_id', channel.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (articlesError) throw articlesError;

      setStats(statsData[0] || {
        total: 0,
        published: 0,
        awaiting: 0,
        drafts: 0,
        lastCreated: null
      });
      setArticles(articlesData || []);
    } catch (error) {
      console.error('Error loading channel data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAvatarUrl = () => {
    if (channel.avatar_url) {
      return channel.avatar_url;
    }
    return `https://yt3.googleusercontent.com/ytc/${channel.channel_id}=s800-c-k-c0x00ffffff-no-rj`;
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const getStatusBadge = () => {
    if (channel.active_status) {
      return (
        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
          <CheckCircle className="w-3 h-3 mr-1" />
          Synced
        </Badge>
      );
    } else {
      return (
        <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
          <Clock className="w-3 h-3 mr-1" />
          Paused
        </Badge>
      );
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'published':
        return 'text-green-400';
      case 'awaiting_approval':
      case 'awaiting_final_approval':
        return 'text-yellow-400';
      case 'draft':
        return 'text-gray-400';
      default:
        return 'text-blue-400';
    }
  };

  const formatStatus = (status: string) => {
    switch (status.toLowerCase()) {
      case 'awaiting_approval':
      case 'awaiting_final_approval':
        return 'Awaiting Approval';
      case 'published':
        return 'Published';
      case 'draft':
        return 'Draft';
      default:
        return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const handleManageContent = () => {
    // Navigate to articles page filtered by this channel
    navigate(`/articles?channel_id=${channel.id}`);
  };

  const handleViewAllArticles = () => {
    navigate(`/articles?channel_id=${channel.id}`);
  };

  return (
    <Card className="rounded-2xl shadow-md bg-white p-6 hover:shadow-lg transition-shadow">
      <CardHeader className="p-0 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1">
            <Avatar className="w-12 h-12">
              <AvatarImage 
                src={getAvatarUrl()} 
                alt={`${channel.channel_name} avatar`}
              />
              <AvatarFallback className="bg-red-500/20">
                <Youtube className="w-6 h-6 text-red-500" />
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 text-base leading-tight truncate">
                {channel.channel_title || channel.channel_name}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <Users className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">
                  {channel.subscriber_count ? formatNumber(channel.subscriber_count) : 'Unknown'} subscribers
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-2">
            {getStatusBadge()}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="flex items-center justify-between mb-4">
          <Button 
            onClick={handleManageContent}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2"
          >
            Manage Content
          </Button>
          
          <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </Button>
            </CollapsibleTrigger>
            
            <CollapsibleContent className="mt-4">
              {loading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600 mx-auto"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Channel-wide Summary Block */}
                  {stats && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" />
                        Channel Content Summary
                      </h4>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-700">
                        <div><strong>Articles Created:</strong> {stats.total}</div>
                        <div><strong>Published:</strong> {stats.published}</div>
                        <div><strong>Awaiting Approval:</strong> {stats.awaiting}</div>
                        <div><strong>Drafts:</strong> {stats.drafts}</div>
                        <div className="col-span-2">
                          <strong>Last Article:</strong> {
                            stats.lastCreated 
                              ? format(new Date(stats.lastCreated), 'MMM d, yyyy')
                              : 'Never'
                          }
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Mini Article Table */}
                  {articles.length > 0 ? (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Recent Articles
                      </h4>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Title</TableHead>
                            <TableHead className="text-xs">Status</TableHead>
                            <TableHead className="text-xs">Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {articles.map((article) => (
                            <TableRow key={article.id}>
                              <TableCell className="text-xs truncate max-w-[150px]">
                                {article.title}
                              </TableCell>
                              <TableCell className={`text-xs ${getStatusColor(article.status)}`}>
                                {formatStatus(article.status)}
                              </TableCell>
                              <TableCell className="text-xs text-gray-500">
                                {format(new Date(article.created_at), 'MMM d, yyyy')}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      
                      <Button 
                        variant="link" 
                        className="text-purple-600 text-xs mt-2 p-0 h-auto"
                        onClick={handleViewAllArticles}
                      >
                        View All Articles →
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-4 text-gray-500 text-sm">
                      No articles created yet from this channel
                    </div>
                  )}
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </CardContent>
    </Card>
  );
};

export default ChannelCardRedesigned;