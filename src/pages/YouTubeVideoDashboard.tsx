import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Play, 
  Eye, 
  Clock, 
  TrendingUp, 
  Target, 
  Zap, 
  RefreshCw, 
  Filter, 
  Search, 
  BarChart3,
  Settings,
  CheckCircle,
  X,
  Pause,
  Trash2,
  Star,
  MessageSquare,
  ExternalLink,
  Upload,
  Calendar,
  Users,
  Activity,
  Award,
  ChevronDown,
  Plus,
  Lightbulb
} from 'lucide-react';

interface YouTubeVideo {
  id: string;
  video_title: string;
  video_url: string;
  thumbnail_url: string;
  duration: string;
  view_count: number;
  upload_date: string;
  transcript?: string;
  channel_name: string;
  subscriber_count: number;
  status: 'pending' | 'selected' | 'generating' | 'published' | 'ignored';
  authority_score: number;
  seo_potential: 'High' | 'Medium' | 'Low';
  topic_match: number;
  is_trending: boolean;
}

interface Channel {
  id: string;
  channel_name: string;
  subscriber_count: number;
  video_count: number;
  success_rate: number;
  avg_authority: number;
  last_sync: string;
}

interface DashboardStats {
  total_videos: number;
  pending: number;
  published: number;
  success_rate: number;
}

const YouTubeVideoDashboard = () => {
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    total_videos: 0,
    pending: 0,
    published: 0,
    success_rate: 0
  });
  const [activeChannel, setActiveChannel] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [selectedVideos, setSelectedVideos] = useState<string[]>([]);
  const [filters, setFilters] = useState({
    authority_score: 'All',
    upload_date: 'All Time',
    view_count: 'All',
    status: 'All',
    duration: 'All',
    trending: 'All Videos'
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  // Mock data for demonstration
  const mockVideos: YouTubeVideo[] = [
    {
      id: '1',
      video_title: 'How to Scale SaaS with AI Marketing Automation',
      video_url: 'https://youtube.com/watch?v=example1',
      thumbnail_url: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
      duration: '12:34',
      view_count: 45200,
      upload_date: '2 days ago',
      transcript: 'Full transcript content...',
      channel_name: 'Neil Patel',
      subscriber_count: 1200000,
      status: 'pending',
      authority_score: 94,
      seo_potential: 'High',
      topic_match: 92,
      is_trending: true
    },
    {
      id: '2',
      video_title: 'The Future of Content Marketing in 2024',
      video_url: 'https://youtube.com/watch?v=example2',
      thumbnail_url: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
      duration: '8:45',
      view_count: 28400,
      upload_date: '1 week ago',
      channel_name: 'HubSpot',
      subscriber_count: 890000,
      status: 'selected',
      authority_score: 87,
      seo_potential: 'High',
      topic_match: 89,
      is_trending: false
    },
    {
      id: '3',
      video_title: 'Building Personal Brand Through Video Content',
      video_url: 'https://youtube.com/watch?v=example3',
      thumbnail_url: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
      duration: '15:22',
      view_count: 67800,
      upload_date: '3 days ago',
      channel_name: 'Gary Vee',
      subscriber_count: 3400000,
      status: 'generating',
      authority_score: 91,
      seo_potential: 'Medium',
      topic_match: 85,
      is_trending: true
    }
  ];

  const mockChannels: Channel[] = [
    {
      id: 'all',
      channel_name: 'All Channels',
      subscriber_count: 0,
      video_count: 247,
      success_rate: 89,
      avg_authority: 85,
      last_sync: 'Never'
    },
    {
      id: '1',
      channel_name: 'Neil Patel',
      subscriber_count: 1200000,
      video_count: 45,
      success_rate: 71,
      avg_authority: 87,
      last_sync: '2 hours ago'
    },
    {
      id: '2',
      channel_name: 'HubSpot',
      subscriber_count: 890000,
      video_count: 32,
      success_rate: 85,
      avg_authority: 82,
      last_sync: '1 hour ago'
    },
    {
      id: '3',
      channel_name: 'Gary Vee',
      subscriber_count: 3400000,
      video_count: 89,
      success_rate: 93,
      avg_authority: 90,
      last_sync: '30 minutes ago'
    }
  ];

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // In a real app, this would fetch from Supabase
      // const { data: videosData } = await supabase
      //   .from('youtube_videos')
      //   .select(`
      //     *,
      //     youtube_channels(channel_name, subscriber_count),
      //     content_queue(status, priority_score),
      //     articles(title, status)
      //   `);

      // Using mock data for now
      setVideos(mockVideos);
      setChannels(mockChannels);
      setStats({
        total_videos: 247,
        pending: 23,
        published: 156,
        success_rate: 89
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateAuthorityScore = (video: YouTubeVideo) => {
    const channelWeight = (video.subscriber_count / 1000000) * 30;
    const viewsWeight = Math.min((video.view_count / 50000) * 25, 25);
    const recencyWeight = video.upload_date.includes('day') ? 15 : 5;
    const trendingWeight = video.is_trending ? 10 : 0;
    
    return Math.min(100, Math.round(channelWeight + viewsWeight + recencyWeight + trendingWeight));
  };

  const formatViewCount = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500';
      case 'selected': return 'bg-green-500';
      case 'generating': return 'bg-blue-500';
      case 'published': return 'bg-purple-500';
      case 'ignored': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const handleVideoAction = async (videoId: string, action: 'generate' | 'skip' | 'ignore') => {
    try {
      // Update video status based on action
      const newStatus = action === 'generate' ? 'selected' : action === 'skip' ? 'pending' : 'ignored';
      
      setVideos(prev => prev.map(video => 
        video.id === videoId ? { ...video, status: newStatus as any } : video
      ));

      toast({
        title: 'Success',
        description: `Video ${action === 'generate' ? 'queued for generation' : action}ped successfully`
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update video status',
        variant: 'destructive'
      });
    }
  };

  const handleBulkAction = async (action: 'generate' | 'skip') => {
    if (selectedVideos.length === 0) {
      toast({
        title: 'No videos selected',
        description: 'Please select videos first',
        variant: 'destructive'
      });
      return;
    }

    try {
      const newStatus = action === 'generate' ? 'selected' : 'pending';
      
      setVideos(prev => prev.map(video => 
        selectedVideos.includes(video.id) ? { ...video, status: newStatus as any } : video
      ));
      
      setSelectedVideos([]);
      
      toast({
        title: 'Success',
        description: `${selectedVideos.length} videos ${action === 'generate' ? 'queued for generation' : 'skipped'}`
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to perform bulk action',
        variant: 'destructive'
      });
    }
  };

  const handleSyncChannels = async () => {
    setIsRefreshing(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: 'Channels synced',
        description: 'Found 5 new videos'
      });
    } catch (error) {
      toast({
        title: 'Sync failed',
        description: 'Failed to sync channels',
        variant: 'destructive'
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredVideos = videos.filter(video => {
    if (activeChannel !== 'all' && !video.channel_name.toLowerCase().includes(channels.find(c => c.id === activeChannel)?.channel_name.toLowerCase() || '')) {
      return false;
    }
    
    if (searchQuery && !video.video_title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    
    if (filters.status !== 'All' && video.status !== filters.status.toLowerCase()) {
      return false;
    }
    
    if (filters.authority_score !== 'All') {
      const minScore = parseInt(filters.authority_score.replace('+', ''));
      if (video.authority_score < minScore) return false;
    }
    
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <RefreshCw className="w-8 h-8 animate-spin text-white" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">YouTube Video Dashboard</h1>
            <p className="text-gray-300">Transform video content into authority-building articles</p>
          </div>
          
          <div className="flex items-center space-x-3">
            <Button 
              onClick={handleSyncChannels}
              disabled={isRefreshing}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isRefreshing ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
              Sync Channels
            </Button>
            <Button variant="outline" className="text-white border-white/20 hover:bg-white/10">
              <Filter className="w-4 h-4 mr-2" />
              Filter Videos
            </Button>
            <Button variant="outline" className="text-white border-white/20 hover:bg-white/10">
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </Button>
            <Button variant="outline" className="text-white border-white/20 hover:bg-white/10">
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-white/10 backdrop-blur-md border-white/20 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300">Total Videos</p>
                  <p className="text-2xl font-bold">{stats.total_videos}</p>
                </div>
                <Play className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/10 backdrop-blur-md border-white/20 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300">Pending</p>
                  <p className="text-2xl font-bold text-yellow-400">{stats.pending}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/10 backdrop-blur-md border-white/20 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300">Published</p>
                  <p className="text-2xl font-bold text-green-400">{stats.published}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/10 backdrop-blur-md border-white/20 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300">Success Rate</p>
                  <p className="text-2xl font-bold text-purple-400">{stats.success_rate}%</p>
                </div>
                <TrendingUp className="w-8 h-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Channel Tabs */}
        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardContent className="p-6">
            <Tabs value={activeChannel} onValueChange={setActiveChannel}>
              <TabsList className="grid w-full grid-cols-4 bg-white/5">
                {channels.map((channel) => (
                  <TabsTrigger 
                    key={channel.id} 
                    value={channel.id}
                    className="text-white data-[state=active]:bg-white/20"
                  >
                    {channel.channel_name}
                    {channel.id !== 'all' && (
                      <Badge variant="secondary" className="ml-2 bg-white/20 text-white">
                        {channel.video_count}
                      </Badge>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
              
              {channels.map((channel) => (
                <TabsContent key={channel.id} value={channel.id} className="mt-4">
                  {channel.id !== 'all' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="text-white">
                        <p className="text-sm text-gray-300">Videos: {channel.video_count} | Articles: {Math.floor(channel.video_count * channel.success_rate / 100)} | Success: {channel.success_rate}%</p>
                        <p className="text-sm text-gray-300">🏆 Avg Authority: {channel.avg_authority}/100</p>
                        <p className="text-sm text-gray-300">📊 Last Sync: {channel.last_sync}</p>
                      </div>
                    </div>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search videos by title, channel, or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/10 border-white/20 text-white placeholder-gray-400"
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <Select value={filters.authority_score} onValueChange={(value) => setFilters(prev => ({ ...prev, authority_score: value }))}>
              <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Scores</SelectItem>
                <SelectItem value="90+">90+ Authority</SelectItem>
                <SelectItem value="80+">80+ Authority</SelectItem>
                <SelectItem value="70+">70+ Authority</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
              <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Status</SelectItem>
                <SelectItem value="pending">New</SelectItem>
                <SelectItem value="selected">Selected</SelectItem>
                <SelectItem value="generating">Generating</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="ignored">Ignored</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedVideos.length > 0 && (
          <Card className="bg-blue-900/20 backdrop-blur-md border-blue-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-white">{selectedVideos.length} videos selected</p>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => handleBulkAction('generate')}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    Generate Selected Articles
                  </Button>
                  <Button 
                    onClick={() => handleBulkAction('skip')}
                    variant="outline"
                    className="text-white border-white/20 hover:bg-white/10"
                  >
                    Skip All
                  </Button>
                  <Button 
                    onClick={() => setSelectedVideos([])}
                    variant="ghost"
                    className="text-white"
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Smart Suggestions */}
        <Card className="bg-gradient-to-r from-purple-900/20 to-blue-900/20 backdrop-blur-md border-purple-500/30">
          <CardContent className="p-4">
            <h3 className="text-white font-medium mb-3 flex items-center">
              <Lightbulb className="w-4 h-4 mr-2 text-yellow-400" />
              Smart Suggestions
            </h3>
            <div className="space-y-2">
              <div className="flex items-center text-sm">
                <span className="text-red-400 mr-2">🔥</span>
                <span className="text-white">"AI Marketing" video is trending - convert now</span>
              </div>
              <div className="flex items-center text-sm">
                <span className="text-yellow-400 mr-2">📈</span>
                <span className="text-white">You haven't covered "automation" in 2 weeks</span>
              </div>
              <div className="flex items-center text-sm">
                <span className="text-green-400 mr-2">🎯</span>
                <span className="text-white">This topic could rank #1 for "SaaS growth"</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Video Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredVideos.map((video) => (
            <Card key={video.id} className="bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/15 transition-all duration-200">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <Checkbox 
                    checked={selectedVideos.includes(video.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedVideos(prev => [...prev, video.id]);
                      } else {
                        setSelectedVideos(prev => prev.filter(id => id !== video.id));
                      }
                    }}
                  />
                  <div className="flex items-center space-x-2">
                    <Badge className="bg-purple-600 text-white">
                      🏆 {video.authority_score}/100
                    </Badge>
                    {video.is_trending && (
                      <Badge className="bg-red-600 text-white">
                        🔥 Trending
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex space-x-4 mb-4">
                  <img 
                    src={video.thumbnail_url} 
                    alt={video.video_title}
                    className="w-20 h-15 rounded object-cover"
                  />
                  <div className="flex-1">
                    <h3 className="text-white font-medium text-sm mb-2 line-clamp-2">
                      {video.video_title}
                    </h3>
                    <div className="flex items-center space-x-4 text-xs text-gray-300">
                      <span className="flex items-center">
                        <Calendar className="w-3 h-3 mr-1" />
                        {video.upload_date}
                      </span>
                      <span className="flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {video.duration}
                      </span>
                      <span className="flex items-center">
                        <Eye className="w-3 h-3 mr-1" />
                        {formatViewCount(video.view_count)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mb-4 text-sm">
                  <div className="flex items-center justify-between text-gray-300">
                    <span>🎯 SEO Potential:</span>
                    <Badge variant={video.seo_potential === 'High' ? 'default' : 'secondary'}>
                      {video.seo_potential}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-gray-300">
                    <span>📊 Topic Match:</span>
                    <span className="text-white">{video.topic_match}%</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-300">
                    <span>📺 Channel:</span>
                    <span className="text-white">{video.channel_name}</span>
                  </div>
                </div>

                <div className="flex items-center mb-4">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(video.status)} mr-2`} />
                  <span className="text-white text-sm capitalize">{video.status}</span>
                  {video.status === 'generating' && (
                    <Progress value={45} className="ml-2 flex-1 h-2" />
                  )}
                </div>

                <div className="flex space-x-2">
                  {video.status === 'pending' && (
                    <>
                      <Button 
                        onClick={() => handleVideoAction(video.id, 'generate')}
                        size="sm"
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                      >
                        <Zap className="w-3 h-3 mr-1" />
                        Generate
                      </Button>
                      <Button 
                        onClick={() => handleVideoAction(video.id, 'skip')}
                        size="sm"
                        variant="outline"
                        className="text-white border-white/20 hover:bg-white/10"
                      >
                        <Pause className="w-3 h-3" />
                      </Button>
                      <Button 
                        onClick={() => handleVideoAction(video.id, 'ignore')}
                        size="sm"
                        variant="outline"
                        className="text-red-400 border-red-400/20 hover:bg-red-400/10"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                  
                  {video.status === 'selected' && (
                    <Badge className="w-full justify-center bg-green-600 text-white">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Ready for Generation
                    </Badge>
                  )}
                  
                  {video.status === 'generating' && (
                    <Badge className="w-full justify-center bg-blue-600 text-white">
                      <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                      AI Processing...
                    </Badge>
                  )}
                  
                  {video.status === 'published' && (
                    <Button 
                      size="sm"
                      variant="outline"
                      className="w-full text-white border-white/20 hover:bg-white/10"
                    >
                      <ExternalLink className="w-3 h-3 mr-1" />
                      View Article
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredVideos.length === 0 && (
          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardContent className="p-12 text-center">
              <Play className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-white text-lg font-medium mb-2">No videos found</h3>
              <p className="text-gray-300 mb-4">Try adjusting your filters or sync your channels to get new videos.</p>
              <Button 
                onClick={handleSyncChannels}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Sync Channels
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default YouTubeVideoDashboard;