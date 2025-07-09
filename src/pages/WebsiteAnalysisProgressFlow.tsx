import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  Target, 
  Globe, 
  Search, 
  Brain, 
  Youtube, 
  CheckCircle,
  Users,
  TrendingUp,
  Calendar,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AnalysisStep {
  id: string;
  title: string;
  userMessage: string;
  techMessage: string;
  icon: React.ElementType;
  duration: number;
  progressStart: number;
  progressEnd: number;
}

interface ChannelResult {
  name: string;
  emoji: string;
  subscribers: string;
  relevance: number;
  description: string;
}

const WebsiteAnalysisProgressFlow = () => {
  const navigate = useNavigate();
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [detectedBusiness, setDetectedBusiness] = useState('');
  const [channelCount, setChannelCount] = useState(0);
  
  const analysisSteps: AnalysisStep[] = [
    {
      id: 'validation',
      title: 'Website Validation',
      userMessage: '✅ Valid website detected: yoursite.com',
      techMessage: 'Validating URL format, checking DNS resolution, and verifying website accessibility. Running initial security and performance checks.',
      icon: Globe,
      duration: 5000,
      progressStart: 0,
      progressEnd: 15
    },
    {
      id: 'extraction',
      title: 'Content Extraction',
      userMessage: '📄 Analyzing 23 pages of content...',
      techMessage: 'Web scraping engine parsing HTML structure, extracting text content, analyzing meta tags, and mapping site architecture. Processing images and media assets.',
      icon: Search,
      duration: 20000,
      progressStart: 15,
      progressEnd: 35
    },
    {
      id: 'ai_analysis',
      title: 'AI Business Analysis',
      userMessage: '🤖 AI analyzing your business model...',
      techMessage: 'OpenAI GPT-4 processing website content to identify business type, target audience, products/services, and brand personality. Running semantic analysis algorithms.',
      icon: Brain,
      duration: 35000,
      progressStart: 35,
      progressEnd: 70
    },
    {
      id: 'channel_discovery',
      title: 'Channel Discovery',
      userMessage: '🔍 Searching 500,000+ YouTube channels...',
      techMessage: 'Vector database similarity search across our YouTube channels database. Running relevance scoring algorithms and filtering by subscriber count and engagement metrics.',
      icon: Youtube,
      duration: 25000,
      progressStart: 70,
      progressEnd: 95
    },
    {
      id: 'complete',
      title: 'Analysis Complete',
      userMessage: '🎉 Analysis complete! Found 10 perfect matches',
      techMessage: 'Final relevance ranking completed. Results cached for 24 hours. Preparing personalized channel recommendations dashboard.',
      icon: CheckCircle,
      duration: 5000,
      progressStart: 95,
      progressEnd: 100
    }
  ];

  const sampleChannels: ChannelResult[] = [
    {
      name: 'TechCrunch',
      emoji: '💻',
      subscribers: '1.2M',
      relevance: 94,
      description: 'Latest technology news and startup insights'
    },
    {
      name: 'Y Combinator',
      emoji: '🚀',
      subscribers: '987K',
      relevance: 91,
      description: 'Startup advice from the world\'s top accelerator'
    },
    {
      name: 'First Round',
      emoji: '💡',
      subscribers: '156K',
      relevance: 88,
      description: 'Venture capital insights and founder stories'
    }
  ];

  const validateUrl = (url: string): boolean => {
    try {
      new URL(url.startsWith('http') ? url : `https://${url}`);
      return true;
    } catch {
      return false;
    }
  };

  const formatUrl = (url: string): string => {
    if (!url.startsWith('http')) {
      return `https://${url}`;
    }
    return url;
  };

  const startAnalysis = () => {
    if (!websiteUrl.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a website URL to analyze",
        variant: "destructive"
      });
      return;
    }

    if (!validateUrl(websiteUrl)) {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid website URL",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    setCurrentStep(0);
    setProgress(0);
    setIsComplete(false);
    
    // Extract domain for display
    const domain = new URL(formatUrl(websiteUrl)).hostname.replace('www.', '');
    
    runAnalysisSteps(domain);
  };

  const runAnalysisSteps = async (domain: string) => {
    for (let i = 0; i < analysisSteps.length; i++) {
      const step = analysisSteps[i];
      setCurrentStep(i);
      
      // Update user message with actual domain
      if (step.id === 'validation') {
        analysisSteps[i].userMessage = `✅ Valid website detected: ${domain}`;
      }
      
      // Simulate realistic progress during each step
      const startTime = Date.now();
      const progressRange = step.progressEnd - step.progressStart;
      
      const progressInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const stepProgress = Math.min(elapsed / step.duration, 1);
        const newProgress = step.progressStart + (progressRange * stepProgress);
        setProgress(newProgress);
        
        // Add dynamic updates for specific steps
        if (step.id === 'ai_analysis' && stepProgress > 0.6 && !detectedBusiness) {
          const businessTypes = ['SaaS Company', 'E-commerce Store', 'Digital Agency', 'Consulting Firm', 'Tech Startup'];
          setDetectedBusiness(businessTypes[Math.floor(Math.random() * businessTypes.length)]);
          analysisSteps[i].userMessage = `🏢 Detected: ${businessTypes[Math.floor(Math.random() * businessTypes.length)]}`;
        }
        
        if (step.id === 'channel_discovery' && stepProgress > 0.4 && channelCount === 0) {
          setChannelCount(47);
          analysisSteps[i].userMessage = '🎯 Found 47 potential channels, ranking by relevance...';
        }
        
        if (stepProgress >= 1) {
          clearInterval(progressInterval);
        }
      }, 100);
      
      // Wait for step duration
      await new Promise(resolve => setTimeout(resolve, step.duration));
      clearInterval(progressInterval);
    }
    
    setProgress(100);
    setIsComplete(true);
    setIsAnalyzing(false);
    
    toast({
      title: "Analysis Complete!",
      description: "Your personalized YouTube channel recommendations are ready",
    });
  };

  const resetDemo = () => {
    setWebsiteUrl('');
    setIsAnalyzing(false);
    setCurrentStep(0);
    setProgress(0);
    setIsComplete(false);
    setDetectedBusiness('');
    setChannelCount(0);
  };

  const currentStepData = analysisSteps[currentStep];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => navigate('/dev-tools')}
              variant="outline"
              size="sm"
              className="bg-white/80 border-white/20 hover:bg-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dev Tools
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Website Analysis Progress Flow</h1>
              <p className="text-gray-600">Experience our AI-powered website analysis process</p>
            </div>
          </div>
          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
            Demo Mode
          </Badge>
        </div>

        {/* Main Analysis Card */}
        <Card className="bg-white/90 backdrop-blur-sm border-white/20 shadow-xl">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl text-gray-900 flex items-center justify-center gap-2">
              <Sparkles className="w-6 h-6 text-blue-600" />
              AI Website Analysis
            </CardTitle>
            <p className="text-gray-600">Enter your website URL to see our analysis process in action</p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* URL Input Section */}
            {!isAnalyzing && !isComplete && (
              <div className="space-y-4">
                <div className="flex gap-3">
                  <Input
                    type="url"
                    placeholder="https://your-website.com"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="flex-1 h-12 text-lg border-2 border-blue-200 focus:border-blue-500"
                    disabled={isAnalyzing}
                  />
                  <Button
                    onClick={startAnalysis}
                    disabled={isAnalyzing}
                    className="h-12 px-8 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    <Target className="w-5 h-5 mr-2" />
                    Start AI Analysis
                  </Button>
                </div>
                <p className="text-sm text-gray-500 text-center">
                  This is a demo showing our analysis process. Enter any valid URL to see the flow.
                </p>
              </div>
            )}

            {/* Progress Section */}
            {(isAnalyzing || isComplete) && (
              <div className="space-y-6">
                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Analysis Progress</span>
                    <span className="text-sm font-bold text-blue-600">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-3" />
                </div>

                {/* Current Step Display */}
                {isAnalyzing && currentStepData && (
                  <div className="text-center p-6 bg-blue-50 rounded-lg border border-blue-200">
                    <currentStepData.icon className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{currentStepData.title}</h3>
                    <p className="text-gray-700">{currentStepData.userMessage}</p>
                  </div>
                )}

                {/* Results Preview */}
                {isComplete && (
                  <div className="space-y-6">
                    <div className="text-center p-6 bg-green-50 rounded-lg border border-green-200">
                      <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">Analysis Complete!</h3>
                      <p className="text-gray-700">🎉 Found 10 perfect YouTube channel matches for your business</p>
                    </div>

                    {/* Analytics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card className="bg-white border-blue-200">
                        <CardContent className="p-4 text-center">
                          <div className="text-2xl font-bold text-blue-600">10</div>
                          <div className="text-sm text-gray-600">Channels Found</div>
                        </CardContent>
                      </Card>
                      <Card className="bg-white border-green-200">
                        <CardContent className="p-4 text-center">
                          <div className="text-2xl font-bold text-green-600">94%</div>
                          <div className="text-sm text-gray-600">Avg Relevance</div>
                        </CardContent>
                      </Card>
                      <Card className="bg-white border-purple-200">
                        <CardContent className="p-4 text-center">
                          <div className="text-2xl font-bold text-purple-600">45</div>
                          <div className="text-sm text-gray-600">Articles/Month</div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Top Channels Preview */}
                    <div className="space-y-3">
                      <h4 className="text-lg font-semibold text-gray-900">Top Channel Recommendations</h4>
                      {sampleChannels.map((channel, index) => (
                        <Card key={index} className="bg-white border-gray-200">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className="text-2xl">{channel.emoji}</div>
                                <div>
                                  <div className="font-semibold text-gray-900">{channel.name}</div>
                                  <div className="text-sm text-gray-600">{channel.description}</div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="flex items-center space-x-2 mb-1">
                                  <Users className="w-4 h-4 text-gray-500" />
                                  <span className="text-sm font-medium">{channel.subscribers}</span>
                                </div>
                                <Badge 
                                  variant="secondary" 
                                  className={`${channel.relevance >= 90 ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}
                                >
                                  {channel.relevance}% match
                                </Badge>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4">
                      <Button 
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white h-12"
                        onClick={() => navigate('/channels')}
                      >
                        <Target className="w-5 h-5 mr-2" />
                        Continue to Channel Selection
                      </Button>
                      <Button 
                        variant="outline" 
                        className="flex-1 h-12"
                        onClick={resetDemo}
                      >
                        <RefreshCw className="w-5 h-5 mr-2" />
                        Reset Demo
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Educational Two-Column Section */}
        {(isAnalyzing || isComplete) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Experience Column */}
            <Card className="bg-green-50/90 backdrop-blur-sm border-green-200">
              <CardHeader>
                <CardTitle className="text-green-800 flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  What You See
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analysisSteps.map((step, index) => (
                  <div 
                    key={step.id}
                    className={`p-3 rounded-lg transition-all duration-300 ${
                      index === currentStep ? 'bg-green-100 border border-green-300' : 
                      index < currentStep ? 'bg-white border border-green-200' : 
                      'bg-gray-50 border border-gray-200 opacity-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <step.icon className={`w-5 h-5 ${
                        index === currentStep ? 'text-green-600' : 
                        index < currentStep ? 'text-green-500' : 
                        'text-gray-400'
                      }`} />
                      <div>
                        <div className="font-medium text-gray-900">{step.title}</div>
                        <div className="text-sm text-gray-600">{step.userMessage}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Technical Process Column */}
            <Card className="bg-orange-50/90 backdrop-blur-sm border-orange-200">
              <CardHeader>
                <CardTitle className="text-orange-800 flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  What We're Doing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analysisSteps.map((step, index) => (
                  <div 
                    key={step.id}
                    className={`p-3 rounded-lg transition-all duration-300 ${
                      index === currentStep ? 'bg-orange-100 border border-orange-300' : 
                      index < currentStep ? 'bg-white border border-orange-200' : 
                      'bg-gray-50 border border-gray-200 opacity-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <step.icon className={`w-5 h-5 mt-0.5 ${
                        index === currentStep ? 'text-orange-600' : 
                        index < currentStep ? 'text-orange-500' : 
                        'text-gray-400'
                      }`} />
                      <div>
                        <div className="font-medium text-gray-900">{step.title}</div>
                        <div className="text-sm text-gray-600">{step.techMessage}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Demo Information */}
        <Card className="bg-blue-50/90 backdrop-blur-sm border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-blue-600" />
              <div className="text-sm text-blue-800">
                <strong>Demo Note:</strong> This is a demonstration of our website analysis process. 
                In production, we analyze real website content and provide genuine YouTube channel recommendations 
                based on your business type and content strategy.
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WebsiteAnalysisProgressFlow;