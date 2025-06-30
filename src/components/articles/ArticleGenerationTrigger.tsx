
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wand2, Youtube, Loader2, CheckCircle, AlertCircle, Play, Clock } from 'lucide-react';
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

  const handleGenerateArticles = async () => {
    console.log('🎬 Button clicked - Starting article generation process...');
    console.log('Customer ID:', customerId);
    
    setIsGenerating(true);
    setLastError('');
    setLastResult(null);
    
    try {
      // First check if we have active YouTube channels
      console.log('Checking for active YouTube channels...');
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customerId)
        .eq('active_status', true);

      console.log('Channels query result:', { channels, channelsError });

      if (channelsError) {
        console.error('Error fetching channels:', channelsError);
        toast({
          title: "Database Error",
          description: `Failed to fetch channels: ${channelsError.message}`,
          variant: "destructive"
        });
        setLastError(`Database error: ${channelsError.message}`);
        return;
      }

      if (!channels || channels.length === 0) {
        console.warn('⚠️ No active YouTube channels found for customer:', customerId);
        toast({
          title: "No Active Channels Found",
          description: "Please add and activate some YouTube channels first. Go to Channel Manager to add channels.",
          variant: "destructive"
        });
        setLastError('No active YouTube channels found');
        return;
      }

      console.log(`✅ Found ${channels.length} active channels:`, channels.map(c => ({ name: c.channel_name, id: c.channel_id })));

      // Call the YouTube monitoring function
      console.log('📡 Calling youtube-monitor Edge Function...');
      
      toast({
        title: "Processing Started 🚀",
        description: "Generating articles from your YouTube channels...",
      });

      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          manual: true,
          customerId: customerId,
          timestamp: new Date().toISOString()
        }
      });

      console.log('📋 YouTube monitoring response:', { data, error });

      if (error) {
        console.error('❌ Error from Edge Function:', error);
        const errorMsg = error.message || 'Failed to call Edge Function';
        setLastError(errorMsg);
        
        toast({
          title: "Article Generation Failed ❌",
          description: errorMsg,
          variant: "destructive"
        });
        return;
      }

      setLastResult(data);

      if (data?.success) {
        const articlesCount = data.articlesCreated || 0;
        console.log(`🎉 Successfully created ${articlesCount} articles`);
        
        toast({
          title: "Articles Generated Successfully! 🎉",
          description: `Created ${articlesCount} new articles from your YouTube channels. Check the Article Pipeline to see their progress.`,
        });
        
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
      
      toast({
        title: "Article Generation Failed ❌",
        description: `Unexpected error: ${errorMessage}`,
        variant: "destructive"
      });
    } finally {
      console.log('🏁 Article generation process completed');
      setIsGenerating(false);
    }
  };

  const handleRetry = () => {
    console.log('🔄 Retrying article generation...');
    setLastError('');
    setLastResult(null);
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
                      ? `Successfully created ${lastResult.articlesCreated || 0} new articles`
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
