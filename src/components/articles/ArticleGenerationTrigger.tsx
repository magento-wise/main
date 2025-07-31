
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wand2, Youtube, Loader2, CheckCircle, AlertCircle, Play, Clock, Eye, Rocket } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import EdgeFunctionErrorHandler from '@/components/settings/EdgeFunctionErrorHandler';

interface ArticleGenerationTriggerProps {
  customerId: string;
  onArticlesGenerated?: () => void;
}

const ArticleGenerationTrigger: React.FC<ArticleGenerationTriggerProps> = ({ 
  customerId, 
  onArticlesGenerated 
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const [lastError, setLastError] = useState<string>('');
  const [debugInfo, setDebugInfo] = useState<any[]>([]);

  const handleGenerateArticles = async () => {
    console.log('🎬 Starting REAL YouTube article generation workflow...');
    console.log('Customer ID:', customerId);
    
    setIsGenerating(true);
    setLastError('');
    setLastResult(null);
    setDebugInfo([]);
    
    try {
      // Add debug step
      setDebugInfo(prev => [...prev, { step: 'Starting process', status: 'info', message: 'Initializing REAL YouTube article generation...' }]);

      // First check if we have active YouTube channels
      console.log('🔍 Fetching active YouTube channels...');
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customerId)
        .eq('active_status', true);

      setDebugInfo(prev => [...prev, { 
        step: 'Channel Check', 
        status: channelsError ? 'error' : 'success', 
        message: channelsError ? channelsError.message : `Found ${channels?.length || 0} active channels`,
        data: channels
      }]);

      if (channelsError) {
        console.error('❌ Error fetching channels:', channelsError);
        throw new Error(`Database error: ${channelsError.message}`);
      }

      if (!channels || channels.length === 0) {
        console.warn('⚠️ No active YouTube channels found');
        toast({
          title: "No Active Channels Found",
          description: "Please add and activate some YouTube channels first. Go to Channel Manager to add channels.",
          variant: "destructive"
        });
        setLastError('No active YouTube channels found. Please add channels in Channel Manager.');
        return;
      }

      console.log(`✅ Found ${channels.length} active channels:`, channels.map(c => ({ 
        name: c.channel_name, 
        id: c.channel_id,
        url: c.channel_url 
      })));

      // Show which channels we're processing
      toast({
        title: "Processing Started",
        description: `Generating articles from ${channels.length} REAL YouTube channels: ${channels.map(c => c.channel_name).join(', ')}`,
      });

      setDebugInfo(prev => [...prev, { 
        step: 'Calling Edge Function', 
        status: 'info', 
        message: 'Invoking youtube-monitor Edge Function with REAL YouTube API calls...'
      }]);

      // Call the YouTube monitoring function with manual trigger and force latest videos
      console.log('📡 Calling youtube-monitor Edge Function with REAL YouTube integration...');
      
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          manual: true,
          customerId: customerId,
          timestamp: new Date().toISOString(),
          forceLatest: true // Force getting latest videos regardless of last checked time
        }
      });

      console.log('📋 YouTube monitoring response:', { data, error });

      setDebugInfo(prev => [...prev, { 
        step: 'Edge Function Response', 
        status: error ? 'error' : 'success', 
        message: error ? error.message : 'Edge function completed with REAL YouTube data',
        data: data
      }]);

      if (error) {
        console.error('❌ Error from Edge Function:', error);
        const errorMsg = error.message || 'Failed to call Edge Function';
        setLastError(errorMsg);
        
        toast({
          title: "Article Generation Failed ❌",
          description: `Edge Function Error: ${errorMsg}`,
          variant: "destructive"
        });
        return;
      }

      setLastResult(data);

      if (data?.success) {
        const articlesCount = data.articlesCreated || 0;
        const previewsCount = data.previewsCreated || 0;
        const videosProcessed = data.videosProcessed || 0;
        const channelsProcessed = data.channelsProcessed || 0;
        
        console.log(`🎉 Successfully processed: ${articlesCount} articles from ${videosProcessed} videos across ${channelsProcessed} channels`);
        
        if (articlesCount > 0) {
          toast({
            title: "Real Articles Generated Successfully! 🎉",
            description: `Created ${articlesCount} new articles from ${videosProcessed} real YouTube videos. Check the Articles page to see them.`,
          });
        } else if (previewsCount > 0) {
          toast({
            title: "Previews Generated Successfully! 📝",
            description: `Created ${previewsCount} article previews from real YouTube videos. Review them in the Article Pipeline.`,
          });
        } else {
          toast({
            title: "No New Content Found",
            description: `Processed ${videosProcessed} videos from ${channelsProcessed} channels, but no new videos met the criteria for article generation.`,
          });
        }
        
        if (onArticlesGenerated) {
          onArticlesGenerated();
        }
      } else {
        const errorMsg = data?.error || data?.message || 'Unknown error occurred during generation';
        console.error('❌ Generation failed:', errorMsg);
        setLastError(errorMsg);
        
        toast({
          title: "Article Generation Failed ❌",
          description: errorMsg,
          variant: "destructive"
        });
      }

    } catch (error: any) {
      console.error('❌ Unexpected error during article generation:', error);
      
      const errorMessage = error.message || 'Unknown error occurred';
      setLastError(errorMessage);
      
      setLastResult({
        success: false,
        error: errorMessage,
        articlesCreated: 0
      });
      
      setDebugInfo(prev => [...prev, { 
        step: 'Unexpected Error', 
        status: 'error', 
        message: errorMessage,
        data: error
      }]);
      
      toast({
        title: "Article Generation Failed ❌",
        description: `Unexpected error: ${errorMessage}`,
        variant: "destructive"
      });
    } finally {
      console.log('🏁 REAL article generation process completed');
      setIsGenerating(false);
    }
  };

  const handleRetry = () => {
    console.log('🔄 Retrying article generation...');
    setLastError('');
    setLastResult(null);
    setDebugInfo([]);
    handleGenerateArticles();
  };

  return (
    <div className="space-y-4">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Wand2 className="w-5 h-5 mr-2 text-purple-500" />
              Generate Articles from YouTube Channels
            </div>
            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/20">
              <Youtube className="w-3 h-3 mr-1" />
              AI-Powered
            </Badge>
          </CardTitle>
          <CardDescription className="text-gray-300">
            Automatically generate SEO-optimized articles from your latest YouTube channel videos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-gray-300 space-y-2">
            <p>✨ This will check all your active YouTube channels for latest videos and:</p>
            <ul className="text-xs text-gray-400 space-y-1 ml-4">
              <li>• Extract video content and metadata</li>
              <li>• Generate SEO-optimized articles using AI</li>
              <li>• Create branded banners for each article</li>
              <li>• Add articles to your review queue</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleGenerateArticles}
              disabled={isGenerating}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Articles...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Generate Articles Now
                </>
              )}
            </Button>
          </div>

          {/* Debug Information */}
          {debugInfo.length > 0 && (
            <div className="mt-4 p-3 bg-black/20 rounded-lg border border-white/10">
              <h4 className="text-sm font-medium text-white mb-2 flex items-center">
                <Eye className="w-4 h-4 mr-1" />
                Debug Information
              </h4>
              <div className="space-y-2">
                {debugInfo.map((info, index) => (
                  <div key={index} className="text-xs">
                    <div className={`flex items-center space-x-2 ${
                      info.status === 'error' ? 'text-red-400' : 
                      info.status === 'success' ? 'text-green-400' : 
                      'text-blue-400'
                    }`}>
                      <span className="font-medium">{info.step}:</span>
                      <span>{info.message}</span>
                    </div>
                    {info.data && (
                      <pre className="mt-1 ml-4 text-gray-500 text-xs overflow-x-auto">
                        {JSON.stringify(info.data, null, 2).substring(0, 200)}
                        {JSON.stringify(info.data, null, 2).length > 200 ? '...' : ''}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {lastResult && !lastError && (
            <div className={`p-3 rounded-lg border ${
              lastResult.success
                ? 'bg-green-500/10 border-green-500/20 text-green-400'
                : 'bg-red-500/10 border-red-500/20 text-red-400'
            }`}>
              <div className="flex items-start space-x-2">
                {lastResult.success ? (
                  <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {lastResult.success ? 'Generation Complete' : 'Generation Failed'}
                  </p>
                  <p className="text-xs mt-1">
                    {lastResult.success 
                      ? `Successfully created ${lastResult.articlesCreated || 0} articles and ${lastResult.previewsCreated || 0} previews`
                      : (lastResult.error || lastResult.message || 'Unknown error occurred')
                    }
                  </p>
                  {lastResult.results && lastResult.results.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {lastResult.results.map((result: any, index: number) => (
                        <div key={index} className="text-xs">
                          <span className="font-medium">{result.channel}:</span> {
                            result.error 
                              ? `❌ ${result.error}`
                              : `✅ ${result.articlesCreated || 0} articles created`
                          }
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <div className="text-xs text-gray-400 flex items-center">
            <Clock className="w-3 h-3 mr-1" />
            Articles will appear in your Articles page after generation is complete
          </div>
        </CardContent>
      </Card>

      {/* Edge Function Error Handler */}
      {lastError && (
        <EdgeFunctionErrorHandler 
          error={lastError}
          onRetry={handleRetry}
          showTroubleshooting={true}
        />
      )}
    </div>
  );
};

export default ArticleGenerationTrigger;
