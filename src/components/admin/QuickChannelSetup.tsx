
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Youtube, Plus, Loader2 } from 'lucide-react';
import { convertToHandleUrl } from '@/utils/youtubeChannelUtils';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface QuickChannelSetupProps {
  userId: string;
  onChannelAdded?: () => void;
}

const QuickChannelSetup: React.FC<QuickChannelSetupProps> = ({ userId, onChannelAdded }) => {
  const { user } = useAuth();
  const [channelUrl, setChannelUrl] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const extractChannelId = (url: string): string | null => {
    // Handle various YouTube URL formats
    const patterns = [
      /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/@([a-zA-Z0-9_-]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }

    return null;
  };

  const handleAddChannel = async () => {
    if (!channelUrl.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a YouTube channel URL",
        variant: "destructive"
      });
      return;
    }

    setIsAdding(true);

    try {
      const channelId = extractChannelId(channelUrl);
      if (!channelId) {
        throw new Error('Invalid YouTube channel URL format');
      }

      // Generate a channel name from the URL for now
      const channelName = channelUrl.includes('@') 
        ? channelUrl.split('@')[1].split('/')[0] 
        : `Channel-${channelId.substring(0, 8)}`;

      // Get customer_id for this user first
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (customerError) {
        throw new Error('Failed to find customer record');
      }

      // Convert to modern @handle format
      const modernChannelUrl = await convertToHandleUrl(channelUrl.trim());
      
      const { data, error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customer.id,
          channel_url: modernChannelUrl,
          channel_id: channelId,
          channel_name: channelName,
          active_status: true,
          subscriber_count: 0,
          articles_generated: 0,
          monitoring_enabled: true,
          // Ensure first run fetches recent videos by not filtering by time
          last_checked_at: null,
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

      setChannelUrl('');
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
    }
  };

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
          <Label htmlFor="channel-url" className="text-white">YouTube Channel URL</Label>
          <Input
            id="channel-url"
            placeholder="https://www.youtube.com/@channelname or https://www.youtube.com/channel/UC..."
            value={channelUrl}
            onChange={(e) => setChannelUrl(e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          />
        </div>
        
        <Button
          onClick={handleAddChannel}
          disabled={isAdding || !channelUrl.trim()}
          className="w-full bg-red-600 hover:bg-red-700"
        >
          {isAdding ? (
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
            <li>• https://www.youtube.com/@channelname</li>
            <li>• https://www.youtube.com/channel/UC...</li>
            <li>• https://www.youtube.com/c/channelname</li>
            <li>• https://www.youtube.com/user/username</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickChannelSetup;
