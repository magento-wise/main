import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Target, 
  Play, 
  Users, 
  Eye, 
  Calendar, 
  TrendingUp, 
  Filter,
  RefreshCw,
  ExternalLink,
  Plus,
  Trophy,
  BarChart3,
  Clock,
  Sparkles,
  Check
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import LoadingSpinner from '@/components/strategy/LoadingSpinner';
import ChannelTypeIndicator from '@/components/youtube/ChannelTypeIndicator';
import AuthorityBadge from '@/components/youtube/AuthorityBadge';
import RelevanceIndicator from '@/components/youtube/RelevanceIndicator';

const SmartYouTubeRecommendations = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { data: customer, isLoading: customerLoading } = useCustomerData(user, authLoading);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [channels, setChannels] = useState([]);
  const [addingChannels, setAddingChannels] = useState(new Set());
  const [isAddingChannels, setIsAddingChannels] = useState(false);
  const [addingChannelId, setAddingChannelId] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successCount, setSuccessCount] = useState(0);

  // State for filtering and sorting
  const [filters, setFilters] = useState({
    subscribers: 'all',
    videoCount: 'all',
    uploadFrequency: 'all',
    contentQuality: 'all',
    authorityScore: 'all',
    relevanceScore: 'all',
    recentActivity: 'all',
    channelType: 'all'
  });

  const [sortBy, setSortBy] = useState('relevance');
  const [selectedChannels, setSelectedChannels] = useState(new Set());
  const [showFilters, setShowFilters] = useState(false);

  // Utility functions
  const parseSubscriberCount = (subscriberStr) => {
    const num = parseFloat(subscriberStr);
    if (subscriberStr.includes('M')) return num * 1000000;
    if (subscriberStr.includes('K')) return num * 1000;
    return num;
  };

  // Filter out low-quality channels that don't meet our standards
  const filterLowQualityChannels = (channels) => {
    return channels.filter(channel => {
      const subscriberCount = parseSubscriberCount(channel.subscriber_count || '0');
      const videoCount = parseInt(channel.total_videos || '0');
      const authorityScore = channel.authority_score || 0;
      
      // Quality criteria checks
      const hasMinSubscribers = subscriberCount >= 10000; // 10K+ subscribers
      const hasMinVideos = videoCount >= 50; // 50+ videos
      const hasGoodAuthority = authorityScore >= 75; // 75+ authority score
      const hasQualityContent = ['High', 'Very High'].includes(channel.content_quality);
      const isRecent = channel.last_upload !== 'No recent uploads';
      
      const passesFilter = hasMinSubscribers && hasMinVideos && hasGoodAuthority && hasQualityContent && isRecent;
      
      if (!passesFilter) {
        console.log(`❌ Filtered out: ${channel.channel_name} - Subs: ${subscriberCount}, Videos: ${videoCount}, Authority: ${authorityScore}`);
      }
      
      return passesFilter;
    });
  };

  const getEngagementScore = (channel) => {
    let score = 0;
    const engagement = channel.engagement_quality?.toLowerCase() || '';
    
    if (engagement.includes('excellent')) score += 30;
    else if (engagement.includes('high')) score += 20;
    else if (engagement.includes('moderate')) score += 10;
    
    if (engagement.includes('active comments')) score += 10;
    if (engagement.includes('community')) score += 10;
    
    return Math.min(score, 100);
  };

  const getQualityScore = (channel) => {
    switch(channel.content_quality) {
      case 'Very High': return 100;
      case 'High': return 80;
      case 'Good': return 60;
      default: return 40;
    }
  };

  const getActivityScore = (channel) => {
    const lastUpload = channel.last_upload?.toLowerCase() || '';
    
    if (lastUpload.includes('1 day') || lastUpload.includes('today')) return 100;
    if (lastUpload.includes('2 day') || lastUpload.includes('3 day')) return 90;
    if (lastUpload.includes('1 week')) return 70;
    if (lastUpload.includes('2 week')) return 50;
    if (lastUpload.includes('1 month')) return 20;
    return 10;
  };

  // Memoized filtered and sorted channels
  const filteredAndSortedChannels = useMemo(() => {
    let filtered = [...channels];
    
    // Apply filters
    if (filters.subscribers !== 'all') {
      filtered = filtered.filter(channel => {
        const count = parseSubscriberCount(channel.subscriber_count);
        switch(filters.subscribers) {
          case '1m+': return count >= 1000000;
          case '500k+': return count >= 500000;
          case '100k+': return count >= 100000;
          case '50k+': return count >= 50000;
          default: return true;
        }
      });
    }
    
    if (filters.videoCount !== 'all') {
      filtered = filtered.filter(channel => {
        const count = parseInt(channel.total_videos);
        switch(filters.videoCount) {
          case '1000+': return count >= 1000;
          case '500+': return count >= 500;
          case '200+': return count >= 200;
          case '100+': return count >= 100;
          default: return true;
        }
      });
    }
    
    if (filters.contentQuality !== 'all') {
      filtered = filtered.filter(channel => {
        switch(filters.contentQuality) {
          case 'very-high': return channel.content_quality === 'Very High';
          case 'high': return ['Very High', 'High'].includes(channel.content_quality);
          default: return true;
        }
      });
    }
    
    if (filters.authorityScore !== 'all') {
      filtered = filtered.filter(channel => {
        switch(filters.authorityScore) {
          case '90+': return channel.authority_score >= 90;
          case '80+': return channel.authority_score >= 80;
          case '70+': return channel.authority_score >= 70;
          default: return true;
        }
      });
    }
    
    if (filters.relevanceScore !== 'all') {
      filtered = filtered.filter(channel => {
        switch(filters.relevanceScore) {
          case '95+': return channel.relevance_score >= 95;
          case '90+': return channel.relevance_score >= 90;
          case '85+': return channel.relevance_score >= 85;
          default: return true;
        }
      });
    }
    
    if (filters.channelType !== 'all') {
      filtered = filtered.filter(channel => {
        switch(filters.channelType) {
          case 'official': return channel.channel_type?.includes('Official');
          case 'expert': return channel.channel_type?.includes('Expert');
          case 'educational': return channel.channel_type?.includes('Educational');
          default: return true;
        }
      });
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      switch(sortBy) {
        case 'relevance':
          const scoreA = (a.relevance_score * 0.4) + (a.authority_score * 0.25) + 
                        (getEngagementScore(a) * 0.2) + (getQualityScore(a) * 0.15);
          const scoreB = (b.relevance_score * 0.4) + (b.authority_score * 0.25) + 
                        (getEngagementScore(b) * 0.2) + (getQualityScore(b) * 0.15);
          return scoreB - scoreA;
        case 'authority':
          return b.authority_score - a.authority_score;
        case 'subscribers':
          return parseSubscriberCount(b.subscriber_count) - parseSubscriberCount(a.subscriber_count);
        case 'videos':
          return parseInt(b.total_videos) - parseInt(a.total_videos);
        case 'activity':
          return getActivityScore(b) - getActivityScore(a);
        default:
          return 0;
      }
    });
    
    return filtered;
  }, [channels, filters, sortBy]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  // Website analysis function with enhanced AI
  const analyzeWebsite = async () => {
    if (!websiteUrl || !customer) return;
    
    setIsAnalyzing(true);
    
    try {
      console.log('🚀 Starting enhanced website analysis for:', websiteUrl);
      
      // Prepare enhanced user context
      const userContext = {
        industry: customer.strategy_settings?.visualDesign?.business_industry || 
                  'general business',
        content_preferences: customer.strategy_settings?.contentGoal || 
                           'educational content, industry insights',
        recent_topics: [],
        target_audience: customer.audience_aspirations ||
                        'business professionals',
        business_type: 'professional services',
        content_style: customer.strategy_settings?.communicationStyle || 
                      'professional and informative',
        website_url: websiteUrl
      };
      
      console.log('🎯 Enhanced user context:', userContext);
      
      const { data, error } = await supabase.functions.invoke('analyze-website-enhanced', {
        body: { 
          url: websiteUrl,
          userId: user?.id,
          userContext,
          enhancedMode: true
        }
      });

      if (error) {
        throw new Error(error.message || 'Failed to analyze website');
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Analysis failed');
      }

      console.log('✅ Enhanced analysis complete:', data.channels);
      
      // Filter out low-quality channels that don't meet our standards
      const filteredChannels = filterLowQualityChannels(data.channels || []);
      
      console.log(`📊 Quality filtering: ${data.channels?.length || 0} → ${filteredChannels.length} channels`);
      
      setChannels(filteredChannels);
      
      if (filteredChannels.length === 0) {
        toast({
          title: "No Quality Channels Found",
          description: "No channels found that meet our quality standards. Try a different URL.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Analysis Complete",
          description: `Found ${filteredChannels.length} high-quality YouTube channels`,
        });
      }
      
    } catch (error) {
      console.error('❌ Enhanced analysis failed:', error);
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze website. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Database integration functions
  const addChannelToDatabase = async (channel) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) throw new Error('Customer not found');

      // Check if channel already exists for this customer
      const { data: existingChannel } = await supabase
        .from('youtube_channels')
        .select('id')
        .eq('customer_id', customer.id)
        .eq('channel_url', channel.channel_url)
        .maybeSingle();

      if (existingChannel) {
        toast({
          title: "Channel Already Added",
          description: `${channel.channel_name} is already in your monitoring list`,
          variant: "destructive"
        });
        return false;
      }

      // Add new channel
      const { error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customer.id,
          channel_id: channel.channelId || extractChannelIdFromUrl(channel.channel_url),
          channel_name: channel.channel_name,
          channel_url: channel.channel_url,
          subscriber_count: channel.subscriber_count,
          active_status: true,
          articles_generated: 0,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      toast({
        title: "Channel Added",
        description: `${channel.channel_name} added successfully!`,
      });
      return true;
    } catch (error) {
      console.error('Error adding channel:', error);
      toast({
        title: "Error",
        description: "Failed to add channel. Please try again.",
        variant: "destructive"
      });
      return false;
    }
  };

  // Helper function to extract channel ID from @handle URL
  const extractChannelIdFromUrl = (url) => {
    if (url.includes('@')) {
      return url.split('@')[1];
    }
    return url;
  };

  // Add bulk channel addition
  const addSelectedChannels = async () => {
    setIsAddingChannels(true);
    const selectedChannelData = filteredAndSortedChannels.filter(ch => 
      selectedChannels.has(ch.channel_name)
    );
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const channel of selectedChannelData) {
      const success = await addChannelToDatabase(channel);
      if (success) {
        successCount++;
        // Remove from selection after successful addition
        const newSelected = new Set(selectedChannels);
        newSelected.delete(channel.channel_name);
        setSelectedChannels(newSelected);
      } else {
        errorCount++;
      }
    }
    
    if (successCount > 0) {
      toast({
        title: "Success!",
        description: `Successfully added ${successCount} channels to monitoring`,
      });
      setSuccessCount(successCount);
      setShowSuccessModal(true);
    }
    if (errorCount > 0) {
      toast({
        title: "Partial Success",
        description: `Failed to add ${errorCount} channels`,
        variant: "destructive"
      });
    }
    
    setIsAddingChannels(false);
  };

  // Add channel to monitoring (legacy support)
  const handleAddChannel = async (channel) => {
    const channelName = channel.channel_name || channel.name || 'Unknown Channel';
    setAddingChannelId(channelName);
    const success = await addChannelToDatabase(channel);
    if (success) {
      // Remove from selection after successful addition
      const newSelected = new Set(selectedChannels);
      newSelected.delete(channelName);
      setSelectedChannels(newSelected);
    }
    setAddingChannelId(null);
  };

  // URL validation and correction function
  const validateYouTubeUrl = (url) => {
    if (!url) return null;
    
    // If it's already in @handle format, return as is
    if (url.includes('youtube.com/@')) {
      return url;
    }
    
    // Try to extract handle from various formats
    const handleMatch = url.match(/@([a-zA-Z0-9_-]+)/);
    if (handleMatch) {
      return `https://www.youtube.com/@${handleMatch[1]}`;
    }
    
    // Extract from /c/ format
    const cMatch = url.match(/\/c\/([a-zA-Z0-9_-]+)/);
    if (cMatch) {
      return `https://www.youtube.com/@${cMatch[1]}`;
    }
    
    // Extract from /user/ format  
    const userMatch = url.match(/\/user\/([a-zA-Z0-9_-]+)/);
    if (userMatch) {
      return `https://www.youtube.com/@${userMatch[1]}`;
    }
    
    // Extract from /channel/ format (try to convert to handle)
    const channelMatch = url.match(/\/channel\/([a-zA-Z0-9_-]+)/);
    if (channelMatch) {
      // For /channel/ URLs, we'll need to use the channel ID format as fallback
      return `https://www.youtube.com/channel/${channelMatch[1]}`;
    }
    
    return url; // Return original if no pattern matches
  };

  const extractChannelId = (channel) => {
    if (channel?.channelId) return channel.channelId;
    
    if (channel?.channel_url && typeof channel.channel_url === 'string') {
      const match = channel.channel_url.match(/\/channel\/([a-zA-Z0-9_-]+)/);
      if (match) return match[1];
      
      const handleMatch = channel.channel_url.match(/@([a-zA-Z0-9_-]+)/);
      if (handleMatch) return handleMatch[1];
    }
    
    return '';
  };

  if (authLoading || customerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900">
        <LoadingSpinner message="Loading..." />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 p-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-6 text-center">
              <p className="text-white">Customer data not found</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Smart YouTube Recommendations</h1>
            <p className="text-purple-200">AI-powered, niche-specific channel discovery for your content strategy</p>
          </div>
          <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
            Enhanced Mode
          </Badge>
        </div>
        
        {/* Website Analysis Section */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-white">
              <Target className="w-6 h-6 text-purple-300" />
              Enhanced Website Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 mb-4">
              Enter your website URL to generate highly targeted YouTube channel recommendations using advanced AI analysis
            </p>
            <div className="flex gap-4">
              <Input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://your-website.com"
                className="flex-1 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                disabled={isAnalyzing}
              />
              <Button 
                onClick={analyzeWebsite}
                disabled={isAnalyzing || !websiteUrl}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Analyze with Enhanced AI
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Status */}
        {isAnalyzing && (
          <Card className="bg-blue-500/10 border-blue-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-center space-x-4">
                <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
                <div className="text-center">
                  <p className="text-blue-400 font-medium">Enhanced AI Analysis in Progress...</p>
                  <p className="text-gray-400 text-sm mt-1">
                    Deep-analyzing your website for the most relevant YouTube channels
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Comprehensive Analytics Dashboard */}
        {channels.length > 0 && (
          <Card className="mb-6 bg-gradient-to-r from-purple-900/30 to-indigo-900/30 backdrop-blur-sm border border-purple-600/30">
            <CardContent className="p-6">
              
              {/* Main Header with Success Indicators */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
                    Smart Channel Recommendations
                    <div className="flex items-center gap-2 px-3 py-1 bg-green-600/20 border border-green-500/50 rounded-full">
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                      <span className="text-green-300 text-sm font-medium">Analysis Complete</span>
                    </div>
                  </h2>
                  <div className="flex items-center gap-4 text-sm text-purple-200">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      <span>Website: {websiteUrl}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>Generated: {new Date().toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-3xl font-bold text-white">{channels.length}</div>
                  <div className="text-sm text-purple-300">Channels Found</div>
                  <div className="text-xs text-green-400 mt-1">100% Relevant</div>
                </div>
              </div>

              {/* Advanced Analytics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                
                {/* Average Authority Score */}
                <div className="bg-purple-800/40 backdrop-blur-sm border border-purple-700/30 rounded-lg p-4 text-center hover:bg-purple-700/50 transition-colors">
                  <div className="text-2xl font-bold text-white mb-1">
                    {Math.round(channels.reduce((acc, ch) => acc + (ch.authority_score || 75), 0) / channels.length)}
                  </div>
                  <div className="text-xs text-purple-300 mb-2">Avg Authority</div>
                  <div className="w-full bg-purple-700 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-yellow-400 to-orange-500 h-2 rounded-full transition-all duration-1000"
                      style={{ width: `${Math.round(channels.reduce((acc, ch) => acc + (ch.authority_score || 75), 0) / channels.length)}%` }}
                    ></div>
                  </div>
                </div>

                {/* High Authority Count */}
                <div className="bg-purple-800/40 backdrop-blur-sm border border-purple-700/30 rounded-lg p-4 text-center hover:bg-purple-700/50 transition-colors">
                  <div className="text-2xl font-bold text-white mb-1">
                    {channels.filter(ch => (ch.authority_score || 75) >= 90).length}
                  </div>
                  <div className="text-xs text-purple-300 mb-2">Expert Level</div>
                  <div className="text-xs text-yellow-400">90+ Authority</div>
                </div>

                {/* Official/Vendor Channels */}
                <div className="bg-purple-800/40 backdrop-blur-sm border border-purple-700/30 rounded-lg p-4 text-center hover:bg-purple-700/50 transition-colors">
                  <div className="text-2xl font-bold text-white mb-1">
                    {channels.filter(ch => ch.channel_type?.includes('Official') || ch.channel_name.includes('Official')).length}
                  </div>
                  <div className="text-xs text-purple-300 mb-2">Official Sources</div>
                  <div className="text-xs text-blue-400">Verified</div>
                </div>

                {/* Perfect Matches */}
                <div className="bg-purple-800/40 backdrop-blur-sm border border-purple-700/30 rounded-lg p-4 text-center hover:bg-purple-700/50 transition-colors">
                  <div className="text-2xl font-bold text-white mb-1">
                    {channels.filter(ch => (ch.relevance_score || 90) >= 95).length}
                  </div>
                  <div className="text-xs text-purple-300 mb-2">Perfect Matches</div>
                  <div className="text-xs text-green-400">95%+ Relevance</div>
                </div>
              </div>

              {/* Content Value Estimation */}
              <div className="bg-gradient-to-r from-indigo-900/20 to-purple-900/20 backdrop-blur-sm border border-purple-600/20 rounded-lg p-4 mb-4">
                <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Content Generation Potential
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Estimated Articles per Month */}
                  <div className="text-center">
                    <div className="text-xl font-bold text-white">
                      {channels.reduce((acc, ch) => {
                        const freq = ch.upload_frequency?.toLowerCase() || '';
                        if (freq.includes('daily')) return acc + 30;
                        if (freq.includes('week')) return acc + 8;
                        return acc + 4;
                      }, 0)}
                    </div>
                    <div className="text-sm text-purple-300">Articles/Month Potential</div>
                  </div>
                  
                  {/* Total Subscriber Reach */}
                  <div className="text-center">
                    <div className="text-xl font-bold text-white">
                      {Math.round(channels.reduce((acc, ch) => {
                        const subs = ch.subscriber_count || '0';
                        const num = parseFloat(subs);
                        if (subs.includes('M')) return acc + (num * 1000000);
                        if (subs.includes('K')) return acc + (num * 1000);
                        return acc + num;
                      }, 0) / 1000000 * 10) / 10}M
                    </div>
                    <div className="text-sm text-purple-300">Total Audience Reach</div>
                  </div>
                  
                  {/* Content Quality Score */}
                  <div className="text-center">
                    <div className="text-xl font-bold text-white">
                      {Math.round(channels.reduce((acc, ch) => {
                        const quality = ch.content_quality;
                        if (quality === 'Very High') return acc + 100;
                        if (quality === 'High') return acc + 80;
                        return acc + 60;
                      }, 0) / channels.length)}%
                    </div>
                    <div className="text-sm text-purple-300">Avg Quality Score</div>
                  </div>
                </div>
              </div>

              {/* Channel Distribution Chart */}
              <div className="bg-purple-800/20 backdrop-blur-sm border border-purple-700/20 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                  <Trophy className="w-5 h-5" />
                  Channel Quality Distribution
                </h3>
                <div className="space-y-3">
                  {[
                    { quality: 'Very High', color: 'green', count: channels.filter(ch => ch.content_quality === 'Very High').length },
                    { quality: 'High', color: 'blue', count: channels.filter(ch => ch.content_quality === 'High').length },
                    { quality: 'Good', color: 'yellow', count: channels.filter(ch => ch.content_quality === 'Good').length }
                  ].map(({ quality, color, count }) => {
                    const percentage = (count / channels.length) * 100;
                    
                    return (
                      <div key={quality} className="flex items-center gap-4">
                        <div className="w-24 text-sm text-purple-300 font-medium">{quality}</div>
                        <div className="flex-1 bg-purple-700 rounded-full h-3 relative overflow-hidden">
                          <div 
                            className={`h-3 rounded-full transition-all duration-1000 bg-gradient-to-r ${
                              color === 'green' ? 'from-green-400 to-emerald-500' :
                              color === 'blue' ? 'from-blue-400 to-cyan-500' : 
                              'from-yellow-400 to-orange-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                        <div className="w-16 text-sm text-white text-right font-semibold">{count} ({Math.round(percentage)}%)</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Filtering & Sorting Controls */}
        {channels.length > 0 && (
          <Card className="bg-purple-800/30 border-purple-600">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-3 text-white">
                  <Filter className="w-5 h-5 text-purple-300" />
                  Smart Filters & Sorting
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="border-purple-500 text-purple-200 hover:bg-purple-700"
                >
                  {showFilters ? 'Hide Filters' : 'Show Filters'}
                </Button>
              </div>
            </CardHeader>
            
            {showFilters && (
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  
                  {/* Subscribers Filter */}
                  <div>
                    <label className="text-sm text-purple-300 mb-2 block">Subscribers</label>
                    <Select value={filters.subscribers} onValueChange={(value) => 
                      setFilters({...filters, subscribers: value})}>
                      <SelectTrigger className="bg-purple-700 border-purple-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Subscribers</SelectItem>
                        <SelectItem value="1m+">1M+ Subscribers</SelectItem>
                        <SelectItem value="500k+">500K+ Subscribers</SelectItem>
                        <SelectItem value="100k+">100K+ Subscribers</SelectItem>
                        <SelectItem value="50k+">50K+ Subscribers</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Video Count Filter */}
                  <div>
                    <label className="text-sm text-purple-300 mb-2 block">Video Count</label>
                    <Select value={filters.videoCount} onValueChange={(value) => 
                      setFilters({...filters, videoCount: value})}>
                      <SelectTrigger className="bg-purple-700 border-purple-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Videos</SelectItem>
                        <SelectItem value="1000+">1000+ Videos</SelectItem>
                        <SelectItem value="500+">500+ Videos</SelectItem>
                        <SelectItem value="200+">200+ Videos</SelectItem>
                        <SelectItem value="100+">100+ Videos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Content Quality Filter */}
                  <div>
                    <label className="text-sm text-purple-300 mb-2 block">Content Quality</label>
                    <Select value={filters.contentQuality} onValueChange={(value) => 
                      setFilters({...filters, contentQuality: value})}>
                      <SelectTrigger className="bg-purple-700 border-purple-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Quality</SelectItem>
                        <SelectItem value="very-high">Very High Quality</SelectItem>
                        <SelectItem value="high">High Quality+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Authority Score Filter */}
                  <div>
                    <label className="text-sm text-purple-300 mb-2 block">Authority Score</label>
                    <Select value={filters.authorityScore} onValueChange={(value) => 
                      setFilters({...filters, authorityScore: value})}>
                      <SelectTrigger className="bg-purple-700 border-purple-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Authority</SelectItem>
                        <SelectItem value="90+">90+ Authority</SelectItem>
                        <SelectItem value="80+">80+ Authority</SelectItem>
                        <SelectItem value="70+">70+ Authority</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Relevance Score Filter */}
                  <div>
                    <label className="text-sm text-purple-300 mb-2 block">Relevance Score</label>
                    <Select value={filters.relevanceScore} onValueChange={(value) => 
                      setFilters({...filters, relevanceScore: value})}>
                      <SelectTrigger className="bg-purple-700 border-purple-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Relevance</SelectItem>
                        <SelectItem value="95+">95%+ Match</SelectItem>
                        <SelectItem value="90+">90%+ Match</SelectItem>
                        <SelectItem value="85+">85%+ Match</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Channel Type Filter */}
                  <div>
                    <label className="text-sm text-purple-300 mb-2 block">Channel Type</label>
                    <Select value={filters.channelType} onValueChange={(value) => 
                      setFilters({...filters, channelType: value})}>
                      <SelectTrigger className="bg-purple-700 border-purple-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="official">Official Vendors</SelectItem>
                        <SelectItem value="expert">Expert Channels</SelectItem>
                        <SelectItem value="educational">Educational</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Sort By */}
                  <div>
                    <label className="text-sm text-purple-300 mb-2 block">Sort By</label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="bg-purple-700 border-purple-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="relevance">Best Match</SelectItem>
                        <SelectItem value="authority">Authority Score</SelectItem>
                        <SelectItem value="subscribers">Subscriber Count</SelectItem>
                        <SelectItem value="videos">Video Count</SelectItem>
                        <SelectItem value="activity">Recent Activity</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const topChannels = filteredAndSortedChannels.slice(0, 5);
                      const newSelected = new Set(selectedChannels);
                      topChannels.forEach(channel => newSelected.add(channel.channel_name));
                      setSelectedChannels(newSelected);
                    }}
                    className="border-purple-500 text-purple-200 hover:bg-purple-700"
                  >
                    ✓ Select Top 5
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const highAuth = filteredAndSortedChannels.filter(c => c.authority_score >= 90);
                      const newSelected = new Set(selectedChannels);
                      highAuth.forEach(channel => newSelected.add(channel.channel_name));
                      setSelectedChannels(newSelected);
                    }}
                    className="border-purple-500 text-purple-200 hover:bg-purple-700"
                  >
                    ✓ Select High Authority (90%+)
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const official = filteredAndSortedChannels.filter(c => 
                        c.channel_type?.includes('Official'));
                      const newSelected = new Set(selectedChannels);
                      official.forEach(channel => newSelected.add(channel.channel_name));
                      setSelectedChannels(newSelected);
                    }}
                    className="border-purple-500 text-purple-200 hover:bg-purple-700"
                  >
                    ✓ Select Official Channels
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedChannels(new Set())}
                    className="border-purple-500 text-purple-200 hover:bg-purple-700"
                  >
                    Clear Selection
                  </Button>
                </div>

                {/* Results Summary */}
                <div className="text-sm text-purple-300">
                  Showing <span className="font-semibold text-white">{filteredAndSortedChannels.length}</span> of {channels.length} channels
                  {selectedChannels.size > 0 && (
                    <span className="ml-4">
                      • <span className="font-semibold text-green-400">{selectedChannels.size}</span> selected
                    </span>
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        )}
        
        {/* Enhanced Channel Grid */}
        {filteredAndSortedChannels.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">
                Found {channels.length} Highly Relevant Channels
              </h2>
              <Badge variant="outline" className="text-green-300 border-green-500">
                <Trophy className="w-4 h-4 mr-2" />
                Enhanced Results
              </Badge>
            </div>

            {/* Premium Channel Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredAndSortedChannels.map((channel, index) => {
                const channelName = channel.channel_name || channel.name || 'Unknown Channel';
                const isAdding = addingChannels.has(channelName);
                const isSelected = selectedChannels.has(channelName);
                
                return (
                  <Card 
                    key={channelName}
                      className={`
                        group relative overflow-hidden
                        bg-purple-900/20 backdrop-blur-sm border border-purple-600/30
                        hover:bg-purple-800/40 hover:border-purple-400/50
                        transition-all duration-300 ease-out
                        hover:shadow-2xl hover:shadow-purple-500/20
                        hover:scale-[1.02] hover:-translate-y-1
                        ${selectedChannels.has(channelName) ? 'ring-2 ring-green-400 shadow-lg shadow-green-400/20' : ''}
                        ${addingChannelId === channelName ? 'opacity-75 pointer-events-none' : ''}
                      `}
                  >
                    {/* Priority Strip for Top 3 */}
                    {index < 3 && (
                      <div className={`absolute top-0 left-0 right-0 h-1 ${
                        index === 0 ? 'bg-gradient-to-r from-yellow-400 to-orange-500' :
                        index === 1 ? 'bg-gradient-to-r from-green-400 to-blue-500' :
                        'bg-gradient-to-r from-blue-400 to-purple-500'
                      }`}></div>
                    )}
                    
                    <CardContent className="relative p-6">
                      
                      {/* Header with Checkbox and Indicators */}
                      <div className="flex items-start gap-4 mb-4">
                        
                        {/* Animated Checkbox */}
                        <div className="relative">
                          <Checkbox
                            checked={selectedChannels.has(channelName)}
                            onCheckedChange={(checked) => {
                              const newSelected = new Set(selectedChannels);
                              if (checked) {
                                newSelected.add(channelName);
                              } else {
                                newSelected.delete(channelName);
                              }
                              setSelectedChannels(newSelected);
                            }}
                                className="mt-1 transition-all duration-200 hover:scale-110"
                                disabled={addingChannelId === channelName}
                              />
                              {selectedChannels.has(channelName) && (
                                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-ping"></div>
                              )}
                        </div>
                        
                        <div className="flex-1">
                          {/* Channel Name and Rank */}
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-bold text-white group-hover:text-purple-200 transition-colors">
                              {channelName}
                            </h3>
                            <div className={`px-2 py-1 rounded-full text-xs font-bold ${
                              index < 3 ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white' :
                              index < 5 ? 'bg-gradient-to-r from-green-400 to-blue-500 text-white' :
                              'bg-purple-600 text-purple-200'
                            }`}>
                              #{index + 1}
                            </div>
                          </div>

                          {/* Visual Indicators */}
                          <div className="flex items-center gap-2 mb-3 flex-wrap">
                            <ChannelTypeIndicator 
                              channelType={channel.channel_type} 
                              score={channel.relevance_score} 
                            />
                            {channel.trending_topics?.length > 0 && (
                              <div className="flex items-center gap-1 px-2 py-1 bg-red-600/20 border border-red-500/50 rounded-full">
                                <TrendingUp className="w-3 h-3 text-red-400" />
                                <span className="text-red-300 text-xs font-medium">Trending</span>
                              </div>
                            )}
                          </div>

                              {/* Authority and Relevance Scores */}
                              <div className="flex items-center gap-6 mb-4">
                                
                                {/* Authority Score */}
                                <div className="flex items-center gap-3">
                                  <div className="relative">
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 flex items-center justify-center">
                                      <span className="text-white text-xs font-bold">{channel.authority_score || 85}</span>
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
                                      <Trophy className="w-2 h-2 text-white" />
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-xs text-purple-300">Authority</div>
                                    <div className="text-xs text-yellow-400 font-semibold">
                                      {(channel.authority_score || 85) >= 95 ? 'Elite' :
                                       (channel.authority_score || 85) >= 90 ? 'Expert' :
                                       (channel.authority_score || 85) >= 80 ? 'Authority' : 'Trusted'}
                                    </div>
                                  </div>
                                </div>
                                
                                {/* Relevance Score */}
                                <div className="flex items-center gap-3">
                                  <div className="relative">
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-green-400 to-blue-500 flex items-center justify-center">
                                      <span className="text-white text-xs font-bold">{channel.relevance_score || 92}%</span>
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full flex items-center justify-center">
                                      <Target className="w-2 h-2 text-white" />
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-xs text-purple-300">Match</div>
                                    <div className="text-xs text-green-400 font-semibold">
                                      {(channel.relevance_score || 92) >= 95 ? 'Perfect' :
                                       (channel.relevance_score || 92) >= 90 ? 'Excellent' :
                                       (channel.relevance_score || 92) >= 85 ? 'Great' : 'Good'}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Channel Type Indicators */}
                              <div className="flex items-center gap-2 mb-4 flex-wrap">
                                {(channel.channel_type?.includes('Official') || channel.channel_name.includes('Official')) && (
                                  <div className="flex items-center gap-1 px-2 py-1 bg-blue-600/20 border border-blue-500/50 rounded-full">
                                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                                    <span className="text-blue-300 text-xs font-medium">Official</span>
                                  </div>
                                )}
                                
                                {(channel.relevance_score || 92) >= 95 && (
                                  <div className="flex items-center gap-1 px-2 py-1 bg-green-600/20 border border-green-500/50 rounded-full">
                                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                                    <span className="text-green-300 text-xs font-medium">Perfect Match</span>
                                  </div>
                                )}
                                
                                {channel.upload_frequency?.includes('Daily') && (
                                  <div className="flex items-center gap-1 px-2 py-1 bg-purple-600/20 border border-purple-500/50 rounded-full">
                                    <Clock className="w-3 h-3 text-purple-400" />
                                    <span className="text-purple-300 text-xs font-medium">Very Active</span>
                                  </div>
                                )}
                              </div>
                        </div>
                      </div>

                      {/* Enhanced Metrics Grid */}
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        
                            {/* Subscribers */}
                            <div className="bg-black/20 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                            hover:bg-purple-900/30 transition-colors">
                              <div className="flex items-center gap-2 mb-2">
                                <Users className="w-4 h-4 text-purple-300" />
                                <span className="text-xs text-purple-200">Subscribers</span>
                              </div>
                              <div className="text-white font-bold">{channel.subscriber_count}</div>
                            </div>
                        
                        {/* Videos */}
                        <div className="bg-purple-800/30 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                        group-hover:bg-purple-700/30 transition-colors">
                          <div className="flex items-center gap-2 mb-2">
                            <Play className="w-4 h-4 text-purple-300" />
                            <span className="text-xs text-purple-300">Videos</span>
                          </div>
                          <div className="text-white font-bold">{channel.total_videos}</div>
                        </div>
                        
                        {/* Views */}
                        <div className="bg-purple-800/30 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                        group-hover:bg-purple-700/30 transition-colors">
                          <div className="flex items-center gap-2 mb-2">
                            <Eye className="w-4 h-4 text-purple-300" />
                            <span className="text-xs text-purple-300">Avg Views</span>
                          </div>
                          <div className="text-white font-bold">{channel.average_views}</div>
                        </div>
                        
                        {/* Frequency */}
                        <div className="bg-purple-800/30 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                        group-hover:bg-purple-700/30 transition-colors">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-4 h-4 text-purple-300" />
                            <span className="text-xs text-purple-300">Frequency</span>
                          </div>
                          <div className="text-white font-bold">{channel.upload_frequency}</div>
                        </div>
                      </div>

                      {/* Content Focus */}
                      <p className="text-purple-200 text-sm leading-relaxed mb-4">{channel.content_focus}</p>

                      {/* Keywords */}
                      {channel.top_keywords && (
                        <div className="mb-4">
                          <div className="flex flex-wrap gap-2">
                            {channel.top_keywords.slice(0, 6).map((keyword, idx) => (
                              <div
                                key={idx}
                                className="px-2 py-1 bg-gradient-to-r from-purple-600/30 to-indigo-600/30 
                                           border border-purple-500/30 rounded-full text-xs text-purple-200
                                           hover:from-purple-500/40 hover:to-indigo-500/40 transition-all duration-200
                                           hover:scale-105 cursor-default"
                              >
                                {keyword}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Why Recommended */}
                      <div className="bg-gradient-to-r from-orange-900/20 to-red-900/20 border border-orange-600/30 
                                      rounded-lg p-4 mb-4 backdrop-blur-sm">
                        <div className="flex items-start gap-3">
                          <div className="w-6 h-6 bg-gradient-to-r from-orange-400 to-red-500 rounded-full 
                                          flex items-center justify-center mt-0.5">
                            <span className="text-white text-xs">🔥</span>
                          </div>
                          <div className="flex-1">
                            <h4 className="text-orange-300 font-medium text-sm mb-2">Why This Channel?</h4>
                            <p className="text-orange-200 text-sm leading-relaxed">{channel.reason_for_suggestion}</p>
                          </div>
                        </div>
                      </div>

                          {/* Enhanced Action Buttons with Real Functionality */}
                          <div className="flex gap-3">
                            <Button 
                              size="sm" 
                              className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 
                                         text-white font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg
                                         disabled:opacity-50 disabled:cursor-not-allowed"
                              onClick={() => handleAddChannel(channel)}
                              disabled={addingChannelId === channelName}
                            >
                              {addingChannelId === channelName ? (
                                <>
                                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                  Adding...
                                </>
                              ) : (
                                <>
                                  <Plus className="w-4 h-4 mr-2" />
                                  Add Channel
                                </>
                              )}
                            </Button>
                            
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="border-purple-500/50 text-purple-200 hover:bg-purple-700/50 hover:border-purple-400
                                         transition-all duration-200 hover:scale-105"
                              onClick={() => {
                                const validatedUrl = validateYouTubeUrl(channel.channel_url) || 
                                                    `https://www.youtube.com/channel/${channel.channelId}`;
                                window.open(validatedUrl, '_blank');
                              }}
                            >
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="border-purple-500/50 text-purple-200 hover:bg-purple-700/50 hover:border-purple-400
                                         transition-all duration-200 hover:scale-105"
                            >
                              <BarChart3 className="w-4 h-4 mr-2" />
                              Analytics
                            </Button>
                          </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Enhanced Bulk Actions */}
        {selectedChannels.size > 0 && (
          <Card className="mt-6 bg-gradient-to-r from-green-900/20 to-emerald-900/20 border-green-600/50 
                          shadow-lg shadow-green-500/10 animate-in slide-in-from-bottom duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-green-200 font-medium">
                      <span className="text-2xl font-bold text-white">{selectedChannels.size}</span> channels selected
                    </span>
                  </div>
                  
                  {/* Selection Analytics */}
                  <div className="hidden md:flex items-center gap-4 text-sm">
                    <div className="text-green-300">
                      Avg Authority: <span className="font-bold text-white">
                        {Math.round(
                          filteredAndSortedChannels
                            .filter(ch => selectedChannels.has(ch.channel_name))
                            .reduce((acc, ch) => acc + (ch.authority_score || 85), 0) / selectedChannels.size
                        )}
                      </span>
                    </div>
                    <div className="w-1 h-4 bg-green-500/30"></div>
                    <div className="text-green-300">
                      Official: <span className="font-bold text-white">
                        {filteredAndSortedChannels
                          .filter(ch => selectedChannels.has(ch.channel_name) && 
                            (ch.channel_type?.includes('Official') || ch.channel_name.includes('Official')))
                          .length}
                      </span>
                    </div>
                    <div className="w-1 h-4 bg-green-500/30"></div>
                    <div className="text-green-300">
                      Est. Articles/Month: <span className="font-bold text-white">
                        {filteredAndSortedChannels
                          .filter(ch => selectedChannels.has(ch.channel_name))
                          .reduce((acc, ch) => {
                            const freq = ch.upload_frequency?.toLowerCase() || '';
                            if (freq.includes('daily')) return acc + 30;
                            if (freq.includes('week')) return acc + 8;
                            return acc + 4;
                          }, 0)}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <Button 
                    size="sm"
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 
                               text-white font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg
                               disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={addSelectedChannels}
                    disabled={isAddingChannels}
                  >
                    {isAddingChannels ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Adding {selectedChannels.size} channels...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Add All Selected ({selectedChannels.size})
                      </>
                    )}
                  </Button>
                  
                  <Button 
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedChannels(new Set())}
                    className="border-green-500/50 text-green-200 hover:bg-green-700/50 hover:border-green-400
                               transition-all duration-200 hover:scale-105"
                    disabled={isAddingChannels}
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Success Modal Component */}
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="max-w-md mx-4 bg-gradient-to-br from-green-900/90 to-emerald-900/90 border-green-600">
              <CardContent className="p-6 text-center">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-white" />
                </div>
                
                <h3 className="text-xl font-bold text-white mb-2">Channels Added Successfully!</h3>
                <p className="text-green-200 mb-6">
                  {successCount} channels have been added to your monitoring list and will start generating articles automatically.
                </p>
                
                <div className="flex gap-3">
                  <Button 
                    onClick={() => setShowSuccessModal(false)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >
                    Continue Adding
                  </Button>
                  <Button 
                    onClick={() => {
                      setShowSuccessModal(false);
                      // Navigate to main dashboard or channels page
                      window.location.href = '/dashboard';
                    }}
                    variant="outline"
                    className="flex-1 border-green-500 text-green-200 hover:bg-green-700/50"
                  >
                    Go to Dashboard
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
        
      </div>
    </div>
  );
};

export default SmartYouTubeRecommendations;