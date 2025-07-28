import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Youtube, Plus, ExternalLink, Users, Video, Check, Sparkles, Brain, Target, Zap, FileText } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface SuggestedChannel {
  id: string;
  name: string;
  channelId: string;
  description: string;
  subscriberCount?: number;
  videoCount?: number;
  category: string;
  thumbnailUrl: string;
  frequency?: string;
  relevanceScore: number;
  reason?: string;
}

interface SuggestedChannelsProps {
  businessUrl?: string;
  onChannelAdd: (channelId: string, channelName: string) => void;
  customer?: any;
}

const SuggestedChannels = ({ businessUrl, onChannelAdd, customer }: SuggestedChannelsProps) => {
  const { user } = useAuth();
  const [suggestedChannels, setSuggestedChannels] = useState<SuggestedChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingChannels, setAddingChannels] = useState<Set<string>>(new Set());
  const [addedChannels, setAddedChannels] = useState<Set<string>>(new Set());
  const [isAiPowered, setIsAiPowered] = useState(false);
  const [aiAnalysisInfo, setAiAnalysisInfo] = useState<string>('');

  // Enhanced fallback channel database - categorized by industry
  const fallbackChannelDatabase = {
    business: [
      {
        id: 'biz-1',
        name: 'Gary Vaynerchuk',
        channelId: 'UCctXZhXmG-kf3tlIXgVZUlw',
        description: 'Entrepreneurship and business insights',
        subscriberCount: 3400000,
        videoCount: 5200,
        category: 'Business',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: 'Daily',
        relevanceScore: 85
      },
      {
        id: 'biz-2',
        name: 'Neil Patel',
        channelId: 'UCl-Zrl0QhF66lu1aGXaTbfw',
        description: 'Digital marketing strategies and SEO tips',
        subscriberCount: 1200000,
        videoCount: 2500,
        category: 'Marketing',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 75
      },
      {
        id: 'biz-3',
        name: 'Think Media',
        channelId: 'UCrWWMZ6GVOM5zqYAUI44XXg',
        description: 'YouTube strategy and online video marketing tips',
        subscriberCount: 850000,
        videoCount: 1600,
        category: 'Media & Marketing',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 70
      },
      {
        id: 'biz-4',
        name: 'HubSpot',
        channelId: 'UCVeuau7DLrg7zlAjxxDbdww',
        description: 'Inbound marketing and sales strategies',
        subscriberCount: 185000,
        videoCount: 1800,
        category: 'Marketing',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '3-4 videos/week',
        relevanceScore: 80
      }
    ],
    realestate: [
      {
        id: 're-1',
        name: 'BiggerPockets',
        channelId: 'UCAmhG6ZkX2kgNY7g8wG4LjA',
        description: 'Real estate investing education and community',
        subscriberCount: 800000,
        videoCount: 2200,
        category: 'Real Estate',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '3-4 videos/week',
        relevanceScore: 95
      },
      {
        id: 're-2',
        name: 'Ryan Serhant',
        channelId: 'UCqd7efccBV1f_qcwZDbN8BA',
        description: 'Real estate sales strategies and market insights',
        subscriberCount: 450000,
        videoCount: 800,
        category: 'Real Estate Sales',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 90
      },
      {
        id: 're-3',
        name: 'Graham Stephan',
        channelId: 'UCV6KDgJskWaEckne5aPA0aQ',
        description: 'Real estate investing and personal finance',
        subscriberCount: 1200000,
        videoCount: 1500,
        category: 'Real Estate Finance',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 85
      },
      {
        id: 're-4',
        name: 'Meet Kevin',
        channelId: 'UCUvvj5lwue7PspotMDjk5UA',
        description: 'Real estate market analysis and investment advice',
        subscriberCount: 1800000,
        videoCount: 3000,
        category: 'Real Estate Analysis',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: 'Daily',
        relevanceScore: 80
      }
    ],
    technology: [
      {
        id: 'tech-1',
        name: 'MKBHD',
        channelId: 'UCBJycsmduvYEL83R_U4JriQ',
        description: 'Technology reviews and analysis',
        subscriberCount: 17000000,
        videoCount: 1800,
        category: 'Tech Reviews',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 95
      },
      {
        id: 'tech-2',
        name: 'Linus Tech Tips',
        channelId: 'UCXuqSBlHAE6Xw-yeJA0Tunw',
        description: 'Computer hardware and technology education',
        subscriberCount: 15000000,
        videoCount: 6000,
        category: 'Tech Education',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: 'Daily',
        relevanceScore: 90
      },
      {
        id: 'tech-3',
        name: 'Unbox Therapy',
        channelId: 'UCsTcErHg8oDvUnTzoqsYeNw',
        description: 'Consumer technology unboxing and reviews',
        subscriberCount: 18000000,
        videoCount: 4000,
        category: 'Tech Reviews',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '3-4 videos/week',
        relevanceScore: 85
      },
      {
        id: 'tech-4',
        name: 'Austin Evans',
        channelId: 'UCXGgrKt94gR6lmN4aN3mYTg',
        description: 'Technology reviews and buying guides',
        subscriberCount: 5200000,
        videoCount: 2500,
        category: 'Tech Reviews',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 80
      }
    ],
    fitness: [
      {
        id: 'fit-1',
        name: 'Athlean-X',
        channelId: 'UCe0TLA0EsQbE-MjuHXevj2A',
        description: 'Science-based fitness training and workout programs',
        subscriberCount: 12000000,
        videoCount: 1200,
        category: 'Fitness',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 95
      },
      {
        id: 'fit-2',
        name: 'FitnessBlender',
        channelId: 'UCiP6wvz-6Bpk8WhKvAZ1e9A',
        description: 'Free full-length workout videos and fitness training',
        subscriberCount: 6500000,
        videoCount: 600,
        category: 'Fitness',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '3-4 videos/week',
        relevanceScore: 90
      },
      {
        id: 'fit-3',
        name: 'Yoga with Adriene',
        channelId: 'UCFKE7WVJfvaHW5q283SxchA',
        description: 'Free yoga videos for all levels and wellness content',
        subscriberCount: 11000000,
        videoCount: 700,
        category: 'Wellness',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '2-3 videos/week',
        relevanceScore: 85
      },
      {
        id: 'fit-4',
        name: 'Calisthenic Movement',
        channelId: 'UCqjwF8rxRsotnojGl4gM0Zw',
        description: 'Bodyweight training and calisthenics tutorials',
        subscriberCount: 1800000,
        videoCount: 400,
        category: 'Fitness',
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        frequency: '1-2 videos/week',
        relevanceScore: 80
      }
    ]
  };

  const categorizeWebsiteByUrl = (url: string): keyof typeof fallbackChannelDatabase => {
    const urlLower = url.toLowerCase();
    
    // Real estate keywords
    if (urlLower.includes('real') || urlLower.includes('estate') || urlLower.includes('property') || 
        urlLower.includes('homes') || urlLower.includes('realty') || urlLower.includes('mortgage')) {
      return 'realestate';
    }
    
    // Technology keywords
    if (urlLower.includes('tech') || urlLower.includes('software') || urlLower.includes('app') || 
        urlLower.includes('digital') || urlLower.includes('ai') || urlLower.includes('saas')) {
      return 'technology';
    }
    
    // Fitness keywords
    if (urlLower.includes('fit') || urlLower.includes('gym') || urlLower.includes('health') || 
        urlLower.includes('wellness') || urlLower.includes('nutrition')) {
      return 'fitness';
    }
    
    // Default to business
    return 'business';
  };

  const fetchAiChannelSuggestions = async (url: string) => {
    try {
      console.log('🤖 Fetching AI-powered channel suggestions for:', url);
      console.log('👤 Customer context:', customer);
      
      // Prepare user context from customer data
      const userContext = customer ? {
        industry: customer.strategy_settings?.business_industry || customer.brand_settings?.business_industry,
        content_preferences: customer.strategy_settings?.content_goals || customer.strategy_settings?.content_focus,
        recent_topics: customer.strategy_settings?.keywords || customer.strategy_settings?.seo_keywords,
        target_audience: customer.strategy_settings?.target_audience || customer.audience_aspirations,
        business_type: customer.strategy_settings?.business_type,
        content_style: customer.strategy_settings?.tone_voice || customer.strategy_settings?.writing_style
      } : null;
      
      console.log('🎯 User context being sent:', userContext);
      
      const { data, error } = await supabase.functions.invoke('find-relevant-channels', {
        body: { 
          websiteUrl: url,
          userId: user?.id,
          userContext
        }
      });

      if (error) {
        console.error('❌ Error calling find-relevant-channels function:', error);
        throw new Error(error.message || 'Failed to get AI suggestions');
      }

      if (!data.success) {
        throw new Error(data.error || 'AI analysis failed');
      }

      console.log('✅ AI channel suggestions received:', data.channels);
      
      // Transform AI suggestions to match our interface
      const aiChannels: SuggestedChannel[] = data.channels.map((channel: any, index: number) => ({
        id: `ai-${index + 1}`,
        name: channel.name,
        channelId: channel.channelId,
        description: channel.description,
        category: channel.category,
        thumbnailUrl: 'https://yt3.ggpht.com/a/default-user=s88-c-k-c0x00ffffff-no-rj',
        relevanceScore: channel.relevanceScore,
        reason: channel.reason,
        subscriberCount: undefined,
        videoCount: undefined,
        frequency: 'Variable'
      }));

      setIsAiPowered(true);
      setAiAnalysisInfo(data.websiteInfo || '');
      return aiChannels;

    } catch (error) {
      console.error('❌ AI channel suggestion failed:', error);
      toast({
        title: "AI Analysis Unavailable",
        description: "Using curated channel suggestions based on your website category.",
        variant: "default"
      });
      return null;
    }
  };

  const generateFallbackSuggestions = (url?: string) => {
    console.log('📋 Using intelligent fallback channel suggestions');
    setIsAiPowered(false);
    
    if (url && url.trim()) {
      const category = categorizeWebsiteByUrl(url);
      console.log(`🎯 Detected category: ${category} for URL: ${url}`);
      return fallbackChannelDatabase[category];
    }
    
    // Default to business if no URL provided
    return fallbackChannelDatabase.business;
  };

  useEffect(() => {
    const loadChannelSuggestions = async () => {
      setLoading(true);
      console.log('🔄 Loading channel suggestions for URL:', businessUrl);
      
      try {
        let channels: SuggestedChannel[] = [];
        
        if (businessUrl && businessUrl.trim() && businessUrl !== '') {
          // Try AI-powered suggestions first
          const aiChannels = await fetchAiChannelSuggestions(businessUrl);
          channels = aiChannels || generateFallbackSuggestions(businessUrl);
        } else {
          // No URL provided, use business fallback
          channels = generateFallbackSuggestions();
        }

        // Validate all channel IDs
        const validatedChannels = channels.filter(channel => {
          const isValid = channel.channelId && channel.channelId.startsWith('UC') && channel.channelId.length === 24;
          if (!isValid) {
            console.warn(`Invalid channel ID for ${channel.name}: ${channel.channelId}`);
          }
          return isValid;
        });
        
        setSuggestedChannels(validatedChannels);
        
      } catch (error) {
        console.error('❌ Error loading channel suggestions:', error);
        setSuggestedChannels(generateFallbackSuggestions(businessUrl));
      } finally {
        setLoading(false);
      }
    };

    loadChannelSuggestions();
  }, [businessUrl, customer?.id]);

  const handleAddChannel = async (channel: SuggestedChannel) => {
    try {
      if (!channel.channelId || !channel.channelId.startsWith('UC') || channel.channelId.length !== 24) {
        toast({
          title: "Invalid Channel",
          description: `${channel.name} has an invalid YouTube channel ID`,
          variant: "destructive"
        });
        return;
      }

      setAddingChannels(prev => new Set([...prev, channel.id]));
      
      await onChannelAdd(channel.channelId, channel.name);
      
      setAddedChannels(prev => new Set([...prev, channel.id]));
      
      setTimeout(() => {
        setSuggestedChannels(prev => prev.filter(ch => ch.id !== channel.id));
        setAddingChannels(prev => {
          const newSet = new Set(prev);
          newSet.delete(channel.id);
          return newSet;
        });
        setAddedChannels(prev => {
          const newSet = new Set(prev);
          newSet.delete(channel.id);
          return newSet;
        });
      }, 1200);
      
      toast({
        title: "Channel Added",
        description: `${channel.name} has been added to your content sources`,
      });
    } catch (error) {
      setAddingChannels(prev => {
        const newSet = new Set(prev);
        newSet.delete(channel.id);
        return newSet;
      });
      toast({
        title: "Error",
        description: "Failed to add channel. Please try again.",
        variant: "destructive"
      });
    }
  };

  const formatSubscriberCount = (count?: number) => {
    if (!count) return 'N/A';
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(0)}K`;
    }
    return count.toString();
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            <span className="ml-2 text-white">
              {businessUrl ? 'AI is analyzing your website and finding relevant channels...' : 'Loading channel suggestions...'}
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Youtube className="w-5 h-5 mr-2 text-red-500" />
          {isAiPowered ? (
            <>
              <Brain className="w-4 h-4 mr-1 text-blue-400" />
              AI-Powered YouTube Channel Suggestions
            </>
          ) : (
            'Industry-Specific YouTube Channels'
          )}
        </CardTitle>
        <div className="text-gray-300">
          {isAiPowered ? (
            <>
              <div className="flex items-center mb-2">
                <Sparkles className="w-4 h-4 mr-1 text-yellow-400" />
                <span>Personalized suggestions powered by AI analysis of your website</span>
              </div>
              {businessUrl && (
                <div className="text-xs text-gray-400">
                  Analyzed: {businessUrl}
                </div>
              )}
            </>
          ) : (
            <>
              <span>Curated channel recommendations based on your {businessUrl ? 'website category' : 'business type'}</span>
              {businessUrl && (
                <div className="text-xs text-gray-400 mt-1">
                  Categorized from: {businessUrl}
                </div>
              )}
            </>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {suggestedChannels.map((channel) => {
            const isAdding = addingChannels.has(channel.id);
            const isAdded = addedChannels.has(channel.id);
            const channelUrl = `https://www.youtube.com/channel/${channel.channelId}`;
            
            return (
              <div 
                key={channel.id} 
                className={`
                  bg-white/5 rounded-lg p-4 border border-white/10 
                  transition-all duration-1000 ease-out
                  ${isAdded ? 'animate-liquid-glass-exit' : 'hover:bg-white/10'}
                  ${isAdding ? 'pointer-events-none' : ''}
                `}
                style={{
                  transform: isAdded ? 'translateY(-20px) scale(0.95)' : 'translateY(0) scale(1)',
                  opacity: isAdded ? 0 : 1,
                  filter: isAdded ? 'blur(2px)' : 'blur(0px)',
                }}
              >
                <div className="flex items-start space-x-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={channel.thumbnailUrl} alt={channel.name} />
                    <AvatarFallback className="bg-red-500/20">
                      <Youtube className="w-6 h-6 text-red-500" />
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-white font-medium truncate">{channel.name}</h4>
                      <div className="flex items-center space-x-1">
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${
                            channel.relevanceScore >= 90 
                              ? 'bg-green-500/20 text-green-400' 
                              : channel.relevanceScore >= 80 
                              ? 'bg-yellow-500/20 text-yellow-400'
                              : 'bg-blue-500/20 text-blue-400'
                          }`}
                        >
                          {channel.relevanceScore}% match
                        </Badge>
                        {isAiPowered && (
                          <Badge variant="outline" className="text-xs bg-blue-500/10 border-blue-500/30 text-blue-400">
                            <Brain className="w-3 h-3 mr-1" />
                            AI
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <p className="text-gray-300 text-sm mb-2 line-clamp-2">
                      {channel.description}
                    </p>

                    {channel.reason && isAiPowered && (
                      <p className="text-blue-300 text-xs mb-3 italic flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        {channel.reason}
                      </p>
                    )}
                    
                    <div className="flex flex-wrap gap-2 mb-3">
                      {channel.subscriberCount && (
                        <div className="flex items-center text-xs text-gray-400">
                          <Users className="w-3 h-3 mr-1" />
                          {formatSubscriberCount(channel.subscriberCount)} subscribers
                        </div>
                      )}
                      {channel.videoCount && (
                        <div className="flex items-center text-xs text-gray-400">
                          <Video className="w-3 h-3 mr-1" />
                          {channel.videoCount.toLocaleString()} videos
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline" className="text-xs bg-white/5 border-white/20 text-gray-300">
                          {channel.category}
                        </Badge>
                        {channel.frequency && (
                          <span className="text-xs text-gray-400">{channel.frequency}</span>
                        )}
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 bg-white/5 border-white/20 text-white hover:bg-white/10"
                          onClick={() => window.open(channelUrl, '_blank')}
                          disabled={isAdding}
                          title={`Visit ${channel.name} on YouTube`}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          className={`h-7 px-3 transition-all duration-300 ${
                            isAdding 
                              ? 'bg-green-600 hover:bg-green-700 text-white' 
                              : 'bg-red-600 hover:bg-red-700 text-white'
                          }`}
                          onClick={() => handleAddChannel(channel)}
                          disabled={isAdding}
                        >
                          {isAdding ? (
                            <>
                              <Check className="w-3 h-3 mr-1 animate-pulse" />
                              Added
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3 mr-1" />
                              Add
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-400 mb-2">
            {isAiPowered ? (
              <>
                <Sparkles className="w-3 h-3 inline mr-1" />
                AI-powered suggestions based on your website analysis
                {businessUrl && ` (${businessUrl})`}
              </>
            ) : (
              <>
                <FileText className="w-3 h-3 inline mr-1" />
                Industry-specific channels 
                {businessUrl && ` for ${businessUrl}`}
              </>
            )}
          </p>
          <Button 
            variant="outline" 
            size="sm"
            className="bg-white/5 border-white/20 text-white hover:bg-white/10"
            onClick={() => {
              // Trigger re-fetch of suggestions without page reload
              setLoading(true);
              setSuggestedChannels([]);
              // Use a small delay to show loading state, then reload suggestions
              setTimeout(() => {
                const loadChannelSuggestions = async () => {
                  try {
                    let channels: SuggestedChannel[] = [];
                    
                    if (businessUrl && businessUrl.trim() && businessUrl !== '') {
                      const aiChannels = await fetchAiChannelSuggestions(businessUrl);
                      channels = aiChannels || generateFallbackSuggestions(businessUrl);
                    } else {
                      channels = generateFallbackSuggestions();
                    }

                    const validatedChannels = channels.filter(channel => {
                      const isValid = channel.channelId && channel.channelId.startsWith('UC') && channel.channelId.length === 24;
                      if (!isValid) {
                        console.warn(`Invalid channel ID for ${channel.name}: ${channel.channelId}`);
                      }
                      return isValid;
                    });
                    
                    setSuggestedChannels(validatedChannels);
                    
                  } catch (error) {
                    console.error('❌ Error refreshing channel suggestions:', error);
                    setSuggestedChannels(generateFallbackSuggestions(businessUrl));
                  } finally {
                    setLoading(false);
                  }
                };
                loadChannelSuggestions();
              }, 200);
            }}
          >
            {isAiPowered ? (
              <>
                <Brain className="w-4 h-4 mr-1" />
                Refresh AI Analysis
              </>
            ) : (
              'Refresh Suggestions'
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default SuggestedChannels;
