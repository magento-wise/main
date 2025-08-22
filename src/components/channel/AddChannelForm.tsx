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
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { Checkbox } from '@/components/ui/checkbox';
import { convertChannelIdToHandleUrl } from '@/utils/youtubeChannelUtils';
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
  const {
    user
  } = useAuth();
  const [channelId, setChannelId] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastValidationResult, setLastValidationResult] = useState<ChannelValidationResult | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [processHistoricalData, setProcessHistoricalData] = useState(false);
  const [channelAddedSuccess, setChannelAddedSuccess] = useState(false);
  const [addedChannelData, setAddedChannelData] = useState<any>(null);
  const {
    extractChannelAvatar
  } = useChannelAvatarExtraction();

  // Get customer data for plan-based access control
  const { data: customerData } = useCustomerData(user, false);
  
  // Check if user has access to historical processing based on plan
  const hasHistoricalProcessingAccess = customerData?.plan === 'premium' || user?.email === 'yacov@ygl.co.il';
  
  // Get plan-specific limitations
  const getHistoricalProcessingLimits = () => {
    switch (customerData?.plan) {
      case 'premium':
        return { timeRangeDays: 90, maxVideos: 50, description: 'Process last 3 months (up to 50 videos)' };
      case 'free':
        return { timeRangeDays: 30, maxVideos: 10, description: 'Process last month (up to 10 videos)' };
      default:
        return { timeRangeDays: 30, maxVideos: 10, description: 'Process last month (up to 10 videos)' };
    }
  };
  
  const historicalLimits = getHistoricalProcessingLimits();
  const validateChannelWithBackend = async (channelId: string): Promise<ChannelValidationResult> => {
    console.log('🔍 Starting backend validation for channel:', channelId);
    try {
      // Get current user to pass to edge function
      const {
        data: {
          user
        }
      } = await supabase.auth.getUser();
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

      // Check if channel already exists for this user
      const {
        data: existingChannel
      } = await supabase.from('youtube_channels').select('id, channel_name').eq('user_id', user?.id).eq('channel_id', extractedChannelId).single();
      if (existingChannel) {
        throw new Error(`Channel "${existingChannel.channel_name}" is already added to your account.`);
      }

      // Check if user has reached their channel limit
      const {
        data: userChannels,
        error: channelsError
      } = await supabase.from('youtube_channels').select('id').eq('user_id', user?.id);
      if (channelsError) {
        throw new Error('Failed to check existing channels');
      }

      // Get user's channel limit from their billing plan using the proper system
      const {
        data: userLimits,
        error: limitsError
      } = await supabase.rpc('get_user_effective_limits', {
        p_user_id: user?.id
      });
      if (limitsError) {
        console.error('Error fetching user limits:', limitsError);
        throw new Error('Failed to check user plan limits');
      }
      const channelLimit = userLimits?.[0]?.max_channels || 5;
      if (userChannels && userChannels.length >= channelLimit) {
        throw new Error(`You have reached your limit of ${channelLimit} YouTube channels. Please remove a channel before adding a new one.`);
      }

      // Convert channel ID to modern @handle format
      const modernChannelUrl = await convertChannelIdToHandleUrl(extractedChannelId);
      
      // Insert the new channel
      const {
        data: newChannel,
        error: insertError
      } = await supabase.from('youtube_channels').insert({
        channel_id: extractedChannelId,
        channel_name: validationResult.channelData!.title,
        channel_url: modernChannelUrl,
        subscriber_count: validationResult.channelData!.subscriberCount,
        video_count: validationResult.channelData!.videoCount,
        avatar_url: validationResult.channelData!.thumbnailUrl,
        active_status: true,
        user_id: user?.id,
        customer_id: customerId, // Add customer_id
        created_at: new Date().toISOString()
      }).select().single();
      if (insertError) {
        throw new Error(`Failed to add channel: ${insertError.message}`);
      }
      console.log('✅ Channel added successfully:', newChannel);

      // Step 4.1: Get real video count for the channel
      try {
        console.log('🔍 Getting real video count for new channel...');
        const { data: videoCountData, error: videoCountError } = await supabase.functions.invoke('count-channel-videos', {
          body: {
            channel_id: extractedChannelId,
            channel_name: validationResult.channelData!.title,
            user_id: user?.id,
            time_range_days: 30 // Default to last 30 days
          }
        });

        if (!videoCountError && videoCountData?.success) {
          console.log('✅ Real video count obtained for new channel:', videoCountData.data);
          
          // Update the channel with the real video count data
          await supabase
            .from('youtube_channels')
            .update({ 
              metadata: {
                video_count_data: {
                  ...videoCountData.data,
                  last_updated: new Date().toISOString(),
                  source: 'youtube_api'
                }
              }
            } as any)
            .eq('channel_id', extractedChannelId)
            .eq('user_id', user?.id);
            
          console.log('✅ Channel metadata updated with real video count');
        } else {
          console.log('⚠️ Real video count failed for new channel:', videoCountError);
        }
      } catch (error) {
        console.log('⚠️ Real video count failed for new channel:', error);
        // Don't fail the channel addition if video counting fails
      }

      // Extract channel avatar if user has the feature enabled
      if (processHistoricalData) {
        await extractChannelAvatar(extractedChannelId, customerId);
      }

      // Step 4.5: Trigger historical processing if requested (background operation)
      if (processHistoricalData && hasHistoricalProcessingAccess) {
        try {
          console.log('🔍 Triggering historical processing for channel:', extractedChannelId);

          // Trigger historical processing in background
          const {
            error: historicalError
          } = await supabase.functions.invoke('process-historical-videos', {
            body: {
              channel_id: extractedChannelId,
              user_id: user?.id,
              time_range_days: historicalLimits.timeRangeDays,
              channel_name: validationResult.channelData?.title || 'Unknown Channel',
              max_videos_per_batch: historicalLimits.maxVideos,
              debugMode: false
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
      // Set success state and keep modal open to show historical processing option
      setAddedChannelData(validationResult.channelData);
      setChannelAddedSuccess(true);
      setChannelId('');
      setLastValidationResult(null);
      // Don't close modal immediately - let user see historical processing option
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
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setChannelAddedSuccess(false);
    setAddedChannelData(null);
    setProcessHistoricalData(false);
  };
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      // Only reset state when closing
      handleCloseModal();
    } else {
      // When opening, just set the modal open
      setIsModalOpen(true);
    }
  };

  // Create the form content that can be reused in both inline and modal versions
  const formContent = <form onSubmit={handleSubmit} className="space-y-6">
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
            <Input id="channel-id" type="text" placeholder="https://youtube.com/@channelname or UCxxxxxxxxxxxxxxxxxx" value={channelId} onChange={e => handleChannelIdChange(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder-gray-400 h-12 text-lg" disabled={loading} />
            
            {/* Last validation result display */}
            {lastValidationResult && <div className={`flex items-start space-x-2 p-3 rounded-lg border ${lastValidationResult.valid ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                {lastValidationResult.valid ? <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {lastValidationResult.valid ? 'Channel Validated' : 'Validation Failed'}
                  </p>
                  {lastValidationResult.valid && lastValidationResult.channelData ? <div className="text-xs mt-1 space-y-1">
                      <p><strong>Channel:</strong> {lastValidationResult.channelData.title}</p>
                      <p><strong>Subscribers:</strong> {lastValidationResult.channelData.subscriberCount.toLocaleString()}</p>
                      <p><strong>Videos:</strong> {lastValidationResult.channelData.videoCount.toLocaleString()}</p>
                    </div> : <p className="text-xs mt-1">{lastValidationResult.error || lastValidationResult.message}</p>}
                </div>
              </div>}
          </div>
          
          {/* Historical Processing Toggle - Only for debug user (moved to success state) */}
          {/* This is now handled in the success state after channel addition */}
          
          <Button type="submit" disabled={!hasValidInput || loading} className="bg-gradient-to-r from-red-400 to-red-500 hover:from-red-500 hover:to-red-600 px-8 py-3 h-12 min-w-[140px] text-white text-lg font-medium">
            {loading ? <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Adding...
              </> : <>
                <Youtube className="w-5 h-5 mr-2" />
                Add Channel
              </>}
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
    </form>;

  // If user has existing channels, show compact button with modal
  if (hasExistingChannels) {
    return <div className="animate-fade-in">
        <Dialog open={isModalOpen} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-red-400 to-red-500 hover:from-red-500 hover:to-red-600 text-white text-lg font-medium px-8 py-4 h-14 w-full md:w-auto hover-scale">
              <Plus className="w-6 h-6 mr-3" />
              Add New Channel
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-white/10 max-w-2xl">
            <DialogHeader>
              
              
            </DialogHeader>
            
            <div className="space-y-6 mt-6">
              {channelAddedSuccess ? <div className="space-y-6">
                  {/* Success State with Historical Processing Option */}
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-4">
                      <CheckCircle className="w-6 h-6 text-green-400" />
                      <h3 className="text-green-300 font-medium">Ready to Configure</h3>
                    </div>
                    <p className="text-green-200 text-sm">
                      <strong>{addedChannelData?.title}</strong> is now being monitored for new content.
                    </p>
                  </div>

                  {/* Historical Processing Section */}
                  <div className="space-y-4">
                    <h3 className="text-white text-lg font-medium flex items-center gap-2">
                      <History className="w-5 h-5 text-blue-400" />
                      Content Processing Options
                    </h3>
                    
                    <div className="space-y-4">
                      {/* Historical Processing Toggle */}
                      {hasHistoricalProcessingAccess ? (
                        <div className="flex items-center space-x-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                          <Checkbox id="historical-processing" checked={processHistoricalData} onCheckedChange={checked => setProcessHistoricalData(checked as boolean)} className="border-blue-400 data-[state=checked]:bg-blue-500" />
                          <div className="flex-1">
                            <Label htmlFor="historical-processing" className="text-sm text-blue-300 cursor-pointer font-medium">
                              {historicalLimits.description}
                            </Label>
                            <p className="text-xs text-blue-200 mt-1">
                              Scan videos and create article suggestions based on your plan
                            </p>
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
                                      <li>Scan videos uploaded in the past {historicalLimits.timeRangeDays} days</li>
                                      <li>Create article suggestions for historical content</li>
                                      <li>Process up to {historicalLimits.maxVideos} videos</li>
                                      <li>Respect your monthly article credit limits</li>
                                      <li>Process content in the background</li>
                                    </ul>
                                    <p className="text-xs text-gray-500 mt-2">
                                      {customerData?.plan === 'free' ? 'Upgrade to Premium for longer time ranges and more videos.' : 'Premium plan allows processing more historical content.'}
                                    </p>
                                  </div>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      ) : (
                        <div className="p-4 bg-gray-500/10 border border-gray-500/20 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <History className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-300 font-medium">Historical Processing</span>
                          </div>
                          <p className="text-xs text-gray-400 mb-3">
                            Process historical content to create article suggestions from past videos.
                          </p>
                          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded p-2">
                            <p className="text-xs text-yellow-300">
                              <strong>Premium Feature:</strong> Upgrade to Premium plan to access historical processing.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Channel Info */}
                      <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                        <h4 className="text-white font-medium mb-2">Channel Information</h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-400">Name:</span>
                            <p className="text-white">{addedChannelData?.title}</p>
                          </div>
                          <div>
                            <span className="text-gray-400">Subscribers:</span>
                            <p className="text-white">{addedChannelData?.subscriberCount?.toLocaleString() || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-gray-400">Videos:</span>
                            <p className="text-white">{addedChannelData?.videoCount?.toLocaleString() || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-gray-400">Views:</span>
                            <p className="text-white">{addedChannelData?.viewCount?.toLocaleString() || 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <Button onClick={handleCloseModal} className="flex-1 bg-gray-600 hover:bg-gray-700 text-white">
                      Done
                    </Button>
                    {processHistoricalData && hasHistoricalProcessingAccess && <Button onClick={async () => {
                  try {
                    console.log('🔍 Triggering historical processing for channel:', addedChannelData?.channelId);
                    const {
                      error: historicalError
                    } = await supabase.functions.invoke('process-historical-videos', {
                      body: {
                        channel_id: addedChannelData?.channelId,
                        user_id: user?.id,
                        time_range_days: historicalLimits.timeRangeDays,
                        channel_name: addedChannelData?.title || 'Unknown Channel',
                        max_videos_per_batch: historicalLimits.maxVideos,
                        debugMode: false
                      }
                    });
                    if (historicalError) {
                      console.error('Historical processing trigger failed:', historicalError);
                      toast({
                        title: "Historical Processing Error",
                        description: "Failed to start historical processing. You can still monitor new content.",
                        variant: "destructive"
                      });
                    } else {
                      toast({
                        title: "Historical Processing Started",
                        description: `Processing last ${historicalLimits.timeRangeDays} days of content (up to ${historicalLimits.maxVideos} videos) in the background.`
                      });
                    }
                  } catch (historicalError) {
                    console.error('Historical processing error:', historicalError);
                    toast({
                      title: "Historical Processing Error",
                      description: "Failed to start historical processing. You can still monitor new content.",
                      variant: "destructive"
                    });
                  }
                  handleCloseModal();
                }} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
                        <History className="w-4 h-4 mr-2" />
                        Start Processing
                      </Button>}
                  </div>
                </div> : formContent}
            </div>
          </DialogContent>
        </Dialog>
      </div>;
  }

  // For new users (no existing channels), show the full inline form
  return <div className="animate-fade-in">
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
    </div>;
};
export default AddChannelForm;