
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Globe, Sparkles, Brain, Target } from 'lucide-react';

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
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAnalyze();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-4 rounded-full">
            <Brain className="w-8 h-8 text-white" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-white">AI-Powered Website Analysis</h1>
        <p className="text-xl text-gray-300">
          Let AI analyze your website and create a personalized content strategy using your preferred AI provider
        </p>
      </div>

      <Card className="bg-white/10 backdrop-blur-md border-white/20">
        <CardHeader className="text-center">
          <CardTitle className="text-white flex items-center justify-center">
            <Globe className="w-5 h-5 mr-2" />
            Enter Your Website URL
          </CardTitle>
          <CardDescription className="text-gray-300">
            Our AI will scan your website and generate a custom content strategy using OpenAI, Anthropic, Gemini, DeepSeek, or xAI
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Input
                type="url"
                placeholder="https://your-website.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 text-lg py-6"
                disabled={isAnalyzing}
              />
              {error && (
                <p className="text-red-400 text-sm mt-2 flex items-center">
                  <span className="mr-1">⚠️</span>
                  {error}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-6 text-lg"
              disabled={isAnalyzing || !websiteUrl}
            >
              {isAnalyzing ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  Analyzing with AI...
                </div>
              ) : (
                <div className="flex items-center">
                  <Sparkles className="w-5 h-5 mr-2" />
                  Analyze Website with AI
                </div>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Features Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6 text-center">
            <Target className="w-8 h-8 text-blue-400 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Smart Analysis</h3>
            <p className="text-gray-300 text-sm">AI scans your content, structure, and brand using your preferred provider</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6 text-center">
            <Sparkles className="w-8 h-8 text-purple-400 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">SEO Keywords</h3>
            <p className="text-gray-300 text-sm">Generates targeted keywords for your industry</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6 text-center">
            <Brain className="w-8 h-8 text-green-400 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Custom Strategy</h3>
            <p className="text-gray-300 text-sm">Tailored content plan powered by multiple AI providers</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Stage1WebsiteInput;
