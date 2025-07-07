import React, { useState, useEffect } from 'react';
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
        
        {/* Results will be displayed here */}
        {channels.length > 0 && (
          <div className="space-y-6">
            <Card className="bg-purple-800/50 border-purple-600">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-3">
                  <Trophy className="w-6 h-6 text-purple-300" />
                  AI-Powered Recommendations ({channels.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {channels.map((channel, index) => (
                    <div 
                      key={index} 
                      className="bg-purple-700/30 border border-purple-600/50 rounded-lg p-4 hover:bg-purple-700/50 transition-all duration-200"
                    >
                      <div className="flex flex-col space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-white truncate flex-1">
                            {channel.name}
                          </h4>
                          <Badge 
                            variant="secondary" 
                            className="bg-purple-600/50 text-purple-100 text-xs ml-2"
                          >
                            {channel.relevanceScore}% match
                          </Badge>
                        </div>
                        
                        <p className="text-purple-200 text-sm line-clamp-3">
                          {channel.description}
                        </p>

                        {channel.reason && (
                          <p className="text-purple-300 text-xs italic">
                            🎯 {channel.reason}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-between pt-2">
                          <Badge 
                            variant="outline" 
                            className="text-xs bg-purple-600/20 border-purple-500 text-purple-200"
                          >
                            {channel.category}
                          </Badge>
                          
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 bg-purple-600/20 border-purple-500 text-purple-200 hover:bg-purple-600/40"
                              onClick={() => window.open(`https://www.youtube.com/channel/${channel.channelId}`, '_blank')}
                            >
                              <ExternalLink className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              className="h-7 px-3 bg-purple-600 hover:bg-purple-700 text-white"
                              onClick={() => {
                                toast({
                                  title: "Channel Added",
                                  description: `${channel.name} has been added to your sources`,
                                });
                              }}
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Add
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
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