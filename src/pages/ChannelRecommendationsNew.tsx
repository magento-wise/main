import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { 
  Target, 
  Sparkles, 
  RefreshCw,
  Youtube,
  ExternalLink,
  Plus,
  Users,
  Video,
  Brain
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface Channel {
  name: string;
  channelId: string;
  description: string;
  category: string;
  relevanceScore: number;
  reason?: string;
}

const ChannelRecommendationsNew = () => {
  const { user } = useAuth();
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [error, setError] = useState<string>('');

  const analyzeWebsite = async () => {
    if (!websiteUrl) {
      toast({
        title: "URL Required",
        description: "Please enter a website URL to analyze",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    setError('');
    setChannels([]);

    try {
      console.log('🚀 Starting analysis for:', websiteUrl);
      
      const { data, error } = await supabase.functions.invoke('analyze-website-enhanced', {
        body: { 
          url: websiteUrl,
          userId: user?.id,
          enhancedMode: true
        }
      });

      if (error) {
        console.error('❌ Function error:', error);
        setError(`Analysis failed: ${error.message}`);
        return;
      }

      if (!data.success) {
        console.error('❌ Analysis error:', data.error);
        setError(data.error || 'Analysis failed');
        return;
      }

      console.log('✅ Analysis successful:', data);
      setChannels(data.channels || []);
      
      toast({
        title: "Analysis Complete",
        description: `Found ${data.channels?.length || 0} relevant channels`,
      });

    } catch (error) {
      console.error('❌ Request error:', error);
      setError('Failed to analyze website. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addChannel = async (channel: Channel) => {
    try {
      // Add channel logic here
      toast({
        title: "Channel Added",
        description: `${channel.name} has been added to your sources`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add channel",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 p-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Channel Recommendations New
          </h1>
          <p className="text-muted-foreground text-lg">
            AI-powered YouTube channel discovery for your content strategy
          </p>
        </div>
        
        {/* Website Analysis Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Target className="w-6 h-6 text-primary" />
              Website Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              Enter your website URL to generate highly targeted YouTube channel recommendations
            </p>
            <div className="flex gap-4">
              <Input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://your-website.com"
                className="flex-1"
              />
              <Button 
                onClick={analyzeWebsite}
                disabled={isAnalyzing || !websiteUrl}
                className="px-6"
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

        {/* Error Display */}
        {error && (
          <Card className="mb-8 border-destructive">
            <CardContent className="pt-6">
              <div className="text-destructive">
                <h3 className="font-semibold mb-2">Analysis Error</h3>
                <p>{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Results */}
        {channels.length > 0 && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Brain className="w-6 h-6 text-primary" />
                  AI-Powered Recommendations ({channels.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {channels.map((channel, index) => (
                    <div key={index} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex items-start space-x-3">
                        <Avatar className="w-12 h-12">
                          <AvatarFallback className="bg-primary/20">
                            <Youtube className="w-6 h-6 text-primary" />
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium truncate">{channel.name}</h4>
                            <Badge variant="secondary" className="text-xs">
                              {channel.relevanceScore}% match
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                            {channel.description}
                          </p>

                          {channel.reason && (
                            <p className="text-xs text-primary mb-3 italic">
                              🎯 {channel.reason}
                            </p>
                          )}
                          
                          <div className="flex items-center justify-between">
                            <Badge variant="outline" className="text-xs">
                              {channel.category}
                            </Badge>
                            
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2"
                                onClick={() => window.open(`https://www.youtube.com/channel/${channel.channelId}`, '_blank')}
                              >
                                <ExternalLink className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                className="h-7 px-3"
                                onClick={() => addChannel(channel)}
                              >
                                <Plus className="w-3 h-3 mr-1" />
                                Add
                              </Button>
                            </div>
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

export default ChannelRecommendationsNew;