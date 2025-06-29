
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Youtube, Plus, Loader2, Globe } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface WebsiteRelatedChannel {
  channelId: string;
  channelName: string;
  subscriberCount: string;
  description: string;
  relevanceScore: number;
  category: string;
}

interface WebsiteRelatedChannelsProps {
  customerId: string;
  websiteAnalysisData?: any;
  onChannelAdd: (channelId: string, channelName: string) => Promise<void>;
}

const WebsiteRelatedChannels: React.FC<WebsiteRelatedChannelsProps> = ({
  customerId,
  websiteAnalysisData,
  onChannelAdd
}) => {
  const [suggestedChannels, setSuggestedChannels] = useState<WebsiteRelatedChannel[]>([]);
  const [loading, setLoading] = useState(false);
  const [addingChannels, setAddingChannels] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (websiteAnalysisData) {
      fetchWebsiteRelatedChannels();
    }
  }, [websiteAnalysisData, customerId]);

  const fetchWebsiteRelatedChannels = async () => {
    if (!websiteAnalysisData?.targetAudience && !websiteAnalysisData?.contentTopics) {
      return;
    }

    setLoading(true);
    try {
      // Call edge function to get channel suggestions based on website analysis
      const { data, error } = await supabase.functions.invoke('suggest-channels', {
        body: {
          customerId,
          targetAudience: websiteAnalysisData.targetAudience,
          contentTopics: websiteAnalysisData.contentTopics,
          industry: websiteAnalysisData.industry || 'business'
        }
      });

      if (error) throw error;

      if (data?.channels) {
        setSuggestedChannels(data.channels);
      }
    } catch (error: any) {
      console.error('Error fetching website-related channels:', error);
      toast({
        title: "Info",
        description: "Unable to fetch channel suggestions at this time. You can manually add channels instead.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddChannel = async (channel: WebsiteRelatedChannel) => {
    setAddingChannels(prev => new Set(prev.add(channel.channelId)));
    
    try {
      await onChannelAdd(channel.channelId, channel.channelName);
      
      // Remove the added channel from suggestions
      setSuggestedChannels(prev => 
        prev.filter(c => c.channelId !== channel.channelId)
      );
      
      toast({
        title: "Channel Added",
        description: `${channel.channelName} has been added to your content sources`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add channel",
        variant: "destructive"
      });
    } finally {
      setAddingChannels(prev => {
        const newSet = new Set(prev);
        newSet.delete(channel.channelId);
        return newSet;
      });
    }
  };

  if (!websiteAnalysisData?.targetAudience && !websiteAnalysisData?.contentTopics) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-8">
          <Globe className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-white text-lg font-medium mb-2">Website Analysis Required</h3>
          <p className="text-gray-300">
            Complete the AI-Powered Website Analysis in your strategy settings to see personalized channel suggestions
          </p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-blue-400 mx-auto mb-4" />
          <p className="text-gray-300">Finding channels relevant to your website...</p>
        </CardContent>
      </Card>
    );
  }

  if (suggestedChannels.length === 0) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-8">
          <Youtube className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-white text-lg font-medium mb-2">No Suggestions Found</h3>
          <p className="text-gray-300">
            We couldn't find channels matching your website content at this time. Try adding channels manually.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-2 flex items-center">
          <Globe className="w-6 h-6 mr-2 text-blue-400" />
          Channels Related to Your Website
        </h2>
        <p className="text-gray-300">
          Based on your website analysis, these channels align with your target audience and content topics
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suggestedChannels.map((channel) => (
          <Card key={channel.channelId} className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-white text-lg mb-2 flex items-center">
                    <Youtube className="w-5 h-5 mr-2 text-red-500" />
                    {channel.channelName}
                  </CardTitle>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {channel.subscriberCount} subscribers
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className="text-xs border-blue-400/30 text-blue-400"
                    >
                      {Math.round(channel.relevanceScore * 100)}% match
                    </Badge>
                  </div>
                  <Badge variant="outline" className="text-xs mb-3">
                    {channel.category}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300 text-sm line-clamp-3">
                {channel.description}
              </p>
              
              <Button 
                onClick={() => handleAddChannel(channel)}
                disabled={addingChannels.has(channel.channelId)}
                className="w-full bg-blue-500/20 border border-blue-400/30 text-blue-400 hover:bg-blue-500/30"
              >
                {addingChannels.has(channel.channelId) ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Channel
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default WebsiteRelatedChannels;
