
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Youtube, CheckCircle, XCircle, HelpCircle } from 'lucide-react';
import ChannelHelp from './ChannelHelp';
import ChannelValidation, { validateChannelId } from './ChannelValidation';
import { useChannelAvatarExtraction } from '@/hooks/useChannelAvatarExtraction';

interface AddChannelFormProps {
  customerId: string;
  onChannelAdded: () => void;
}

interface ChannelValidationResult {
  success: boolean;
  valid: boolean;
  channelData?: {
    channelId: string;
    title: string;
    description: string;
    subscriberCount: number;
    viewCount: number;
    videoCount: number;
    thumbnailUrl: string;
    publishedAt: string;
  };
  error?: string;
  message: string;
}

const AddChannelForm: React.FC<AddChannelFormProps> = ({ customerId, onChannelAdded }) => {
  const [channelId, setChannelId] = useState('');
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [validationResult, setValidationResult] = useState<ChannelValidationResult | null>(null);
  const { extractChannelAvatar } = useChannelAvatarExtraction();

  const validateChannelWithBackend = async (channelId: string): Promise<ChannelValidationResult> => {
    console.log('🔍 Starting backend validation for channel:', channelId);
    
    try {
      const { data, error } = await supabase.functions.invoke('validate-youtube-channel', {
        body: { channelId }
      });

      if (error) {
        console.error('Backend validation error:', error);
        
        // Provide more specific error messages based on the error type
        if (error.message?.includes('quota exceeded')) {
          throw new Error('YouTube API quota exceeded. Please try again later or contact support.');
        } else if (error.message?.includes('invalid API key')) {
          throw new Error('YouTube API configuration error. Please contact support.');
        } else if (error.message?.includes('Edge Function returned a non-2xx status code')) {
          throw new Error('Channel validation service is temporarily unavailable. Please try again in a few minutes.');
        } else {
          throw new Error(error.message || 'Failed to validate channel');
        }
      }

      return data as ChannelValidationResult;
    } catch (error: any) {
      console.error('Validation request failed:', error);
      
      // Handle network errors or other issues
      if (error.name === 'TypeError' && error.message?.includes('fetch')) {
        throw new Error('Network error. Please check your connection and try again.');
      }
      
      throw error; // Re-throw the error to be handled by the calling function
    }
  };

  const extractChannelIdFromUrl = (input: string): string => {
    // If it's already a channel ID, return as is
    if (input.match(/^UC[a-zA-Z0-9_-]{22}$/)) {
      return input;
    }

    // Handle various YouTube URL formats
    const patterns = [
      /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/@([a-zA-Z0-9_-]+)/,
    ];

    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) return match[1];
    }

    return input; // Return as is if no pattern matches
  };

  const handleChannelIdChange = (value: string) => {
    setChannelId(value);
    setShowValidation(value.length > 0);
    setValidationResult(null);
  };

  const handleValidateChannel = async () => {
    if (!channelId.trim()) {
      toast({
        title: "Channel ID or URL Required",
        description: "Please enter a YouTube channel ID or URL",
        variant: "destructive"
      });
      return;
    }

    setValidating(true);

    try {
      // Extract channel ID from URL if needed
      const extractedChannelId = extractChannelIdFromUrl(channelId.trim());
      
      // Client-side format validation for the extracted channel ID
      const formatValidation = validateChannelId(extractedChannelId);
      if (!formatValidation.isValid) {
        toast({
          title: "Invalid Channel Format",
          description: formatValidation.error,
          variant: "destructive"
        });
        setValidating(false);
        return;
      }

      const result = await validateChannelWithBackend(extractedChannelId);
      setValidationResult(result);

      if (result.valid) {
        toast({
          title: "Channel Validated",
          description: `Channel "${result.channelData?.title}" is valid and accessible`,
        });
      } else {
        toast({
          title: "Channel Validation Failed",
          description: result.error || "Channel could not be validated",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('Validation error:', error);
      setValidationResult({
        success: false,
        valid: false,
        error: error.message,
        message: 'Validation failed'
      });
      
      toast({
        title: "Validation Error",
        description: error.message || "Failed to validate channel",
        variant: "destructive"
      });
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Ensure channel has been validated first
    if (!validationResult || !validationResult.valid) {
      toast({
        title: "Channel Not Validated",
        description: "Please validate the channel first before adding it",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Extract channel ID from URL if needed
      const extractedChannelId = extractChannelIdFromUrl(channelId.trim());

      // Check if channel already exists
      const { data: existingChannel, error: checkError } = await supabase
        .from('youtube_channels')
        .select('id, channel_name')
        .eq('customer_id', customerId)
        .eq('channel_id', extractedChannelId)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        throw checkError;
      }

      if (existingChannel) {
        toast({
          title: "Channel Already Added",
          description: `This channel (${existingChannel.channel_name}) has already been added to your account`,
          variant: "destructive"
        });
        return;
      }

      // Use validated channel data
      const channelData = validationResult.channelData!;
      const channelUrl = `https://www.youtube.com/channel/${extractedChannelId}`;

      // Add channel to database
      const { error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customerId,
          channel_url: channelUrl,
          channel_id: extractedChannelId,
          channel_name: channelData.title,
          subscriber_count: channelData.subscriberCount,
          active_status: true,
          articles_generated: 0
        });

      if (error) throw error;

      // Extract channel avatar after successful insertion
      try {
        await extractChannelAvatar(extractedChannelId, customerId);
      } catch (avatarError) {
        console.error('Avatar extraction failed:', avatarError);
        // Don't fail the entire operation if avatar extraction fails
      }

      toast({
        title: "Channel Added Successfully",
        description: `${channelData.title} has been added to your content sources`,
      });

      setChannelId('');
      setShowValidation(false);
      setValidationResult(null);
      onChannelAdded();

    } catch (error: any) {
      console.error('Error adding channel:', error);
      
      let errorMessage = 'Failed to add channel';
      if (error.message?.includes('duplicate key')) {
        errorMessage = 'This channel has already been added';
      } else if (error.message?.includes('network')) {
        errorMessage = 'Network error. Please check your connection and try again';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: "Error Adding Channel",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const validation = channelId ? validateChannelId(extractChannelIdFromUrl(channelId)) : { isValid: false };
  const canSubmit = validationResult?.valid && !loading && !validating;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Plus className="w-5 h-5 mr-2" />
          Add YouTube Channel
        </CardTitle>
        <CardDescription className="text-gray-300">
          Add a YouTube channel by entering its Channel ID or URL. The channel will be validated before being added to ensure it's genuine and accessible.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="channel-id" className="text-white">
                YouTube Channel ID or URL
              </Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-auto p-1 text-gray-400 hover:text-white">
                      <HelpCircle className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="w-80 bg-white border border-gray-200 shadow-lg">
                    <div className="space-y-3">
                      <h4 className="font-medium text-gray-900">How to find your YouTube Channel ID</h4>
                      <div className="space-y-2 text-sm text-gray-600">
                        <p><strong>Method 1:</strong> From your YouTube channel page:</p>
                        <ol className="list-decimal list-inside space-y-1 pl-2">
                          <li>Go to your YouTube channel</li>
                          <li>Click on your channel name/avatar</li>
                          <li>Look for "154K subscribers" and "306 videos" info</li>
                          <li>Click "Share channel" or the share button</li>
                          <li>Select "Copy channel ID" from the menu</li>
                        </ol>
                        <p className="mt-2"><strong>Method 2:</strong> From channel URL:</p>
                        <p>If your URL is youtube.com/channel/UCxxxxxxx, the Channel ID is the part after "/channel/"</p>
                        <p className="text-xs text-gray-500 mt-2">
                          Channel IDs start with "UC" and are exactly 24 characters long
                        </p>
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 space-y-2">
                <Input
                  id="channel-id"
                  type="text"
                  placeholder="https://www.youtube.com/@channelname or UCxxxxxxxxxxxxxxxxxx"
                  value={channelId}
                  onChange={(e) => handleChannelIdChange(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                  disabled={loading || validating}
                />
                <ChannelValidation channelId={channelId} showValidation={showValidation} />
                
                {/* Validation Result Display */}
                {validationResult && (
                  <div className={`flex items-start space-x-2 p-3 rounded-lg border ${
                    validationResult.valid
                      ? 'bg-green-500/10 border-green-500/20 text-green-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}>
                    {validationResult.valid ? (
                      <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {validationResult.valid ? 'Channel Validated' : 'Validation Failed'}
                      </p>
                      {validationResult.valid && validationResult.channelData ? (
                        <div className="text-xs mt-1 space-y-1">
                          <p><strong>Channel:</strong> {validationResult.channelData.title}</p>
                          <p><strong>Subscribers:</strong> {validationResult.channelData.subscriberCount.toLocaleString()}</p>
                          <p><strong>Videos:</strong> {validationResult.channelData.videoCount.toLocaleString()}</p>
                        </div>
                      ) : (
                        <p className="text-xs mt-1">{validationResult.error || validationResult.message}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  onClick={handleValidateChannel}
                  disabled={validating || !validation.isValid}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4"
                >
                  {validating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Validate'
                  )}
                </Button>
                
                <Button 
                  type="submit" 
                  disabled={!canSubmit}
                  className="bg-red-600 hover:bg-red-700 text-white px-4"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Youtube className="w-4 h-4 mr-2" />
                      Add
                    </>
                  )}
                </Button>
              </div>
            </div>
            <p className="text-xs text-gray-400">
              You can enter a Channel ID (24 characters starting with "UC") or any YouTube channel URL like @channelname or /channel/UC...
            </p>
            {!validationResult?.valid && (
              <p className="text-xs text-yellow-400">
                ⚠️ You must validate the channel first before adding it to ensure it's genuine and accessible.
              </p>
            )}
          </div>
        </form>

        <ChannelHelp />
      </CardContent>
    </Card>
  );
};

export default AddChannelForm;
