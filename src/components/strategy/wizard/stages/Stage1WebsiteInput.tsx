
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Globe, Sparkles, Loader2, Search, Brain, Palette, ArrowRight } from 'lucide-react';

interface Stage1WebsiteInputProps {
  websiteUrl: string;
  setWebsiteUrl: (url: string) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  error: string;
}

const Stage1WebsiteInput: React.FC<Stage1WebsiteInputProps> = ({
  websiteUrl,
  setWebsiteUrl,
  onAnalyze,
  isAnalyzing,
  error
}) => {
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && websiteUrl && !isAnalyzing) {
      onAnalyze();
    }
  };

  const handleSkipForNow = () => {
    // Allow users to skip and continue manually
    window.location.href = '/dashboard';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center">
            <Globe className="w-8 h-8 text-blue-400" />
          </div>
        </div>
        <h1 className="text-4xl font-bold text-white mb-4">
          Let's Start with Your Website
        </h1>
        <p className="text-xl text-gray-300 mb-2 max-w-3xl mx-auto">
          We'll scan your website and build a content plan tailored to your brand — including your target audience, content tone, and content suggestions. You can adjust everything later.
        </p>
        <p className="text-lg text-gray-400 max-w-3xl mx-auto">
          You can also use this link to define your brand's visual identity. Set your brand colors and choose a banner style that fits your look — these will be automatically applied to every article we generate for you, ensuring visual consistency across all your posts.
        </p>
      </div>

      {/* Main Input Card */}
      <Card className="bg-white/5 backdrop-blur-sm border-white/10 shadow-2xl max-w-2xl mx-auto">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-2xl text-white flex items-center justify-center">
            <Sparkles className="w-6 h-6 mr-2 text-yellow-400" />
            AI-Powered Strategy Builder
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="website-url" className="text-white text-lg font-medium">
              Your Website URL *
            </Label>
            <Input
              id="website-url"
              type="url"
              placeholder="https://www.example.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              onKeyPress={handleKeyPress}
              className="h-12 text-lg bg-white/10 border-white/20 text-white placeholder:text-gray-400"
              disabled={isAnalyzing}
            />
            {error && (
              <p className="text-red-400 text-sm">{error}</p>
            )}
          </div>

          <div className="space-y-3">
            <Button
              onClick={onAnalyze}
              disabled={isAnalyzing || !websiteUrl}
              className="w-full h-12 text-lg bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analyzing Your Website...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Generate My Content Strategy
                </>
              )}
            </Button>

            <div className="text-center">
              <span className="text-gray-400 text-sm">or</span>
            </div>

            <Button
              onClick={handleSkipForNow}
              variant="outline"
              className="w-full h-10 text-gray-300 border-white/20 hover:bg-white/10"
              disabled={isAnalyzing}
            >
              Skip for now - Set up manually
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>

          {isAnalyzing && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <div className="flex items-center text-blue-300 mb-4">
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                <span className="font-medium">AI is analyzing your website...</span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center text-sm text-gray-300">
                  <Search className="w-4 h-4 mr-2 text-blue-400" />
                  <span>Scanning website content and structure</span>
                </div>
                <div className="flex items-center text-sm text-gray-300">
                  <Palette className="w-4 h-4 mr-2 text-purple-400" />
                  <span>Extracting brand colors and visual elements</span>
                </div>
                <div className="flex items-center text-sm text-gray-300">
                  <Brain className="w-4 h-4 mr-2 text-green-400" />
                  <span>Generating personalized content strategy</span>
                </div>
                <div className="mt-3 text-xs text-gray-400">
                  This usually takes 10-30 seconds...
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Stage1WebsiteInput;
