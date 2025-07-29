
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Youtube, Plus, Loader2, AlertTriangle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useYouTubeProxy } from '@/hooks/useYouTubeProxy';

interface QuickChannelSetupProps {
  customerId: string;
  onChannelAdded?: () => void;
}

const QuickChannelSetup: React.FC<QuickChannelSetupProps> = ({ customerId, onChannelAdded }) => {
  const [channelInput, setChannelInput] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const { validateChannel: validateChannelWithProxy, isLoading, error } = useYouTubeProxy();

  const extractChannelId = (url: string): string | null => {
    // If it's already a channel ID (starts with UC and is 24 chars)
    if (url.startsWith('UC') && url.length === 24 && /^[a-zA-Z0-9_-]+$/.test(url)) {
      return url;
    }

    // Handle various YouTube URL formats
    const patterns = [
      // Channel ID format: https://www.youtube.com/channel/UC...
      /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
      // Custom URL format: https://www.youtube.com/@username
      /youtube\.com\/@([a-zA-Z0-9_-]+)/,
      // Legacy custom URL: https://www.youtube.com/c/username
      /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
      // Legacy user URL: https://www.youtube.com/user/username
      /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
      // Handle URLs with query parameters
      /youtube\.com\/channel\/([a-zA-Z0-9_-]+)(\?|$)/,
      /youtube\.com\/@([a-zA-Z0-9_-]+)(\?|$)/,
      /youtube\.com\/c\/([a-zA-Z0-9_-]+)(\?|$)/,
      /youtube\.com\/user\/([a-zA-Z0-9_-]+)(\?|$)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        const extracted = match[1];
        // If it's already a channel ID, return it
        if (extracted.startsWith('UC') && extracted.length === 24) {
          return extracted;
        }
        // Otherwise, we'll need to resolve it to a channel ID
        return extracted;
      }
    }

    return null;
  };

  const validateChannel = async (input: string): Promise<any> => {
    try {
      // Use proxy for validation
      const result = await validateChannelWithProxy(input);
      return result;
    } catch (error) {
      console.error('Validation error:', error);
      throw new Error('Failed to validate channel');
    }
  };

  const handleAddChannel = async () => {
    if (!channelInput.trim()) {
      toast({
        title: "Input Required",
        description: "Please enter a YouTube channel URL or ID",
        variant: "destructive"
      });
      return;
    }

    setIsAdding(true);
    setIsValidating(true);

    try {
      // Validate the channel first
      const validationResult = await validateChannel(channelInput.trim());
      
      if (!validationResult.success || !validationResult.valid) {
        throw new Error(validationResult.error || 'Channel validation failed');
      }

      const channelData = validationResult.channelData;
      const channelId = channelData.channelId;
      const channelName = channelData.title;

      // Add the channel to the database
      const { data, error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customerId,
          channel_url: channelInput.trim(),
          channel_id: channelId,
          channel_name: channelName,
          active_status: true,
          subscriber_count: channelData.subscriberCount || 0,
          view_count: channelData.viewCount || 0,
          video_count: channelData.videoCount || 0,
          avatar_url: channelData.thumbnailUrl || '',
          monitoring_enabled: true,
          min_views_threshold: 1000,
          processing_priority: 3
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      toast({
        title: "Channel Added Successfully! ✅",
        description: `Added ${channelName} to your active channels`,
      });

      setChannelInput('');
      if (onChannelAdded) {
        onChannelAdded();
      }

    } catch (error: any) {
      console.error('Error adding channel:', error);
      toast({
        title: "Failed to Add Channel",
        description: error.message || 'Unknown error occurred',
        variant: "destructive"
      });
    } finally {
      setIsAdding(false);
      setIsValidating(false);
    }
  };

  const getInputType = (input: string): 'url' | 'id' | 'invalid' => {
    if (input.startsWith('UC') && input.length === 24 && /^[a-zA-Z0-9_-]+$/.test(input)) {
      return 'id';
    }
    if (input.includes('youtube.com') || input.includes('youtu.be')) {
      return 'url';
    }
    return 'invalid';
  };

  const inputType = getInputType(channelInput);

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Youtube className="w-5 h-5 mr-2 text-red-500" />
          Quick Channel Setup
        </CardTitle>
        <CardDescription className="text-gray-300">
          Add a YouTube channel to start generating articles
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="channel-input" className="text-white">YouTube Channel URL or ID</Label>
          <Input
            id="channel-input"
            placeholder="https://www.youtube.com/@channelname or UC_x5XG1OV2P6uZZ5FSM9Ttw"
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          />
          {channelInput && inputType === 'invalid' && (
            <div className="flex items-center gap-2 text-yellow-400 text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>Please enter a valid YouTube URL or channel ID</span>
            </div>
          )}
        </div>
        
        <Button
          onClick={handleAddChannel}
          disabled={isAdding || !channelInput.trim() || inputType === 'invalid'}
          className="w-full bg-red-600 hover:bg-red-700"
        >
          {isValidating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Validating Channel...
            </>
          ) : isAdding ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Adding Channel...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4 mr-2" />
              Add Channel
            </>
          )}
        </Button>

        <div className="text-xs text-gray-400 space-y-1">
          <p>📝 Supported formats:</p>
          <ul className="ml-4 space-y-1">
            <li>• Channel ID: UC_x5XG1OV2P6uZZ5FSM9Ttw</li>
            <li>• Channel URL: https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw</li>
            <li>• Handle URL: https://www.youtube.com/@username</li>
            <li>• Custom URL: https://www.youtube.com/c/username</li>
            <li>• Legacy URL: https://www.youtube.com/user/username</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickChannelSetup;

