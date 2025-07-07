import React, { useState, useEffect, useMemo } from 'react';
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
  Sparkles
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const SmartYouTubeRecommendations = () => {
  const { user } = useAuth();
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [channels, setChannels] = useState([]);
  const [selectedChannels, setSelectedChannels] = useState(new Set());
  
  // Add state for filtering and sorting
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
  const [showFilters, setShowFilters] = useState(false);

  // Utility functions
  const parseSubscriberCount = (subscriberStr) => {
    if (!subscriberStr) return 0;
    const num = parseFloat(subscriberStr);
    if (subscriberStr.includes('M')) return num * 1000000;
    if (subscriberStr.includes('K')) return num * 1000;
    return num;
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
        const count = parseInt(channel.total_videos?.replace(/,/g, '') || '0');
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
          case '90+': return (channel.authority_score || 0) >= 90;
          case '80+': return (channel.authority_score || 0) >= 80;
          case '70+': return (channel.authority_score || 0) >= 70;
          default: return true;
        }
      });
    }
    
    if (filters.relevanceScore !== 'all') {
      filtered = filtered.filter(channel => {
        switch(filters.relevanceScore) {
          case '95+': return (channel.relevanceScore || 0) >= 95;
          case '90+': return (channel.relevanceScore || 0) >= 90;
          case '85+': return (channel.relevanceScore || 0) >= 85;
          default: return true;
        }
      });
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      switch(sortBy) {
        case 'relevance':
          const scoreA = ((a.relevanceScore || 0) * 0.4) + ((a.authority_score || 0) * 0.25) + 
                        (getEngagementScore(a) * 0.2) + (getQualityScore(a) * 0.15);
          const scoreB = ((b.relevanceScore || 0) * 0.4) + ((b.authority_score || 0) * 0.25) + 
                        (getEngagementScore(b) * 0.2) + (getQualityScore(b) * 0.15);
          return scoreB - scoreA;
        case 'authority':
          return (b.authority_score || 0) - (a.authority_score || 0);
        case 'subscribers':
          return parseSubscriberCount(b.subscriber_count) - parseSubscriberCount(a.subscriber_count);
        case 'videos':
          return parseInt(b.total_videos?.replace(/,/g, '') || '0') - parseInt(a.total_videos?.replace(/,/g, '') || '0');
        case 'activity':
          return getActivityScore(b) - getActivityScore(a);
        default:
          return 0;
      }
    });
    
    return filtered;
  }, [channels, filters, sortBy]);
  
  // Website analysis function
  const analyzeWebsite = async () => {
    if (!websiteUrl) return;
    
    setIsAnalyzing(true);
    
    try {
      // Call the enhanced analysis function
      const { data, error } = await supabase.functions.invoke('analyze-website-enhanced', {
        body: { 
          url: websiteUrl,
          userId: user?.id,
          enhancedMode: true
        }
      });

      if (error) {
        console.error('❌ Function error:', error);
        toast({
          title: "Analysis Failed",
          description: `Error: ${error.message}`,
          variant: "destructive"
        });
        return;
      }

      if (!data.success) {
        console.error('❌ Analysis error:', data.error);
        toast({
          title: "Analysis Failed", 
          description: data.error || 'Analysis failed',
          variant: "destructive"
        });
        return;
      }

      setChannels(data.channels || []);
      
      toast({
        title: "Analysis Complete",
        description: `Found ${data.channels?.length || 0} relevant channels`,
      });
    } catch (error) {
      console.error('Analysis failed:', error);
      toast({
        title: "Error",
        description: "Failed to analyze website. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Smart YouTube Channel Recommendations
          </h1>
          <p className="text-purple-200 text-lg">
            AI-powered, niche-specific channel discovery for your content strategy
          </p>
        </div>
        
        {/* Website Analysis Section */}
        <Card className="mb-8 bg-purple-800/50 border-purple-600">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-white">
              <Target className="w-6 h-6 text-purple-300" />
              Website Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-purple-200 mb-4">
              Enter your website URL to generate highly targeted YouTube channel recommendations
            </p>
            <div className="flex gap-4">
              <Input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://your-website.com"
                className="flex-1 bg-purple-700/50 border-purple-600 text-white placeholder-purple-300"
              />
              <Button 
                onClick={analyzeWebsite}
                disabled={isAnalyzing || !websiteUrl}
                className="bg-purple-600 hover:bg-purple-700 text-white px-6"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Analyze with AI
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
        
        {/* Filtering & Sorting Controls */}
        {channels.length > 0 && (
          <Card className="mb-6 bg-purple-800/30 border-purple-600">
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
                      topChannels.forEach(channel => newSelected.add(channel.name));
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
                      const highAuth = filteredAndSortedChannels.filter(c => (c.authority_score || 0) >= 90);
                      const newSelected = new Set(selectedChannels);
                      highAuth.forEach(channel => newSelected.add(channel.name));
                      setSelectedChannels(newSelected);
                    }}
                    className="border-purple-500 text-purple-200 hover:bg-purple-700"
                  >
                    ✓ Select High Authority (90%+)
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredAndSortedChannels.map((channel, index) => (
              <Card 
                key={channel.name}
                className={`bg-purple-900/40 border-purple-600 hover:border-purple-500 transition-all duration-200 ${
                  selectedChannels.has(channel.name) ? 'ring-2 ring-green-400' : ''
                }`}
              >
                <CardContent className="p-6">
                  
                  {/* Selection Checkbox */}
                  <div className="flex items-start gap-4 mb-4">
                    <Checkbox
                      checked={selectedChannels.has(channel.name)}
                      onCheckedChange={(checked) => {
                        const newSelected = new Set(selectedChannels);
                        if (checked) {
                          newSelected.add(channel.name);
                        } else {
                          newSelected.delete(channel.name);
                        }
                        setSelectedChannels(newSelected);
                      }}
                      className="mt-1"
                    />
                    
                    <div className="flex-1">
                      {/* Channel Header */}
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold text-white">{channel.name}</h3>
                        <span className="text-sm text-purple-300">#{index + 1}</span>
                        {(channel.authority_score || 0) >= 90 && (
                          <Badge className="bg-yellow-600 text-white text-xs">High Authority</Badge>
                        )}
                        {(channel.relevanceScore || 0) >= 95 && (
                          <Badge className="bg-green-600 text-white text-xs">Perfect Match</Badge>
                        )}
                      </div>

                      {/* Scores */}
                      <div className="flex items-center gap-4 mb-3 text-sm">
                        <div className="flex items-center gap-1">
                          <Trophy className="w-4 h-4 text-yellow-400" />
                          <span className="text-purple-300">Authority:</span>
                          <span className="text-white font-semibold">{channel.authority_score || 0}/100</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Target className="w-4 h-4 text-green-400" />
                          <span className="text-purple-300">Match:</span>
                          <span className="text-white font-semibold">{channel.relevanceScore || 0}%</span>
                        </div>
                      </div>

                      {/* Channel Metrics Grid */}
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="bg-purple-800/50 p-2 rounded text-center">
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Users className="w-3 h-3 text-purple-300" />
                            <span className="text-xs text-purple-300">Subscribers</span>
                          </div>
                          <div className="text-white font-semibold text-sm">{channel.subscriber_count || 'N/A'}</div>
                        </div>
                        
                        <div className="bg-purple-800/50 p-2 rounded text-center">
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Play className="w-3 h-3 text-purple-300" />
                            <span className="text-xs text-purple-300">Videos</span>
                          </div>
                          <div className="text-white font-semibold text-sm">{channel.total_videos || 'N/A'}</div>
                        </div>
                        
                        <div className="bg-purple-800/50 p-2 rounded text-center">
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Eye className="w-3 h-3 text-purple-300" />
                            <span className="text-xs text-purple-300">Avg Views</span>
                          </div>
                          <div className="text-white font-semibold text-sm">{channel.average_views || 'N/A'}</div>
                        </div>
                        
                        <div className="bg-purple-800/50 p-2 rounded text-center">
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Calendar className="w-3 h-3 text-purple-300" />
                            <span className="text-xs text-purple-300">Frequency</span>
                          </div>
                          <div className="text-white font-semibold text-sm">{channel.upload_frequency || 'N/A'}</div>
                        </div>
                      </div>

                      {/* Content Description */}
                      <p className="text-purple-200 text-sm mb-3">{channel.description}</p>

                      {/* Keywords */}
                      {channel.top_keywords && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {channel.top_keywords.slice(0, 5).map((keyword, idx) => (
                            <Badge 
                              key={idx} 
                              variant="secondary" 
                              className="bg-purple-700/50 text-purple-200 text-xs"
                            >
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* Why Recommended */}
                      {channel.reason && (
                        <div className="bg-orange-900/20 border border-orange-600/30 p-3 rounded mb-4">
                          <div className="flex items-start gap-2">
                            <span className="text-orange-400 mt-0.5">🔥</span>
                            <div>
                              <p className="text-xs text-orange-300 font-medium mb-1">Why Recommended:</p>
                              <p className="text-xs text-orange-200">{channel.reason}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
                          onClick={() => {
                            toast({
                              title: "Channel Added",
                              description: `${channel.name} has been added to your sources`,
                            });
                          }}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add Channel
                        </Button>
                        
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="border-purple-500 text-purple-200 hover:bg-purple-700"
                          onClick={() => window.open(`https://www.youtube.com/channel/${channel.channelId}`, '_blank')}
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Preview
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Bulk Actions for Selected Channels */}
        {selectedChannels.size > 0 && (
          <Card className="mt-6 bg-green-900/20 border-green-600">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-green-200">
                  <span className="font-semibold">{selectedChannels.size}</span> channels selected
                </div>
                <div className="flex gap-2">
                  <Button 
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => {
                      toast({
                        title: "Channels Added",
                        description: `${selectedChannels.size} channels have been added to your sources`,
                      });
                      setSelectedChannels(new Set());
                    }}
                  >
                    Add All Selected Channels
                  </Button>
                  <Button 
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedChannels(new Set())}
                    className="border-green-500 text-green-200 hover:bg-green-700"
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
      </div>
    </div>
  );
};

export default SmartYouTubeRecommendations;