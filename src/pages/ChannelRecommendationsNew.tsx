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
import { useOnboarding } from '@/hooks/useOnboarding';
import { useNavigate } from 'react-router-dom';
import AuthorityBadge from '@/components/youtube/AuthorityBadge';
import ChannelTypeIndicator from '@/components/youtube/ChannelTypeIndicator';
import RelevanceIndicator from '@/components/youtube/RelevanceIndicator';

const SmartYouTubeRecommendations = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { completeStep } = useOnboarding();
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
      
      // Save website analysis data to customer record
      try {
        const { error: updateError } = await supabase
          .from('customers')
          .update({
            website_analysis_data: {
              url: websiteUrl,
              channels_found: data.channels?.length || 0,
              analysis_date: new Date().toISOString(),
              channels: data.channels || []
            }
          })
          .eq('user_id', user?.id);
        
        if (updateError) {
          console.error('Failed to save analysis data:', updateError);
        }
      } catch (saveError) {
        console.error('Error saving analysis:', saveError);
      }
      
      // Complete the onboarding step for website analysis
      await completeStep('website');
      
      toast({
        title: "Analysis Complete",
        description: `Found ${data.channels?.length || 0} relevant channels. Redirecting to dashboard...`,
      });

      // Redirect to dashboard after successful analysis
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
      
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
        
        {/* Analytics Dashboard */}
        {channels.length > 0 && (
          <Card className="mb-6 bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border-purple-600">
            <CardContent className="p-6">
              
              {/* Main Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">Smart Channel Recommendations</h2>
                  <div className="flex items-center gap-4 text-sm text-purple-200">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                      <span>AI-Powered Analysis Complete</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      <span>Website: {websiteUrl}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-white">{channels.length}</div>
                  <div className="text-sm text-purple-300">Channels Found</div>
                </div>
              </div>

              {/* Analytics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                
                {/* Average Authority Score */}
                <div className="bg-purple-800/30 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white mb-1">
                    {Math.round(channels.reduce((acc, ch) => acc + (ch.authority_score || 0), 0) / channels.length)}
                  </div>
                  <div className="text-xs text-purple-300">Avg Authority</div>
                  <div className="w-full bg-purple-700 rounded-full h-1 mt-2">
                    <div 
                      className="bg-yellow-400 h-1 rounded-full transition-all duration-1000"
                      style={{ width: `${Math.round(channels.reduce((acc, ch) => acc + (ch.authority_score || 0), 0) / channels.length)}%` }}
                    ></div>
                  </div>
                </div>

                {/* High Authority Count */}
                <div className="bg-purple-800/30 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white mb-1">
                    {channels.filter(ch => (ch.authority_score || 0) >= 90).length}
                  </div>
                  <div className="text-xs text-purple-300">High Authority</div>
                  <div className="text-xs text-green-400 mt-1">90+ Score</div>
                </div>

                {/* Official Channels */}
                <div className="bg-purple-800/30 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white mb-1">
                    {channels.filter(ch => ch.channel_type?.includes('Official')).length}
                  </div>
                  <div className="text-xs text-purple-300">Official Vendors</div>
                  <div className="text-xs text-blue-400 mt-1">Verified</div>
                </div>

                {/* Perfect Matches */}
                <div className="bg-purple-800/30 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white mb-1">
                    {channels.filter(ch => (ch.relevanceScore || 0) >= 95).length}
                  </div>
                  <div className="text-xs text-purple-300">Perfect Matches</div>
                  <div className="text-xs text-green-400 mt-1">95%+ Relevance</div>
                </div>
              </div>

              {/* Quality Distribution */}
              <div className="bg-purple-800/20 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-3">Channel Quality Distribution</h3>
                <div className="space-y-2">
                  {['Very High', 'High', 'Good'].map(quality => {
                    const count = channels.filter(ch => ch.content_quality === quality).length;
                    const percentage = (count / channels.length) * 100;
                    
                    return (
                      <div key={quality} className="flex items-center gap-3">
                        <div className="w-20 text-sm text-purple-300">{quality}</div>
                        <div className="flex-1 bg-purple-700 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-1000 ${
                              quality === 'Very High' ? 'bg-green-400' :
                              quality === 'High' ? 'bg-blue-400' : 'bg-yellow-400'
                            }`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                        <div className="w-12 text-sm text-white text-right">{count}</div>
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
                      <SelectContent className="bg-purple-800 border-purple-600">
                        <SelectItem value="all" className="text-white hover:bg-purple-700 focus:bg-purple-700">All Subscribers</SelectItem>
                        <SelectItem value="1m+" className="text-white hover:bg-purple-700 focus:bg-purple-700">1M+ Subscribers</SelectItem>
                        <SelectItem value="500k+" className="text-white hover:bg-purple-700 focus:bg-purple-700">500K+ Subscribers</SelectItem>
                        <SelectItem value="100k+" className="text-white hover:bg-purple-700 focus:bg-purple-700">100K+ Subscribers</SelectItem>
                        <SelectItem value="50k+" className="text-white hover:bg-purple-700 focus:bg-purple-700">50K+ Subscribers</SelectItem>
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
                      <SelectContent className="bg-purple-800 border-purple-600">
                        <SelectItem value="all" className="text-white hover:bg-purple-700 focus:bg-purple-700">All Videos</SelectItem>
                        <SelectItem value="1000+" className="text-white hover:bg-purple-700 focus:bg-purple-700">1000+ Videos</SelectItem>
                        <SelectItem value="500+" className="text-white hover:bg-purple-700 focus:bg-purple-700">500+ Videos</SelectItem>
                        <SelectItem value="200+" className="text-white hover:bg-purple-700 focus:bg-purple-700">200+ Videos</SelectItem>
                        <SelectItem value="100+" className="text-white hover:bg-purple-700 focus:bg-purple-700">100+ Videos</SelectItem>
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
                      <SelectContent className="bg-purple-800 border-purple-600">
                        <SelectItem value="all" className="text-white hover:bg-purple-700 focus:bg-purple-700">All Quality</SelectItem>
                        <SelectItem value="very-high" className="text-white hover:bg-purple-700 focus:bg-purple-700">Very High Quality</SelectItem>
                        <SelectItem value="high" className="text-white hover:bg-purple-700 focus:bg-purple-700">High Quality+</SelectItem>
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
                      <SelectContent className="bg-purple-800 border-purple-600">
                        <SelectItem value="all" className="text-white hover:bg-purple-700 focus:bg-purple-700">All Authority</SelectItem>
                        <SelectItem value="90+" className="text-white hover:bg-purple-700 focus:bg-purple-700">90+ Authority</SelectItem>
                        <SelectItem value="80+" className="text-white hover:bg-purple-700 focus:bg-purple-700">80+ Authority</SelectItem>
                        <SelectItem value="70+" className="text-white hover:bg-purple-700 focus:bg-purple-700">70+ Authority</SelectItem>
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
                      <SelectContent className="bg-purple-800 border-purple-600">
                        <SelectItem value="all" className="text-white hover:bg-purple-700 focus:bg-purple-700">All Relevance</SelectItem>
                        <SelectItem value="95+" className="text-white hover:bg-purple-700 focus:bg-purple-700">95%+ Match</SelectItem>
                        <SelectItem value="90+" className="text-white hover:bg-purple-700 focus:bg-purple-700">90%+ Match</SelectItem>
                        <SelectItem value="85+" className="text-white hover:bg-purple-700 focus:bg-purple-700">85%+ Match</SelectItem>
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
                      <SelectContent className="bg-purple-800 border-purple-600">
                        <SelectItem value="relevance" className="text-white hover:bg-purple-700 focus:bg-purple-700">Best Match</SelectItem>
                        <SelectItem value="authority" className="text-white hover:bg-purple-700 focus:bg-purple-700">Authority Score</SelectItem>
                        <SelectItem value="subscribers" className="text-white hover:bg-purple-700 focus:bg-purple-700">Subscriber Count</SelectItem>
                        <SelectItem value="videos" className="text-white hover:bg-purple-700 focus:bg-purple-700">Video Count</SelectItem>
                        <SelectItem value="activity" className="text-white hover:bg-purple-700 focus:bg-purple-700">Recent Activity</SelectItem>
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

        {/* Premium Channel Grid with Enhanced Cards */}
        {filteredAndSortedChannels.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredAndSortedChannels.map((channel, index) => (
              <Card 
                key={channel.name}
                className={`
                  group relative overflow-hidden
                  bg-gradient-to-br from-purple-900/40 to-indigo-900/40 
                  border-purple-600/50 hover:border-purple-400 
                  transition-all duration-300 ease-out
                  hover:shadow-2xl hover:shadow-purple-500/20
                  hover:scale-[1.02] hover:-translate-y-1
                  ${selectedChannels.has(channel.name) ? 'ring-2 ring-green-400 shadow-lg shadow-green-400/20' : ''}
                `}
              >
                {/* Animated Background Gradient */}
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600/0 via-purple-500/5 to-indigo-600/0 
                                opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                {/* Priority Indicator Strip */}
                {index < 3 && (
                  <div className={`absolute top-0 left-0 right-0 h-1 ${
                    index === 0 ? 'bg-gradient-to-r from-yellow-400 to-orange-500' :
                    index === 1 ? 'bg-gradient-to-r from-green-400 to-blue-500' :
                    'bg-gradient-to-r from-blue-400 to-purple-500'
                  }`}></div>
                )}
                
                <CardContent className="relative p-6">
                  
                  {/* Header Section */}
                  <div className="flex items-start gap-4 mb-4">
                    
                    {/* Selection Checkbox with Animation */}
                    <div className="relative">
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
                        className="mt-1 transition-all duration-200 hover:scale-110"
                      />
                      {selectedChannels.has(channel.name) && (
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-ping"></div>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      
                      {/* Channel Name and Rank */}
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold text-white group-hover:text-purple-200 transition-colors">
                          {channel.name}
                        </h3>
                        
                        {/* Rank Badge */}
                        <div className={`px-2 py-1 rounded-full text-xs font-bold ${
                          index < 3 ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white' :
                          index < 5 ? 'bg-gradient-to-r from-green-400 to-blue-500 text-white' :
                          'bg-purple-600 text-purple-200'
                        }`}>
                          #{index + 1}
                        </div>
                      </div>

                      {/* Visual Indicators Row */}
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <ChannelTypeIndicator 
                          channelType={channel.channel_type} 
                          score={channel.relevanceScore || 0} 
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
                        <div className="flex items-center gap-3">
                          <AuthorityBadge score={channel.authority_score || 0} />
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <RelevanceIndicator score={channel.relevanceScore || 0} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Enhanced Metrics Grid */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    
                    {/* Subscribers with Growth Indicator */}
                    <div className="bg-purple-800/30 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                    group-hover:bg-purple-700/30 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-purple-300" />
                          <span className="text-xs text-purple-300">Subscribers</span>
                        </div>
                        {parseSubscriberCount(channel.subscriber_count) >= 1000000 && (
                          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        )}
                      </div>
                      <div className="text-white font-bold">{channel.subscriber_count || 'N/A'}</div>
                      <div className="text-xs text-purple-400 mt-1">
                        {parseSubscriberCount(channel.subscriber_count) >= 1000000 ? 'Mega Channel' :
                         parseSubscriberCount(channel.subscriber_count) >= 500000 ? 'Large Channel' :
                         parseSubscriberCount(channel.subscriber_count) >= 100000 ? 'Growing Channel' : 'Niche Channel'}
                      </div>
                    </div>
                    
                    {/* Videos with Content Density */}
                    <div className="bg-purple-800/30 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                    group-hover:bg-purple-700/30 transition-colors">
                      <div className="flex items-center gap-2 mb-2">
                        <Play className="w-4 h-4 text-purple-300" />
                        <span className="text-xs text-purple-300">Content</span>
                      </div>
                      <div className="text-white font-bold">{channel.total_videos || 'N/A'}</div>
                      <div className="text-xs text-purple-400 mt-1">
                        {parseInt(channel.total_videos?.replace(/,/g, '') || '0') >= 1000 ? 'Content Rich' :
                         parseInt(channel.total_videos?.replace(/,/g, '') || '0') >= 500 ? 'Well Established' :
                         parseInt(channel.total_videos?.replace(/,/g, '') || '0') >= 200 ? 'Active Creator' : 'Growing Library'}
                      </div>
                    </div>
                    
                    {/* Views with Engagement */}
                    <div className="bg-purple-800/30 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                    group-hover:bg-purple-700/30 transition-colors">
                      <div className="flex items-center gap-2 mb-2">
                        <Eye className="w-4 h-4 text-purple-300" />
                        <span className="text-xs text-purple-300">Avg Views</span>
                      </div>
                      <div className="text-white font-bold">{channel.average_views || 'N/A'}</div>
                      <div className="text-xs text-green-400 mt-1">{channel.engagement_quality || 'Standard'}</div>
                    </div>
                    
                    {/* Upload Frequency with Consistency */}
                    <div className="bg-purple-800/30 backdrop-blur-sm p-3 rounded-lg border border-purple-700/30 
                                    group-hover:bg-purple-700/30 transition-colors">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="w-4 h-4 text-purple-300" />
                        <span className="text-xs text-purple-300">Frequency</span>
                      </div>
                      <div className="text-white font-bold">{channel.upload_frequency || 'N/A'}</div>
                      <div className="text-xs text-blue-400 mt-1">
                        {channel.upload_frequency?.includes('Daily') ? 'Very Consistent' :
                         channel.upload_frequency?.includes('week') ? 'Regular' : 'Periodic'}
                      </div>
                    </div>
                  </div>

                  {/* Content Focus with Enhanced Typography */}
                  <div className="mb-4">
                    <p className="text-purple-200 text-sm leading-relaxed">{channel.content_focus || channel.description}</p>
                  </div>

                  {/* Enhanced Keywords with Categories */}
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

                  {/* Why Recommended with Enhanced Design */}
                  {channel.reason && (
                    <div className="bg-gradient-to-r from-orange-900/20 to-red-900/20 border border-orange-600/30 
                                    rounded-lg p-4 mb-4 backdrop-blur-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-gradient-to-r from-orange-400 to-red-500 rounded-full 
                                        flex items-center justify-center mt-0.5">
                          <span className="text-white text-xs">🔥</span>
                        </div>
                        <div className="flex-1">
                          <h4 className="text-orange-300 font-medium text-sm mb-2">Why This Channel?</h4>
                          <p className="text-orange-200 text-sm leading-relaxed">{channel.reason}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Enhanced Action Buttons */}
                  <div className="flex gap-3">
                    <Button 
                      size="sm" 
                      className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 
                                 text-white font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg"
                      onClick={async () => {
                        // Add channel to database
                        try {
                          const { data: customer } = await supabase
                            .from('customers')
                            .select('id')
                            .eq('user_id', user?.id)
                            .single();

                          if (customer) {
                            const { error } = await supabase
                              .from('youtube_channels')
                              .insert({
                                customer_id: customer.id,
                                channel_name: channel.name,
                                channel_id: channel.channelId || '',
                                channel_url: channel.channel_url || `https://www.youtube.com/channel/${channel.channelId}`,
                                subscriber_count: parseSubscriberCount(channel.subscriber_count) || 0,
                                active_status: true,
                                monitoring_enabled: true
                              });

                            if (error) {
                              console.error('Error adding channel:', error);
                              toast({
                                title: "Error",
                                description: "Failed to add channel to database",
                                variant: "destructive"
                              });
                            } else {
                              toast({
                                title: "Channel Added",
                                description: `${channel.name} has been added to your sources`,
                              });
                            }
                          }
                        } catch (error) {
                          console.error('Error adding channel:', error);
                          toast({
                            title: "Error",
                            description: "Failed to add channel",
                            variant: "destructive"
                          });
                        }
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Channel
                    </Button>
                    
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="border-purple-500/50 text-purple-200 hover:bg-purple-700/50 hover:border-purple-400
                                 transition-all duration-200 hover:scale-105"
                      onClick={() => window.open(`https://www.youtube.com/channel/${channel.channelId}`, '_blank')}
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
                      Stats
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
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
                  
                  {/* Selection Preview */}
                  <div className="hidden md:flex items-center gap-2">
                    <div className="text-sm text-green-300">
                      Avg Authority: <span className="font-bold">
                        {Math.round(
                          filteredAndSortedChannels
                            .filter(ch => selectedChannels.has(ch.name))
                            .reduce((acc, ch) => acc + (ch.authority_score || 0), 0) / selectedChannels.size
                        )}
                      </span>
                    </div>
                    <div className="w-1 h-4 bg-green-500/30"></div>
                    <div className="text-sm text-green-300">
                      Official: <span className="font-bold">
                        {filteredAndSortedChannels
                          .filter(ch => selectedChannels.has(ch.name) && ch.channel_type?.includes('Official'))
                          .length}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <Button 
                    size="sm"
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 
                               text-white font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg"
                    onClick={async () => {
                      // Add all selected channels to database
                      try {
                        const { data: customer } = await supabase
                          .from('customers')
                          .select('id')
                          .eq('user_id', user?.id)
                          .single();

                        if (customer) {
                          const selectedChannelsList = filteredAndSortedChannels.filter(ch => 
                            selectedChannels.has(ch.name)
                          );

                          // Insert all selected channels
                          const channelsToInsert = selectedChannelsList.map(channel => ({
                            customer_id: customer.id,
                            channel_name: channel.name,
                            channel_id: channel.channelId || '',
                            channel_url: channel.channel_url || `https://www.youtube.com/channel/${channel.channelId}`,
                            subscriber_count: parseSubscriberCount(channel.subscriber_count) || 0,
                            active_status: true,
                            monitoring_enabled: true
                          }));

                          const { error } = await supabase
                            .from('youtube_channels')
                            .insert(channelsToInsert);

                          if (error) {
                            console.error('Error adding channels:', error);
                            toast({
                              title: "Error",
                              description: "Failed to add some channels to database",
                              variant: "destructive"
                            });
                          } else {
                            toast({
                              title: "Channels Added",
                              description: `${selectedChannels.size} channels have been added to your sources`,
                            });
                            setSelectedChannels(new Set());
                          }
                        }
                      } catch (error) {
                        console.error('Error adding channels:', error);
                        toast({
                          title: "Error",
                          description: "Failed to add channels",
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add All Selected
                  </Button>
                  
                  <Button 
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedChannels(new Set())}
                    className="border-green-500/50 text-green-200 hover:bg-green-700/50 hover:border-green-400
                               transition-all duration-200 hover:scale-105"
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