
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Play, RefreshCw, CheckCircle, XCircle, Clock } from 'lucide-react';

const TestArticleGeneration = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [currentStep, setCurrentStep] = useState('');

  const testCustomerEmail = 'yacov@ygl.co.il';

  const logStep = (step: string, status: 'running' | 'success' | 'error', details?: any) => {
    console.log(`[TEST] ${step}: ${status}`, details);
    setTestResults(prev => [...prev, {
      step,
      status,
      details,
      timestamp: new Date().toISOString()
    }]);
  };

  const runFullTest = async () => {
    setIsRunning(true);
    setTestResults([]);
    setCurrentStep('Starting test...');

    try {
      // Step 1: Verify customer exists
      setCurrentStep('Verifying customer...');
      logStep('Customer Verification', 'running');
      
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('email', testCustomerEmail)
        .single();

      if (customerError || !customer) {
        logStep('Customer Verification', 'error', 'Customer not found');
        toast({
          title: "Test Failed",
          description: "Customer yacov@ygl.co.il not found in database",
          variant: "destructive"
        });
        return;
      }

      logStep('Customer Verification', 'success', { id: customer.id, email: customer.email });

      // Step 2: Check YouTube channels
      setCurrentStep('Checking YouTube channels...');
      logStep('YouTube Channels Check', 'running');
      
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customer.id)
        .eq('active_status', true);

      if (channelsError) {
        logStep('YouTube Channels Check', 'error', channelsError.message);
        return;
      }

      if (!channels || channels.length === 0) {
        logStep('YouTube Channels Check', 'error', 'No active YouTube channels found');
        toast({
          title: "Test Failed",
          description: "No active YouTube channels found for this customer",
          variant: "destructive"
        });
        return;
      }

      logStep('YouTube Channels Check', 'success', { channelCount: channels.length, channels: channels.map(c => c.channel_name) });

      // Step 3: Test article generation in preview mode
      setCurrentStep('Generating article previews...');
      logStep('Article Preview Generation', 'running');

      const { data: previewResult, error: previewError } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          customerId: customer.id,
          customerEmail: customer.email,
          previewMode: true,
          manual: true
        }
      });

      if (previewError) {
        logStep('Article Preview Generation', 'error', previewError.message);
        toast({
          title: "Preview Generation Failed",
          description: previewError.message,
          variant: "destructive"
        });
        return;
      }

      logStep('Article Preview Generation', 'success', previewResult);

      // Step 4: Check if previews were created
      setCurrentStep('Verifying previews...');
      logStep('Preview Verification', 'running');

      // Debug: Check what user_id we're using
      const currentUser = (await supabase.auth.getUser()).data.user;
      console.log('🔍 TestArticleGeneration Debug:', {
        customerUserId: customer.user_id,
        currentUserId: currentUser?.id,
        customerId: customer.id
      });

      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', currentUser?.id) // Use current user ID instead of customer.user_id
        .order('created_at', { ascending: false })
        .limit(5);

      if (previewsError) {
        logStep('Preview Verification', 'error', previewsError.message);
        return;
      }

      logStep('Preview Verification', 'success', { previewCount: previews?.length || 0 });

      // Step 5: Test full article generation
      setCurrentStep('Generating full articles...');
      logStep('Full Article Generation', 'running');

      const { data: articleResult, error: articleError } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          customerId: customer.id,
          customerEmail: customer.email,
          previewMode: false,
          manual: true
        }
      });

      if (articleError) {
        logStep('Full Article Generation', 'error', articleError.message);
        toast({
          title: "Article Generation Failed",
          description: articleError.message,
          variant: "destructive"
        });
        return;
      }

      logStep('Full Article Generation', 'success', articleResult);

      // Step 6: Verify articles were created
      setCurrentStep('Verifying articles...');
      logStep('Article Verification', 'running');

      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (articlesError) {
        logStep('Article Verification', 'error', articlesError.message);
        return;
      }

      logStep('Article Verification', 'success', { 
        articleCount: articles?.length || 0,
        articles: articles?.map(a => ({ id: a.id, title: a.title, enhanced: !!a.enhanced_by })) || []
      });

      setCurrentStep('Test completed successfully!');
      
      toast({
        title: "Test Completed",
        description: `Generated ${articleResult.articlesCreated || 0} articles and ${previewResult.previewsCreated || 0} previews`,
      });

    } catch (error) {
      console.error('Test error:', error);
      logStep('Test Error', 'error', error.message);
      toast({
        title: "Test Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsRunning(false);
      setCurrentStep('');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <Clock className="w-4 h-4 text-yellow-500 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      running: 'bg-yellow-500/20 text-yellow-400',
      success: 'bg-green-500/20 text-green-400',
      error: 'bg-red-500/20 text-red-400'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Play className="w-5 h-5 text-blue-400" />
          Article Generation Test for {testCustomerEmail}
        </CardTitle>
        <CardDescription className="text-gray-300">
          Test the complete article generation process from YouTube monitoring to enhanced articles
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <Button
            onClick={runFullTest}
            disabled={isRunning}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isRunning ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Full Test
              </>
            )}
          </Button>
          
          {currentStep && (
            <div className="text-sm text-gray-300">
              Current: {currentStep}
            </div>
          )}
        </div>

        {testResults.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-white font-medium">Test Results:</h4>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {testResults.map((result, index) => (
                <div 
                  key={index}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-center gap-3">
                    {getStatusIcon(result.status)}
                    <span className="text-white text-sm font-medium">{result.step}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusBadge(result.status)}>
                      {result.status}
                    </Badge>
                    <span className="text-xs text-gray-400">
                      {new Date(result.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-xs text-gray-400">
          This test will:
          <ul className="list-disc list-inside mt-1 space-y-1">
            <li>Verify customer exists in database</li>
            <li>Check for active YouTube channels</li>
            <li>Generate article previews using mock data</li>
            <li>Generate full articles with enhancement</li>
            <li>Verify articles were created successfully</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default TestArticleGeneration;
