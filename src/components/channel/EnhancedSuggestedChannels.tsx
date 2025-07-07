import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Youtube, Plus, ExternalLink, Users, Video, Check, Sparkles, Brain, Filter, SortAsc, Star, Award, Zap, Crown, TrendingUp } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface EnhancedSuggestedChannel {
  channel_name?: string;
  name?: string;
  channel_url?: string;
  channelId?: string;
  subscriber_count?: string;
  total_videos?: string;
  upload_frequency?: string;
  channel_age?: string;
  average_views?: string;
  content_focus?: string;
  description?: string;
  reason_for_suggestion?: string;
  reason?: string;
  engagement_quality?: string;
  top_keywords?: string[];
  authority_score?: number;
  relevance_score?: number;
  relevanceScore?: number;
  content_quality?: 'Very High' | 'High' | 'Good';
  last_upload?: string;
  trending_topics?: string[];
  audience_overlap?: string;
}

interface EnhancedSuggestedChannelsProps {
  businessUrl?: string;
  onChannelAdd: (channelId: string, channelName: string) => void;
  customer?: any;
}

// Utility Functions
const parseSubscriberCount = (subscriberStr: string): number => {
  if (!subscriberStr) return 0;
  const num = parseFloat(subscriberStr);
  if (isNaN(num)) return 0;
  if (subscriberStr.includes('M')) return num * 1000000;
  if (subscriberStr.includes('K')) return num * 1000;
  return num;
};

const getEngagementScore = (channel: EnhancedSuggestedChannel): number => {
  let score = 0;
  
  if (!channel.engagement_quality) return 0;
  
  const engagement = channel.engagement_quality.toLowerCase();
  if (engagement.includes('excellent')) score += 30;
  else if (engagement.includes('high')) score += 20;
  else if (engagement.includes('moderate')) score += 10;
  
  if (engagement.includes('active comments')) score += 10;
  if (engagement.includes('community')) score += 10;
  if (engagement.includes('discussions')) score += 5;
  
  return Math.min(score, 100);
};

const getQualityScore = (channel: EnhancedSuggestedChannel): number => {
  switch(channel.content_quality) {
    case 'Very High': return 100;
    case 'High': return 80;
    case 'Good': return 60;
    default: return 40;
  }
};

const getActivityScore = (channel: EnhancedSuggestedChannel): number => {
  if (!channel.last_upload) return 0;
  
  const lastUpload = channel.last_upload.toLowerCase();
  
  if (lastUpload.includes('1 day') || lastUpload.includes('today')) return 100;
  if (lastUpload.includes('2 day') || lastUpload.includes('3 day')) return 90;
  if (lastUpload.includes('4 day') || lastUpload.includes('5 day')) return 80;
  if (lastUpload.includes('6 day') || lastUpload.includes('1 week')) return 70;
  if (lastUpload.includes('2 week')) return 50;
  if (lastUpload.includes('3 week')) return 30;
  if (lastUpload.includes('1 month')) return 20;
  return 10;
};

const calculateOverallPriority = (channel: EnhancedSuggestedChannel): 'highest' | 'high' | 'medium' | 'standard' => {
  const relevanceScore = channel.relevance_score || 0;
  const authorityScore = channel.authority_score || 0;
  const engagementScore = getEngagementScore(channel);
  
  const score = (relevanceScore * 0.4) + (authorityScore * 0.3) + (engagementScore * 0.3);
  
  if (score >= 90) return 'highest';
  if (score >= 80) return 'high';
  if (score >= 70) return 'medium';
  return 'standard';
};

const getRecommendedAction = (channel: EnhancedSuggestedChannel): 'must_add' | 'highly_recommended' | 'consider' => {
  const relevanceScore = channel.relevance_score || 0;
  const authorityScore = channel.authority_score || 0;
  
  if (relevanceScore >= 95 && authorityScore >= 90) {
    return 'must_add';
  }
  if (relevanceScore >= 90 || authorityScore >= 85) {
    return 'highly_recommended';
  }
  return 'consider';
};

const extractChannelId = (channel: EnhancedSuggestedChannel): string => {
  // If channelId is directly provided
  if (channel?.channelId) return channel.channelId;
  
  // If channel_url exists, extract from URL
  if (channel?.channel_url && typeof channel.channel_url === 'string') {
    const match = channel.channel_url.match(/\/channel\/([a-zA-Z0-9_-]+)/);
    if (match) return match[1];
    
    const handleMatch = channel.channel_url.match(/@([a-zA-Z0-9_-]+)/);
    if (handleMatch) return handleMatch[1];
  }
  
  return '';
};

// Sorting Options
const sortingOptions = {
  relevance: {
    label: 'Best Match',
    algorithm: (a: EnhancedSuggestedChannel, b: EnhancedSuggestedChannel) => {
      const scoreA = (a.relevance_score * 0.4) + (a.authority_score * 0.25) + 
                    (getEngagementScore(a) * 0.2) + (getQualityScore(a) * 0.15);
      const scoreB = (b.relevance_score * 0.4) + (b.authority_score * 0.25) + 
                    (getEngagementScore(b) * 0.2) + (getQualityScore(b) * 0.15);
      return scoreB - scoreA;
    }
  },
  authority: {
    label: 'Authority Score',
    algorithm: (a: EnhancedSuggestedChannel, b: EnhancedSuggestedChannel) => b.authority_score - a.authority_score
  },
  subscribers: {
    label: 'Subscriber Count',
    algorithm: (a: EnhancedSuggestedChannel, b: EnhancedSuggestedChannel) => parseSubscriberCount(b.subscriber_count) - parseSubscriberCount(a.subscriber_count)
  },
  content_volume: {
    label: 'Content Volume',
    algorithm: (a: EnhancedSuggestedChannel, b: EnhancedSuggestedChannel) => parseInt(b.total_videos) - parseInt(a.total_videos)
  },
  activity: {
    label: 'Recent Activity',
    algorithm: (a: EnhancedSuggestedChannel, b: EnhancedSuggestedChannel) => getActivityScore(b) - getActivityScore(a)
  },
  engagement: {
    label: 'Engagement Quality',
    algorithm: (a: EnhancedSuggestedChannel, b: EnhancedSuggestedChannel) => getEngagementScore(b) - getEngagementScore(a)
  }
};

// Filter Options
const filterOptions = {
  subscribers: {
    all: { label: 'All Subscribers', filter: () => true },
    '1m+': { label: '1M+ Subscribers', filter: (channel: EnhancedSuggestedChannel) => parseSubscriberCount(channel.subscriber_count) >= 1000000 },
    '500k+': { label: '500K+ Subscribers', filter: (channel: EnhancedSuggestedChannel) => parseSubscriberCount(channel.subscriber_count) >= 500000 },
    '100k+': { label: '100K+ Subscribers', filter: (channel: EnhancedSuggestedChannel) => parseSubscriberCount(channel.subscriber_count) >= 100000 },
    '50k+': { label: '50K+ Subscribers', filter: (channel: EnhancedSuggestedChannel) => parseSubscriberCount(channel.subscriber_count) >= 50000 }
  },
  authority_score: {
    all: { label: 'All Authority', filter: () => true },
    '90+': { label: '90+ Authority', filter: (channel: EnhancedSuggestedChannel) => channel.authority_score >= 90 },
    '80+': { label: '80+ Authority', filter: (channel: EnhancedSuggestedChannel) => channel.authority_score >= 80 },
    '70+': { label: '70+ Authority', filter: (channel: EnhancedSuggestedChannel) => channel.authority_score >= 70 }
  },
  relevance_score: {
    all: { label: 'All Relevance', filter: () => true },
    '95+': { label: '95%+ Match', filter: (channel: EnhancedSuggestedChannel) => channel.relevance_score >= 95 },
    '90+': { label: '90%+ Match', filter: (channel: EnhancedSuggestedChannel) => channel.relevance_score >= 90 },
    '85+': { label: '85%+ Match', filter: (channel: EnhancedSuggestedChannel) => channel.relevance_score >= 85 }
  },
  content_quality: {
    all: { label: 'All Quality', filter: () => true },
    very_high: { label: 'Very High Quality', filter: (channel: EnhancedSuggestedChannel) => channel.content_quality === 'Very High' },
    high: { label: 'High Quality+', filter: (channel: EnhancedSuggestedChannel) => ['Very High', 'High'].includes(channel.content_quality) }
  }
};

const EnhancedSuggestedChannels = ({ businessUrl, onChannelAdd, customer }: EnhancedSuggestedChannelsProps) => {
  const { user } = useAuth();
  const [suggestedChannels, setSuggestedChannels] = useState<EnhancedSuggestedChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [addingChannels, setAddingChannels] = useState<Set<string>>(new Set());
  const [addedChannels, setAddedChannels] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<keyof typeof sortingOptions>('relevance');
  const [filters, setFilters] = useState({
    subscribers: 'all',
    authority_score: 'all',
    relevance_score: 'all',
    content_quality: 'all'
  });

  // Fetch AI-powered channel suggestions
  const fetchAiChannelSuggestions = async (url: string): Promise<EnhancedSuggestedChannel[]> => {
    try {
      console.log('🤖 Fetching AI-powered channel suggestions for:', url);
      console.log('👤 Full customer data:', customer);
      
      // Prepare user context from customer data - being more flexible with data sources
      const userContext = customer ? {
        industry: customer.strategy_settings?.business_industry || 
                  customer.brand_settings?.business_industry || 
                  'trading', // Default for trading sites
        content_preferences: customer.strategy_settings?.content_goals || 
                           customer.strategy_settings?.content_focus ||
                           customer.brand_settings?.content_goals ||
                           'trading education, market analysis, investment strategies',
        recent_topics: customer.strategy_settings?.keywords || 
                      customer.strategy_settings?.seo_keywords ||
                      customer.brand_settings?.keywords ||
                      ['trading', 'investment', 'market analysis'],
        target_audience: customer.strategy_settings?.target_audience || 
                        customer.audience_aspirations ||
                        'traders and investors',
        business_type: customer.strategy_settings?.business_type || 'financial education',
        content_style: customer.strategy_settings?.tone_voice || 
                      customer.strategy_settings?.writing_style ||
                      'professional and educational'
      } : null;
      
      console.log('🎯 User context being sent:', userContext);
      console.log('🌐 Website URL being analyzed:', url);
      
      const { data, error } = await supabase.functions.invoke('find-relevant-channels', {
        body: { 
          websiteUrl: url,
          userId: user?.id,
          userContext
        }
      });

      console.log('🔍 Raw response from find-relevant-channels:', { data, error });

      if (error) {
        console.error('❌ Error calling find-relevant-channels function:', error);
        throw new Error(error.message || 'Failed to get AI suggestions');
      }

      if (!data) {
        console.error('❌ No data returned from find-relevant-channels function');
        throw new Error('No data returned from AI service');
      }

      if (!data.success) {
        console.error('❌ AI analysis failed:', data.error);
        throw new Error(data.error || 'AI analysis failed');
      }

      console.log('✅ AI channel suggestions received:', data.channels);
      
      // Transform the response to match our interface
      const transformedChannels = (data.channels || []).map((channel: any) => ({
        channel_name: channel.name || channel.channel_name || 'Unknown Channel',
        name: channel.name || channel.channel_name,
        channel_url: channel.channelId ? `https://www.youtube.com/channel/${channel.channelId}` : (channel.channel_url || ''),
        channelId: channel.channelId,
        subscriber_count: channel.subscriber_count || 'N/A',
        total_videos: channel.total_videos || '0',
        upload_frequency: channel.upload_frequency || 'N/A',
        channel_age: channel.channel_age || 'N/A',
        average_views: channel.average_views || 'N/A',
        content_focus: channel.description || channel.content_focus || 'Content creator',
        reason_for_suggestion: channel.reason || channel.reason_for_suggestion || 'Relevant to your niche',
        engagement_quality: channel.engagement_quality || 'Good',
        top_keywords: channel.top_keywords || [],
        authority_score: channel.authority_score || 75,
        relevance_score: channel.relevanceScore || channel.relevance_score || 80,
        content_quality: channel.content_quality || 'Good' as 'Good',
        last_upload: channel.last_upload || '1 week ago',
        trending_topics: channel.trending_topics || [],
        audience_overlap: channel.audience_overlap || 'Medium'
      }));
      
      return transformedChannels;

    } catch (error) {
      console.error('❌ AI channel suggestion failed:', error);
      toast({
        title: "AI Analysis Unavailable",
        description: "Please try again later or contact support.",
        variant: "destructive"
      });
      return [];
    }
  };

  useEffect(() => {
    const loadChannelSuggestions = async () => {
      console.log('🚀 Starting to load channel suggestions for:', businessUrl);
      if (!businessUrl) {
        console.log('❌ No business URL provided');
        return;
      }
      
      setLoading(true);
      setError(''); // Clear any previous errors
      try {
        console.log('📞 Calling fetchAiChannelSuggestions with URL:', businessUrl);
        const channels = await fetchAiChannelSuggestions(businessUrl);
        console.log('📊 Received channels from AI:', channels.length, channels);
        setSuggestedChannels(channels);
        
        if (channels.length === 0) {
          setError('No relevant channels found for this website. Please try a different URL or check if the website is accessible.');
        }
      } catch (error) {
        console.error('💥 Error loading channel suggestions:', error);
        setError(`Failed to load channel suggestions: ${error.message}`);
        setSuggestedChannels([]);
      } finally {
        setLoading(false);
      }
    };

    loadChannelSuggestions();
  }, [businessUrl]);

  // Memoized sorting and filtering
  const sortedAndFilteredChannels = useMemo(() => {
    let filtered = suggestedChannels;
    
    // Apply all filters
    Object.entries(filters).forEach(([filterType, selectedValue]) => {
      if (selectedValue !== 'all' && filterOptions[filterType as keyof typeof filterOptions][selectedValue]) {
        filtered = filtered.filter(filterOptions[filterType as keyof typeof filterOptions][selectedValue].filter);
      }
    });
    
    // Apply sorting
    if (sortingOptions[sortBy]) {
      filtered.sort(sortingOptions[sortBy].algorithm);
    }
    
    return filtered;
  }, [suggestedChannels, sortBy, filters]);

  const handleAddChannel = async (channel: EnhancedSuggestedChannel) => {
    try {
      const channelId = extractChannelId(channel);
      const channelName = channel.channel_name || channel.name || 'Unknown Channel';
      
      if (!channelId) {
        toast({
          title: "Invalid Channel",
          description: `Unable to extract channel ID from ${channelName}`,
          variant: "destructive"
        });
        return;
      }

      setAddingChannels(prev => new Set([...prev, channelName]));
      
      await onChannelAdd(channelId, channelName);
      
      setAddedChannels(prev => new Set([...prev, channelName]));
      
      setTimeout(() => {
        setSuggestedChannels(prev => prev.filter(ch => (ch.channel_name || ch.name) !== channelName));
        setAddingChannels(prev => {
          const newSet = new Set(prev);
          newSet.delete(channelName);
          return newSet;
        });
        setAddedChannels(prev => {
          const newSet = new Set(prev);
          newSet.delete(channelName);
          return newSet;
        });
      }, 1200);
      
      toast({
        title: "Channel Added",
        description: `${channelName} has been added to your content sources`,
      });
    } catch (error) {
      const channelName = channel.channel_name || channel.name || 'Unknown Channel';
      setAddingChannels(prev => {
        const newSet = new Set(prev);
        newSet.delete(channelName);
        return newSet;
      });
      toast({
        title: "Error",
        description: "Failed to add channel. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleQuickAction = (action: string) => {
    const channelsToAdd = sortedAndFilteredChannels.slice(0, 5);
    channelsToAdd.forEach(channel => {
      if (action === 'add_top_5') {
        handleAddChannel(channel);
      }
    });
  };

  const renderChannelBadges = (channel: EnhancedSuggestedChannel) => {
    const badges = [];
    
    if ((channel.authority_score || 0) >= 90) {
      badges.push({ type: 'authority', label: 'Expert Authority', color: 'bg-yellow-500/20 text-yellow-300', icon: Crown });
    }
    
    if ((channel.relevance_score || 0) >= 95) {
      badges.push({ type: 'relevance', label: 'Perfect Match', color: 'bg-green-500/20 text-green-300', icon: Star });
    }
    
    if (channel.last_upload && channel.last_upload.includes('day')) {
      badges.push({ type: 'activity', label: 'Very Active', color: 'bg-blue-500/20 text-blue-300', icon: Zap });
    }
    
    if (channel.trending_topics && channel.trending_topics.length > 0) {
      badges.push({ type: 'trending', label: 'Trending Content', color: 'bg-orange-500/20 text-orange-300', icon: TrendingUp });
    }
    
    if (channel.content_quality === 'Very High') {
      badges.push({ type: 'quality', label: 'Premium Quality', color: 'bg-purple-500/20 text-purple-300', icon: Award });
    }
    
    return badges;
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            <span className="ml-2 text-white">AI is analyzing your website and finding relevant channels...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Brain className="w-5 h-5 mr-2 text-blue-400" />
          AI-Powered YouTube Channel Suggestions
        </CardTitle>
        <CardDescription className="text-gray-300">
          <span className="flex items-center mb-2">
            <Sparkles className="w-4 h-4 mr-1 text-yellow-400" />
            <span>Smart recommendations with advanced sorting and filtering</span>
          </span>
          {businessUrl && (
            <span className="block text-xs text-gray-400">
              Analyzed: {businessUrl}
            </span>
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center space-x-2">
            <SortAsc className="w-4 h-4 text-gray-400" />
            <Select value={sortBy} onValueChange={(value) => setSortBy(value as keyof typeof sortingOptions)}>
              <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(sortingOptions).map(([key, option]) => (
                  <SelectItem key={key} value={key}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <Select value={filters.subscribers} onValueChange={(value) => setFilters(prev => ({ ...prev, subscribers: value }))}>
              <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(filterOptions.subscribers).map(([key, option]) => (
                  <SelectItem key={key} value={key}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Select value={filters.authority_score} onValueChange={(value) => setFilters(prev => ({ ...prev, authority_score: value }))}>
              <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(filterOptions.authority_score).map(([key, option]) => (
                  <SelectItem key={key} value={key}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => handleQuickAction('add_top_5')}
            variant="outline"
            size="sm"
            className="bg-green-500/20 border-green-500/30 text-green-300 hover:bg-green-500/30"
          >
            <Check className="w-4 h-4 mr-2" />
            Add Top 5 Channels
          </Button>
        </div>

        {/* Channel Results */}
        <div className="space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-md p-4 mb-4">
              <p className="text-red-400 text-sm font-medium">Debug Information:</p>
              <p className="text-red-300 text-sm mt-1">{error}</p>
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">
              {sortedAndFilteredChannels.length} Channels Found
            </h3>
            <Badge variant="outline" className="text-gray-300 border-gray-500">
              Sorted by {sortingOptions[sortBy].label}
            </Badge>
          </div>

          <div className="grid gap-4">
            {sortedAndFilteredChannels.map((channel) => {
              const channelName = channel.channel_name || channel.name || 'Unknown Channel';
              const isAdding = addingChannels.has(channelName);
              const isAdded = addedChannels.has(channelName);
              const priority = calculateOverallPriority(channel);
              const recommendedAction = getRecommendedAction(channel);
              const badges = renderChannelBadges(channel);
              
              return (
                <div 
                  key={channelName}
                  className={`
                    bg-white/5 rounded-lg p-6 border transition-all duration-300
                    ${priority === 'highest' ? 'border-yellow-400/30 bg-yellow-500/5' : 
                      priority === 'high' ? 'border-green-400/30 bg-green-500/5' : 
                      priority === 'medium' ? 'border-blue-400/30 bg-blue-500/5' : 
                      'border-white/10'}
                    ${isAdded ? 'animate-pulse opacity-50' : 'hover:bg-white/10'}
                  `}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={`https://img.youtube.com/vi/${extractChannelId(channel)}/default.jpg`} />
                        <AvatarFallback className="bg-red-500/20 text-red-300">
                          {channelName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-2">
                          <h4 className="text-lg font-semibold text-white truncate">{channelName}</h4>
                          {badges.map((badge, index) => {
                            const IconComponent = badge.icon;
                            return (
                              <Badge key={index} className={`${badge.color} text-xs`}>
                                <IconComponent className="w-3 h-3 mr-1" />
                                {badge.label}
                              </Badge>
                            );
                          })}
                        </div>
                        
                        <p className="text-gray-300 text-sm mb-3 line-clamp-2">{channel.content_focus || channel.description || 'Content creator'}</p>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-gray-400 mb-3">
                          <div className="flex items-center">
                            <Users className="w-3 h-3 mr-1" />
                            {channel.subscriber_count || 'N/A'}
                          </div>
                          <div className="flex items-center">
                            <Video className="w-3 h-3 mr-1" />
                            {channel.total_videos || '0'} videos
                          </div>
                          <div>
                            <span className="font-medium text-blue-300">Authority:</span> {channel.authority_score || 0}%
                          </div>
                          <div>
                            <span className="font-medium text-green-300">Match:</span> {channel.relevance_score || 0}%
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-300 italic">{channel.reason_for_suggestion || channel.reason || 'Relevant to your niche'}</p>
                        
                        {channel.trending_topics && channel.trending_topics.length > 0 && (
                          <div className="mt-2">
                            <span className="text-xs text-gray-400">Trending: </span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {channel.trending_topics.slice(0, 3).map((topic, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {topic}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end space-y-2">
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(channel.channel_url || `https://www.youtube.com/channel/${channel.channelId}`, '_blank')}
                          className="bg-white/5 border-white/20 text-white hover:bg-white/10"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={() => handleAddChannel(channel)}
                          disabled={isAdding || isAdded}
                          className={`
                            ${recommendedAction === 'must_add' ? 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600' :
                              recommendedAction === 'highly_recommended' ? 'bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600' :
                              'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600'}
                          `}
                        >
                          {isAdding ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                          ) : isAdded ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Plus className="w-4 h-4" />
                          )}
                          <span className="ml-2">
                            {isAdding ? 'Adding...' : isAdded ? 'Added' : 
                             recommendedAction === 'must_add' ? 'Must Add' :
                             recommendedAction === 'highly_recommended' ? 'Recommended' : 'Add'}
                          </span>
                        </Button>
                      </div>
                      
                      <div className="text-xs text-gray-400 text-right">
                        <div>Quality: {channel.content_quality || 'N/A'}</div>
                        <div>Last upload: {channel.last_upload || 'Unknown'}</div>
                        <div>Audience overlap: {channel.audience_overlap || 'N/A'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedSuggestedChannels;