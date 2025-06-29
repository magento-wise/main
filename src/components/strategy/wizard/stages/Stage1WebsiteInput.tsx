
import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, Globe, Zap } from 'lucide-react';
import SuggestedChannels from '@/components/channel/SuggestedChannels';

interface Stage1WebsiteInputProps {
  websiteUrl: string;
  setWebsiteUrl: (url: string) => void;
  isAnalyzing: boolean;
  analysisComplete: boolean;
  error: string;
  onAnalyze: () => void;
  customer: any;
  onChannelAdd: (channelId: string, channelName: string) => void;
}

const Stage1WebsiteInput = ({
  websiteUrl,
  setWebsiteUrl,
  isAnalyzing,
  analysisComplete,
  error,
  onAnalyze,
  customer,
  onChannelAdd
}: Stage1WebsiteInputProps) => {
  return (
    <div className="space-y-6">
      {/* Website Analysis Card */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Globe className="w-5 h-5 mr-2 text-blue-400" />
            Website Analysis
          </CardTitle>
          <CardDescription className="text-gray-300">
            Enter your website URL to generate a personalized content strategy with AI
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="url"
              placeholder="Enter your website URL (e.g., https://yourwebsite.com)"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              className="flex-1 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
              disabled={isAnalyzing}
            />
            <Button
              onClick={onAnalyze}
              disabled={isAnalyzing || !websiteUrl}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Analyze with AI
                </>
              )}
            </Button>
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-md">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {analysisComplete && (
            <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-md">
              <div className="flex items-center">
                <Zap className="w-4 h-4 text-green-400 mr-2" />
                <p className="text-green-400 text-sm font-medium">
                  AI analysis complete! Your strategy has been generated.
                </p>
              </div>
            </div>
          )}

          {isAnalyzing && (
            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-md">
              <div className="flex items-center justify-center space-x-4">
                <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                <div className="text-center">
                  <p className="text-blue-400 font-medium">AI is analyzing your website...</p>
                  <p className="text-gray-400 text-sm mt-1">
                    This may take 30-60 seconds to generate your personalized strategy
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Suggested Channels Card */}
      <SuggestedChannels 
        businessUrl={websiteUrl} 
        onChannelAdd={onChannelAdd}
        customer={customer}
      />
    </div>
  );
};

export default Stage1WebsiteInput;
