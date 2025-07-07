import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import YouTubeChannelExtractor, { 
  ChannelExtractionData, 
  BatchExtractionResult 
} from '@/services/YouTubeChannelExtractor';

export function useYouTubeChannelExtractor() {
  const [extracting, setExtracting] = useState(false);
  const [batchProcessing, setBatchProcessing] = useState(false);

  const extractChannelData = async (channelUrl: string): Promise<ChannelExtractionData | null> => {
    if (extracting) return null;

    setExtracting(true);
    
    try {
      const data = await YouTubeChannelExtractor.extractChannelData(channelUrl);
      
      toast({
        title: "Channel data extracted successfully",
        description: `Found: ${data.channelTitle} with ${data.subscriberCount.toLocaleString()} subscribers`,
      });
      
      return data;
    } catch (error: any) {
      console.error('Channel extraction error:', error);
      
      toast({
        title: "Failed to extract channel data",
        description: error.message || "Please check the YouTube URL and try again",
        variant: "destructive"
      });
      
      return null;
    } finally {
      setExtracting(false);
    }
  };

  const batchExtractAvatars = async (): Promise<BatchExtractionResult | null> => {
    if (batchProcessing) return null;

    setBatchProcessing(true);
    
    try {
      const result = await YouTubeChannelExtractor.batchExtractAvatars();
      
      const successCount = result.results.filter(r => r.success).length;
      const failCount = result.results.filter(r => !r.success).length;
      
      toast({
        title: "Batch avatar extraction completed",
        description: `✅ ${successCount} successful, ❌ ${failCount} failed`,
      });
      
      return result;
    } catch (error: any) {
      console.error('Batch extraction error:', error);
      
      toast({
        title: "Batch extraction failed",
        description: error.message || "Failed to process channels",
        variant: "destructive"
      });
      
      return null;
    } finally {
      setBatchProcessing(false);
    }
  };

  const updateChannelWithExtractedData = async (
    channelId: string, 
    extractedData: ChannelExtractionData
  ): Promise<boolean> => {
    try {
      await YouTubeChannelExtractor.updateChannelWithExtractedData(channelId, extractedData);
      
      toast({
        title: "Channel updated",
        description: "Channel information has been updated with extracted data",
      });
      
      return true;
    } catch (error: any) {
      console.error('Channel update error:', error);
      
      toast({
        title: "Failed to update channel",
        description: error.message || "Could not save channel data",
        variant: "destructive"
      });
      
      return false;
    }
  };

  return {
    extracting,
    batchProcessing,
    extractChannelData,
    batchExtractAvatars,
    updateChannelWithExtractedData
  };
}

export default useYouTubeChannelExtractor;