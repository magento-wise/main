import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ChannelAvatarExtractionResult {
  success: boolean;
  channelData?: {
    id: string;
    title: string;
    description: string;
    avatarUrl: string;
    subscriberCount: number;
    videoCount: number;
  };
  error?: string;
}

export const useChannelAvatarExtraction = () => {
  const [isExtracting, setIsExtracting] = useState(false);

  const extractChannelAvatar = async (channelId: string, customerId: string): Promise<ChannelAvatarExtractionResult> => {
    setIsExtracting(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('extract-channel-avatar', {
        body: { channelId, customerId }
      });

      if (error) {
        console.error('Avatar extraction error:', error);
        return { success: false, error: error.message };
      }

      return { success: true, channelData: data.channelData };
    } catch (error: any) {
      console.error('Avatar extraction error:', error);
      return { success: false, error: error.message };
    } finally {
      setIsExtracting(false);
    }
  };

  const batchExtractAvatars = async (channels: Array<{ id: string; channel_id: string; customer_id: string }>) => {
    setIsExtracting(true);
    let successCount = 0;
    let errorCount = 0;

    for (const channel of channels) {
      try {
        const result = await extractChannelAvatar(channel.channel_id, channel.customer_id);
        if (result.success) {
          successCount++;
        } else {
          errorCount++;
        }
        
        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        errorCount++;
        console.error(`Error extracting avatar for channel ${channel.channel_id}:`, error);
      }
    }

    setIsExtracting(false);

    toast({
      title: "Batch Avatar Extraction Complete",
      description: `Successfully extracted ${successCount} avatars. ${errorCount} failed.`,
      variant: errorCount > 0 ? "default" : "default"
    });

    return { successCount, errorCount };
  };

  return {
    extractChannelAvatar,
    batchExtractAvatars,
    isExtracting
  };
};