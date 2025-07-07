import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
  ArrowLeft
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import LoadingSpinner from '@/components/strategy/LoadingSpinner';

const SmartYouTubeRecommendations = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { data: customer, isLoading: customerLoading } = useCustomerData(user, authLoading);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [channels, setChannels] = useState([]);
  const [selectedChannels, setSelectedChannels] = useState(new Set());
  const [addingChannels, setAddingChannels] = useState(new Set());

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
      setChannels(data.channels || []);
      
      if (data.channels?.length === 0) {
        toast({
          title: "No Channels Found",
          description: "No relevant channels found for this website. Try a different URL.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Analysis Complete",
          description: `Found ${data.channels.length} highly relevant YouTube channels`,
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

  // Add channel to monitoring
  const handleAddChannel = async (channel) => {
    const channelName = channel.channel_name || channel.name || 'Unknown Channel';
    const channelId = channel.channelId || extractChannelId(channel);
    
    if (!channelId) {
      toast({
        title: "Invalid Channel",
        description: `Unable to extract channel ID from ${channelName}`,
        variant: "destructive"
      });
      return;
    }

    setAddingChannels(prev => new Set([...prev, channelName]));
    
    try {
      // Check if channel already exists
      const { data: existingChannels } = await supabase
        .from('youtube_channels')
        .select('channel_id')
        .eq('customer_id', customer.id)
        .eq('channel_id', channelId);

      if (existingChannels && existingChannels.length > 0) {
        toast({
          title: "Channel Already Added",
          description: `${channelName} is already in your monitoring list`,
          variant: "destructive"
        });
        return;
      }

      // Add channel to database
      const channelUrl = `https://www.youtube.com/channel/${channelId}`;
      const { error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customer.id,
          channel_url: channelUrl,
          channel_id: channelId,
          channel_name: channelName,
          subscriber_count: 0,
          active_status: true,
          articles_generated: 0
        });

      if (error) throw error;

      setSelectedChannels(prev => new Set([...prev, channelName]));
      
      toast({
        title: "Channel Added",
        description: `${channelName} has been added to your monitoring list`,
      });
      
    } catch (error) {
      console.error('Error adding channel:', error);
      toast({
        title: "Error",
        description: "Failed to add channel. Please try again.",
        variant: "destructive"
      });
    } finally {
      setAddingChannels(prev => {
        const newSet = new Set(prev);
        newSet.delete(channelName);
        return newSet;
      });
    }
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
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => navigate('/dev-tools')}
              variant="outline"
              size="sm"
              className="bg-white/5 border-white/20 text-white hover:bg-white/10"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dev Tools
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-white">Smart YouTube Recommendations</h1>
              <p className="text-purple-200">AI-powered, niche-specific channel discovery for your content strategy</p>
            </div>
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
        
        {/* Results Section */}
        {channels.length > 0 && (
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

            <div className="grid gap-6">
              {channels.map((channel, index) => {
                const channelName = channel.channel_name || channel.name || 'Unknown Channel';
                const isAdding = addingChannels.has(channelName);
                const isSelected = selectedChannels.has(channelName);
                
                return (
                  <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <h3 className="text-xl font-semibold text-white">{channelName}</h3>
                            {channel.authority_score >= 90 && (
                              <Badge className="bg-yellow-500/20 text-yellow-300">
                                <Trophy className="w-3 h-3 mr-1" />
                                Authority
                              </Badge>
                            )}
                            {channel.relevance_score >= 95 && (
                              <Badge className="bg-green-500/20 text-green-300">
                                <Target className="w-3 h-3 mr-1" />
                                Perfect Match
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-gray-300 mb-4">{channel.content_focus || channel.description}</p>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-400 mb-4">
                            <div className="flex items-center">
                              <Users className="w-4 h-4 mr-2" />
                              {channel.subscriber_count || 'N/A'}
                            </div>
                            <div className="flex items-center">
                              <Play className="w-4 h-4 mr-2" />
                              {channel.total_videos || '0'} videos
                            </div>
                            <div className="flex items-center">
                              <BarChart3 className="w-4 h-4 mr-2" />
                              Authority: {channel.authority_score || 0}%
                            </div>
                            <div className="flex items-center">
                              <TrendingUp className="w-4 h-4 mr-2" />
                              Match: {channel.relevance_score || 0}%
                            </div>
                          </div>
                          
                          <p className="text-sm text-blue-300 italic">
                            {channel.reason_for_suggestion || channel.reason}
                          </p>
                        </div>
                        
                        <div className="flex space-x-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const validatedUrl = validateYouTubeUrl(channel.channel_url) || 
                                                  `https://www.youtube.com/channel/${channel.channelId}`;
                              window.open(validatedUrl, '_blank');
                            }}
                            className="bg-white/5 border-white/20 text-white hover:bg-white/10"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                          <Button
                            onClick={() => handleAddChannel(channel)}
                            disabled={isAdding || isSelected}
                            className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600"
                          >
                            {isAdding ? (
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            ) : isSelected ? (
                              <Trophy className="w-4 h-4 mr-2" />
                            ) : (
                              <Plus className="w-4 h-4 mr-2" />
                            )}
                            {isAdding ? 'Adding...' : isSelected ? 'Added' : 'Add Channel'}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
        
      </div>
    </div>
  );
};

export default SmartYouTubeRecommendations;