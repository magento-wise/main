import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Globe, Sparkles, Loader2, Zap } from 'lucide-react';
import { useWebsiteAnalysis } from '@/components/strategy/wizard/hooks/useWebsiteAnalysis';
import EnhancedSuggestedChannels from '@/components/channel/EnhancedSuggestedChannels';
import LoadingSpinner from '@/components/strategy/LoadingSpinner';

const WebsiteAnalysis = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { data: customer, isLoading: customerLoading } = useCustomerData(user, authLoading);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [analysisResults, setAnalysisResults] = useState(null);
  
  const { isAnalyzing, analysisComplete, error, analyzeWebsite, setError } = useWebsiteAnalysis();

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  const handleAnalyzeWebsite = async () => {
    if (!customer) return;
    
    console.log('Starting website analysis for:', websiteUrl);
    const result = await analyzeWebsite(websiteUrl, customer.id);
    
    if (result) {
      console.log('Website analysis result:', result);
      setAnalysisResults(result);
    }
  };

  const handleChannelAdd = async (channelId: string, channelName: string) => {
    try {
      console.log(`Adding channel: ${channelName} (${channelId})`);
      // This integrates with the existing channel management system
      const { supabase } = await import('@/integrations/supabase/client');
      
      if (!customer) return;

      // Check if channel already exists
      const { data: existingChannels } = await supabase
        .from('youtube_channels')
        .select('channel_id')
        .eq('user_id', customer.user_id)
        .eq('channel_id', channelId);

      if (existingChannels && existingChannels.length > 0) {
        console.log('Channel already exists');
        return;
      }

      // Add channel to database
      const channelUrl = `https://www.youtube.com/channel/${channelId}`;
      const { error } = await supabase
        .from('youtube_channels')
        .insert({
          user_id: customer.user_id,
          channel_url: channelUrl,
          channel_id: channelId,
          channel_name: channelName,
          subscriber_count: 0,
          active_status: true,
          articles_generated: 0
        });

      if (error) {
        console.error('Error adding channel:', error);
        throw error;
      }

      console.log('Channel added successfully');
    } catch (error) {
      console.error('Error adding channel:', error);
    }
  };

  const clearResults = () => {
    setAnalysisResults(null);
    setWebsiteUrl('');
    setError('');
  };

  if (authLoading || customerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <LoadingSpinner message="Loading..." />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-6 text-center">
              <p className="text-white">Customer data not found</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => navigate('/dev-tools')}
              variant="outline"
              size="sm"
              className="bg-white/5 border-white/20 text-white hover:bg-white/10"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dev Tools
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white">Website Analysis</h1>
              <p className="text-gray-300">Test AI-powered website analysis and YouTube channel suggestions</p>
            </div>
          </div>
          <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
            Developer Mode
          </Badge>
        </div>

        {/* Website Analysis Card */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Globe className="w-5 h-5 mr-2 text-blue-400" />
              Website Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                type="url"
                placeholder="Enter website URL (e.g., https://example.com)"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="flex-1 bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                disabled={isAnalyzing}
              />
              <Button
                onClick={handleAnalyzeWebsite}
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
              {analysisResults && (
                <Button
                  onClick={clearResults}
                  variant="outline"
                  className="bg-white/5 border-white/20 text-white hover:bg-white/10"
                >
                  Clear
                </Button>
              )}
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
                    AI analysis complete! Strategy generated successfully.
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

            {/* Analysis Results */}
            {analysisResults && (
              <div className="mt-6 p-4 bg-green-500/5 border border-green-500/20 rounded-md">
                <h3 className="text-green-400 font-medium mb-2">Website Analysis Complete!</h3>
                <div className="text-gray-300 space-y-3">
                  {analysisResults.websiteInfo && (
                    <div>
                      <h4 className="text-white font-medium mb-2">Website Information:</h4>
                      <div className="space-y-1 text-sm">
                        <p><span className="text-blue-300">URL:</span> {analysisResults.websiteInfo.url}</p>
                        {analysisResults.websiteInfo.title && (
                          <p><span className="text-blue-300">Title:</span> {analysisResults.websiteInfo.title}</p>
                        )}
                        {analysisResults.websiteInfo.description && (
                          <p><span className="text-blue-300">Description:</span> {analysisResults.websiteInfo.description}</p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {analysisResults.channels && analysisResults.channels.length > 0 && (
                    <div>
                      <h4 className="text-white font-medium mb-2">Channel Suggestions:</h4>
                      <p className="text-sm text-green-400">
                        Found {analysisResults.channels.length} relevant YouTube channels based on your website analysis.
                        Check the "Channel Suggestions" section below to review and add them.
                      </p>
                    </div>
                  )}
                  
                  {analysisResults.success === false && (
                    <div className="text-red-400 text-sm">
                      <p>Analysis encountered an issue: {analysisResults.error || 'Unknown error'}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* YouTube Channel Suggestions */}
        <EnhancedSuggestedChannels 
          businessUrl={websiteUrl} 
          onChannelAdd={handleChannelAdd}
          customer={customer}
        />

        {/* Debug Information */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white text-sm">Debug Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-gray-300 text-xs space-y-2">
              <p><strong>Customer ID:</strong> {customer.id}</p>
              <p><strong>User Email:</strong> {customer.email}</p>
              <p><strong>Analysis Status:</strong> {isAnalyzing ? 'Running' : 'Idle'}</p>
              <p><strong>Analysis Complete:</strong> {analysisComplete ? 'Yes' : 'No'}</p>
              <p><strong>Has Results:</strong> {analysisResults ? 'Yes' : 'No'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WebsiteAnalysis;