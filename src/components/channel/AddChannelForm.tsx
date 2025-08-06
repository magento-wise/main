import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Youtube, CheckCircle, XCircle, HelpCircle, Clock, History } from 'lucide-react';
import ChannelHelp from './ChannelHelp';
import { validateChannelId } from './ChannelValidation';
import { useChannelAvatarExtraction } from '@/hooks/useChannelAvatarExtraction';
import { useAuth } from '@/hooks/useAuth';
import { Checkbox } from '@/components/ui/checkbox';
interface AddChannelFormProps {
  customerId: string;
  onChannelAdded: () => void;
  hasExistingChannels?: boolean;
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
const AddChannelForm: React.FC<AddChannelFormProps> = ({
  customerId,
  onChannelAdded,
  hasExistingChannels = false
}) => {
  const { user } = useAuth();
  const [channelId, setChannelId] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastValidationResult, setLastValidationResult] = useState<ChannelValidationResult | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [processHistoricalData, setProcessHistoricalData] = useState(false);
  const {
    extractChannelAvatar
  } = useChannelAvatarExtraction();

  // Check if current user is debug user for historical processing feature
  const isDebugUser = user?.email === 'yacov@ygl.co.il';
  const validateChannelWithBackend = async (channelId: string): Promise<ChannelValidationResult> => {
    console.log('🔍 Starting backend validation for channel:', channelId);
    try {
      // Get current user to pass to edge function
      const { data: { user } } = await supabase.auth.getUser();
      
      const {
        data,
        error
      } = await supabase.functions.invoke('validate-youtube-channel', {
        body: {
          channelId,
          userId: user?.id
        }
      });
      if (error) {
        console.error('Backend validation error:', error);

        // Provide more specific error messages based on the error type
        if (error.message?.includes('quota exceeded')) {
          throw new Error('YouTube API quota exceeded. Please check that you have added your YouTube API key in AI Tools settings, then try again.');
        } else if (error.message?.includes('invalid API key')) {
          throw new Error('YouTube API configuration error. Please check your YouTube API key in AI Tools settings.');
        } else if (error.message?.includes('Edge Function returned a non-2xx status code')) {
          throw new Error('Channel validation service is temporarily unavailable. Please ensure you have added your YouTube API key in AI Tools settings and try again.');
        } else if (error.message?.includes('No API key available')) {
          throw new Error('Please add your YouTube API key in AI Tools settings before adding channels.');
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
    const patterns = [/youtube\.com\/channel\/([a-zA-Z0-9_-]+)/, /youtube\.com\/c\/([a-zA-Z0-9_-]+)/, /youtube\.com\/user\/([a-zA-Z0-9_-]+)/, /youtube\.com\/@([a-zA-Z0-9_-]+)/];
    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) return match[1];
    }
    return input; // Return as is if no pattern matches
  };
  const handleChannelIdChange = (value: string) => {
    setChannelId(value);
    // Clear previous validation result when input changes
    setLastValidationResult(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelId.trim()) {
      toast({
        title: "Channel ID or URL Required",
        description: "Please enter a YouTube channel ID or URL",
        variant: "destructive"
      });
      return;
    }
    setLoading(true);
    try {
      // Extract channel ID from URL if needed
      const extractedChannelId = extractChannelIdFromUrl(channelId.trim());

      // Basic input validation - just check if we have something to work with
      if (!extractedChannelId || extractedChannelId.length < 3) {
        toast({
          title: "Invalid Input",
          description: "Please enter a valid YouTube channel URL or ID. Example: https://youtube.com/@channelname",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      // Step 1: Validate channel with backend
      const validationResult = await validateChannelWithBackend(extractedChannelId);
      setLastValidationResult(validationResult);
      if (!validationResult.valid) {
        toast({
          title: "Channel Validation Failed",
          description: validationResult.error || "Channel could not be validated. Please check the URL and try again.",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      // Step 2: Check if channel already exists
      const {
        data: existingChannel,
        error: checkError
              } = await supabase.from('youtube_channels').select('id, channel_name').eq('user_id', customerId).eq('channel_id', extractedChannelId).single();
      if (checkError && checkError.code !== 'PGRST116') {
        throw checkError;
      }
      if (existingChannel) {
        toast({
          title: "Channel Already Added",
          description: `This channel (${existingChannel.channel_name}) has already been added to your account`,
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      // Step 2.5: Check plan limits before adding channel
      const { data: customerLimitData } = await supabase
        .from('customers')
        .select('plan_id')
        .eq('user_id', customerId)
        .single();

      if (customerLimitData?.plan_id) {
        // Get current channel count
        const { count: currentChannels } = await supabase
          .from('youtube_channels')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', customerId);

        // Get plan limits
        const { data: planData } = await supabase
          .from('billing_plans')
          .select('max_channels')
          .eq('id', customerLimitData.plan_id)
          .single();

        console.log('🔍 Limit Check Debug:', {
          currentChannels,
          maxChannels: planData?.max_channels,
          planId: customerLimitData.plan_id,
          customerId
        });

        if (planData && currentChannels && currentChannels >= planData.max_channels) {
          console.log('🚨 LIMIT EXCEEDED - Blocking channel addition');
          toast({
            title: "Channel Limit Exceeded",
            description: `You have reached your plan limit of ${planData.max_channels} channels. Please upgrade your plan to add more channels.`,
            variant: "destructive"
          });
          setLoading(false);
          return;
        } else {
          console.log('✅ Limit check passed - allowing channel addition');
        }
      }

      // Step 3: Add channel to database
      const channelData = validationResult.channelData!;
      const channelUrl = `https://www.youtube.com/channel/${extractedChannelId}`;
      
      // Get customer data and plan scan frequency
      const { data: customerPlanData } = await supabase
        .from('customers')
        .select('plan_id')
        .eq('user_id', customerId)
        .single();

      let scanFrequencyMinutes = 720; // Default: 12 hours
      if (customerPlanData?.plan_id) {
        const { data: billingPlan } = await supabase
          .from('billing_plans')
          .select('scan_frequency_minutes')
          .eq('id', customerPlanData.plan_id)
          .single();
        
        if (billingPlan) {
          scanFrequencyMinutes = billingPlan.scan_frequency_minutes;
        }
      }

      // Prepare channel metadata for historical processing
      const channelMetadata = {
        historical_processing: processHistoricalData ? {
          requested: true,
          requested_at: new Date().toISOString(),
          requested_by: user?.email,
          status: 'pending',
          target_months: 3,
          processed_videos: 0,
          total_videos: 0
        } : null
      };

      // Calculate next scan time based on user's plan frequency
      const nextScanAt = new Date(Date.now() + (scanFrequencyMinutes * 60 * 1000));

      const {
        error
      } = await supabase.from('youtube_channels').insert({
        user_id: customerId,
        channel_url: channelUrl,
        channel_id: extractedChannelId,
        channel_name: channelData.title,
        subscriber_count: channelData.subscriberCount,
        active_status: true,
        articles_generated: 0,
        next_scan_at: nextScanAt.toISOString(),
        scan_frequency_minutes: scanFrequencyMinutes,
        is_scanning: false,
        metadata: channelMetadata
      });
      if (error) throw error;

      // Step 4: Extract channel avatar (background operation)
      try {
        await extractChannelAvatar(extractedChannelId, customerId);
      } catch (avatarError) {
        console.error('Avatar extraction failed:', avatarError);
        // Don't fail the entire operation if avatar extraction fails
      }

      // Step 4.5: Trigger historical processing if requested (background operation)
      if (processHistoricalData && isDebugUser) {
        try {
          console.log('🔍 DEBUG USER - Triggering historical processing for channel:', extractedChannelId);
          
          // Trigger historical processing in background
          const { error: historicalError } = await supabase.functions.invoke('process-historical-videos', {
            body: {
              channel_id: extractedChannelId,
              user_id: user?.id,
              time_range_days: 90, // 3 months
              channel_name: channelData?.title || 'Unknown Channel',
              debugMode: true
            }
          });

          if (historicalError) {
            console.error('Historical processing trigger failed:', historicalError);
            // Don't fail the channel addition if historical processing fails
          } else {
            console.log('✅ Historical processing triggered successfully');
          }
        } catch (historicalError) {
          console.error('Historical processing error:', historicalError);
          // Don't fail the channel addition if historical processing fails
        }
      }

      // Step 5: Success!
      toast({
        title: "Channel Added Successfully!",
        description: `${channelData.title} has been added to your content sources`
      });

      // Reset form
      setChannelId('');
      setLastValidationResult(null);
      setIsModalOpen(false); // Close modal on success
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
  const hasValidInput = channelId.trim().length > 0;

  // Create the form content that can be reused in both inline and modal versions
  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="channel-id" className="text-white text-lg lg:text-xl font-medium">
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
                  <h4 className="font-medium text-gray-900">How to find YouTube Channel URLs</h4>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p><strong>Supported formats:</strong></p>
                    <ul className="list-disc list-inside space-y-1 pl-2">
                      <li>https://youtube.com/@channelname</li>
                      <li>https://youtube.com/channel/UCxxxxxxxxxx</li>
                      <li>https://youtube.com/c/channelname</li>
                      <li>https://youtube.com/user/username</li>
                      <li>Direct Channel ID: UCxxxxxxxxxx</li>
                    </ul>
                    <p className="text-xs text-gray-500 mt-2">
                      Simply paste any YouTube channel URL and we'll extract the channel information automatically.
                    </p>
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        
        <div className="flex gap-3">
          <div className="flex-1 space-y-3">
            <Input 
              id="channel-id" 
              type="text" 
              placeholder="https://youtube.com/@channelname or UCxxxxxxxxxxxxxxxxxx" 
              value={channelId} 
              onChange={e => handleChannelIdChange(e.target.value)} 
              className="bg-white/10 border-white/20 text-white placeholder-gray-400 h-12 text-lg" 
              disabled={loading} 
            />
            
            {/* Last validation result display */}
            {lastValidationResult && (
              <div className={`flex items-start space-x-2 p-3 rounded-lg border ${
                lastValidationResult.valid 
                  ? 'bg-green-500/10 border-green-500/20 text-green-400' 
                  : 'bg-red-500/10 border-red-500/20 text-red-400'
              }`}>
                {lastValidationResult.valid ? (
                  <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {lastValidationResult.valid ? 'Channel Validated' : 'Validation Failed'}
                  </p>
                  {lastValidationResult.valid && lastValidationResult.channelData ? (
                    <div className="text-xs mt-1 space-y-1">
                      <p><strong>Channel:</strong> {lastValidationResult.channelData.title}</p>
                      <p><strong>Subscribers:</strong> {lastValidationResult.channelData.subscriberCount.toLocaleString()}</p>
                      <p><strong>Videos:</strong> {lastValidationResult.channelData.videoCount.toLocaleString()}</p>
                    </div>
                  ) : (
                    <p className="text-xs mt-1">{lastValidationResult.error || lastValidationResult.message}</p>
                  )}
                </div>
              </div>
            )}
          </div>
          
          {/* Historical Processing Toggle - Only for debug user */}
          {isDebugUser && lastValidationResult?.valid && (
            <div className="flex items-center space-x-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <Checkbox
                id="historical-processing"
                checked={processHistoricalData}
                onCheckedChange={(checked) => setProcessHistoricalData(checked as boolean)}
                className="border-blue-400 data-[state=checked]:bg-blue-500"
              />
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-blue-400" />
                <Label htmlFor="historical-processing" className="text-sm text-blue-300 cursor-pointer">
                  Process last 3 months of content?
                </Label>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-auto p-1 text-blue-400 hover:text-blue-300">
                      <HelpCircle className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="w-80 bg-white border border-gray-200 shadow-lg">
                    <div className="space-y-3">
                      <h4 className="font-medium text-gray-900">Historical Content Processing</h4>
                      <div className="space-y-2 text-sm text-gray-600">
                        <p>When enabled, the system will:</p>
                        <ul className="list-disc list-inside space-y-1 pl-2">
                          <li>Scan videos uploaded in the past 3 months</li>
                          <li>Create article suggestions for historical content</li>
                          <li>Respect your monthly article credit limits</li>
                          <li>Process content in the background</li>
                        </ul>
                        <p className="text-xs text-gray-500 mt-2">
                          This feature is currently in development and only available to debug users.
                        </p>
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
          
          <Button 
            type="submit" 
            disabled={!hasValidInput || loading} 
            className="bg-gradient-to-r from-red-400 to-red-500 hover:from-red-500 hover:to-red-600 px-8 py-3 h-12 min-w-[140px] text-white text-lg font-medium"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Youtube className="w-5 h-5 mr-2" />
                Add Channel
              </>
            )}
          </Button>
        </div>
        
        <div className="space-y-2">
          <p className="text-sm lg:text-base text-gray-400">
            You can enter a Channel ID (24 characters starting with "UC") or any YouTube channel URL like @channelname or /channel/UC...
          </p>
          <p className="text-sm lg:text-base text-green-400">
            ✓ Click "Add Channel" and we'll automatically validate and add it for you
          </p>
          <div className="flex items-center justify-center mt-2">
            <ChannelHelp />
          </div>
        </div>
      </div>
    </form>
  );

  // If user has existing channels, show compact button with modal
  if (hasExistingChannels) {
    return (
      <div className="animate-fade-in">
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button 
              className="bg-gradient-to-r from-red-400 to-red-500 hover:from-red-500 hover:to-red-600 text-white text-lg font-medium px-8 py-4 h-14 w-full md:w-auto hover-scale"
            >
              <Plus className="w-6 h-6 mr-3" />
              Add New Channel
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-white/10 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-white text-2xl lg:text-3xl flex items-center">
                <Plus className="w-6 h-6 lg:w-7 lg:h-7 mr-3" />
                Add YouTube Channel
              </DialogTitle>
              <DialogDescription className="text-gray-300 text-lg">
                Enter a YouTube channel URL or ID. The channel will be automatically validated and added to your content sources.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6 mt-6">
              {formContent}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // For new users (no existing channels), show the full inline form
  return (
    <div className="animate-fade-in">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white text-2xl lg:text-3xl flex items-center">
            <Plus className="w-6 h-6 lg:w-7 lg:h-7 mr-3" />
            Add Your First YouTube Channel
          </CardTitle>
          <CardDescription className="text-gray-300 text-lg lg:text-xl">
            Get started by adding your first YouTube channel. We'll automatically monitor it for new content and generate articles for you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {formContent}
        </CardContent>
      </Card>
    </div>
  );
};

export default AddChannelForm;