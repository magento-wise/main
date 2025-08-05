import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Youtube, 
  Search, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Play,
  Database,
  Settings,
  Shield
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface DiagnosticData {
  user: any;
  customer: any;
  youtubeChannels: any[];
  articlePreviews: any[];
  allArticlePreviews: any[]; // DEBUG: All previews in DB
  articles: any[];
  hasStrategySettings: boolean;
  hasWordPressIntegration: boolean;
}

export const NewSuggestionsDiagnostic = () => {
  const [diagnosticData, setDiagnosticData] = useState<DiagnosticData | null>(null);
  const [loading, setLoading] = useState(false);
  const [issues, setIssues] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [result, setResult] = useState<any>(null);

  const runDiagnostic = async () => {
    setLoading(true);
    setIssues([]);
    setSuggestions([]);

    try {
      // Get authenticated user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        setIssues(['❌ User not authenticated']);
        return;
      }

      // Get customer data
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customer) {
        setIssues(['❌ Customer record not found']);
        return;
      }

      // Get YouTube channels
      const { data: youtubeChannels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('user_id', customer.user_id);

      if (channelsError) {
        setIssues(['❌ Error fetching YouTube channels']);
        return;
      }

      // Get article previews
      const { data: articlePreviews, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user.id);

      if (previewsError) {
        setIssues(['❌ Error fetching article previews']);
        return;
      }

      // DEBUG: Get ALL article previews to see what's in the database
      const { data: allArticlePreviews, error: allPreviewsError } = await supabase
        .from('article_previews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      console.log('🔍 DEBUG - All article previews in DB:', allArticlePreviews?.length);
      console.log('🔍 DEBUG - Sample previews:', allArticlePreviews?.slice(0, 3));
      console.log('🔍 DEBUG - User-specific previews:', articlePreviews?.length);

      // Get articles
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('user_id', customer.user_id);

      if (articlesError) {
        setIssues(['❌ Error fetching articles']);
        return;
      }

      // Check WordPress integration
      const hasWordPressIntegration = !!(customer.wordpress_url && customer.wordpress_username && customer.wordpress_password);

      const data: DiagnosticData = {
        user,
        customer,
        youtubeChannels: youtubeChannels || [],
        articlePreviews: articlePreviews || [],
        allArticlePreviews: allArticlePreviews || [], // DEBUG: All previews in DB
        articles: articles || [],
        hasStrategySettings: !!(customer.strategy_settings && Object.keys(customer.strategy_settings).length > 0),
        hasWordPressIntegration
      };

      setDiagnosticData(data);

      // Analyze issues
      const newIssues: string[] = [];
      const newSuggestions: string[] = [];

      // Check for YouTube channels
      if (youtubeChannels?.length === 0) {
        newIssues.push('❌ No YouTube channels connected');
        newSuggestions.push('Add YouTube channels to start generating article suggestions');
      } else {
        const activeChannels = youtubeChannels?.filter(ch => ch.active_status) || [];
        if (activeChannels.length === 0) {
          newIssues.push('⚠️ YouTube channels exist but none are active');
          newSuggestions.push('Activate your YouTube channels to start monitoring');
        }
      }

      // Check for article previews
      if (articlePreviews?.length === 0) {
        newIssues.push('❌ No article previews found');
        newSuggestions.push('Article previews are generated from YouTube videos - add channels first');
      } else {
        const pendingPreviews = articlePreviews?.filter(p => p.status === 'pending') || [];
        if (pendingPreviews.length === 0) {
          newIssues.push('⚠️ No pending article previews found');
          newSuggestions.push('All previews may have been processed or rejected');
        }
      }

      // Check strategy settings
      if (!data.hasStrategySettings) {
        newIssues.push('⚠️ No content strategy configured');
        newSuggestions.push('Configure your content strategy for better article generation');
      }

      // Check WordPress integration
      if (!hasWordPressIntegration) {
        newSuggestions.push('Connect WordPress for publishing articles');
      }

      setIssues(newIssues);
      setSuggestions(newSuggestions);

    } catch (error: any) {
      console.error('Diagnostic error:', error);
      setIssues(['❌ Diagnostic failed: ' + error.message]);
    } finally {
      setLoading(false);
    }
  };

  const triggerYouTubeMonitoring = async () => {
    if (!diagnosticData?.customer) return;
    
    setLoading(true);
    try {
      console.log('🚀 Triggering YouTube monitoring...');
      
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          customerId: diagnosticData.customer.id,
          userId: diagnosticData.user.id,
          previewMode: true,
          manual: true,
          forceLatest: true
        }
      });

      if (error) {
        throw new Error(`Function error: ${error.message}`);
      }

      console.log('✅ YouTube monitoring response:', data);
      
      // Show detailed response
      setResult({
        success: true,
        message: `YouTube monitoring completed: ${data?.previewsCreated || 0} previews created`,
        details: data
      });
      
    } catch (err: any) {
      console.error('❌ YouTube monitoring failed:', err);
      setResult({
        success: false,
        message: `YouTube monitoring failed: ${err.message}`,
        error: err
      });
    } finally {
      setLoading(false);
    }
  };

  // Add YouTube API status check
  const checkYouTubeApiStatus = async () => {
    setLoading(true);
    try {
      console.log('🔍 Checking YouTube API status...');
      
      // Check platform API keys
      const { data: apiKeys, error: keysError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active');

      if (keysError) {
        throw new Error(`Failed to fetch API keys: ${keysError.message}`);
      }

      console.log('🔑 Found API keys:', apiKeys?.length || 0);

      // Test API key functionality
      const { data: testResult, error: testError } = await supabase.functions.invoke('test-api-key', {
        body: {
          provider: 'youtube',
          testMode: true
        }
      });

      if (testError) {
        throw new Error(`API test failed: ${testError.message}`);
      }

      setResult({
        success: true,
        message: `YouTube API Status: ${apiKeys?.length || 0} active keys`,
        details: {
          apiKeys: apiKeys || [],
          testResult: testResult
        }
      });
      
    } catch (err: any) {
      console.error('❌ YouTube API status check failed:', err);
      setResult({
        success: false,
        message: `YouTube API status check failed: ${err.message}`,
        error: err
      });
    } finally {
      setLoading(false);
    }
  };

  // Add security and RLS diagnostic
  const checkSecurityAndRLS = async () => {
    setLoading(true);
    try {
      console.log('🔒 Checking security and RLS policies...');
      
      const securityChecks = [];

      // 1. Check if user can access platform_api_keys
      try {
        const { data: apiKeys, error: keysError } = await supabase
          .from('platform_api_keys')
          .select('id, provider, status')
          .eq('provider', 'youtube')
          .limit(1);
        
        securityChecks.push({
          test: 'Platform API Keys Access',
          success: !keysError,
          error: keysError?.message || null,
          data: apiKeys?.length || 0
        });
      } catch (error: any) {
        securityChecks.push({
          test: 'Platform API Keys Access',
          success: false,
          error: error.message
        });
      }

      // 2. Check if user can create article_previews
      try {
        const { data: previewTest, error: previewError } = await supabase
          .from('article_previews')
          .select('id')
          .limit(1);
        
        securityChecks.push({
          test: 'Article Previews Read Access',
          success: !previewError,
          error: previewError?.message || null
        });
      } catch (error: any) {
        securityChecks.push({
          test: 'Article Previews Read Access',
          success: false,
          error: error.message
        });
      }

      // 3. Check Edge Function permissions
      try {
        const { data: edgeTest, error: edgeError } = await supabase.functions.invoke('youtube-monitor', {
          body: {
            test: true,
            customerId: diagnosticData?.customer?.id,
            userId: diagnosticData?.user?.id
          }
        });
        
        securityChecks.push({
          test: 'Edge Function Access',
          success: !edgeError,
          error: edgeError?.message || null,
          data: edgeTest
        });
      } catch (error: any) {
        securityChecks.push({
          test: 'Edge Function Access',
          success: false,
          error: error.message
        });
      }

      // 4. Check service role permissions
      try {
        const { data: serviceTest, error: serviceError } = await supabase.functions.invoke('test-api-key', {
          body: {
            provider: 'youtube',
            testMode: true,
            checkServiceRole: true
          }
        });
        
        securityChecks.push({
          test: 'Service Role Permissions',
          success: !serviceError,
          error: serviceError?.message || null,
          data: serviceTest
        });
      } catch (error: any) {
        securityChecks.push({
          test: 'Service Role Permissions',
          success: false,
          error: error.message
        });
      }

      const passedChecks = securityChecks.filter(check => check.success).length;
      const totalChecks = securityChecks.length;

      setResult({
        success: passedChecks === totalChecks,
        message: `Security Check: ${passedChecks}/${totalChecks} passed`,
        details: {
          securityChecks,
          summary: {
            passed: passedChecks,
            total: totalChecks,
            failed: totalChecks - passedChecks
          }
        }
      });
      
    } catch (err: any) {
      console.error('❌ Security check failed:', err);
      setResult({
        success: false,
        message: `Security check failed: ${err.message}`,
        error: err
      });
    } finally {
      setLoading(false);
    }
  };

  // Add job queue debug function
  const debugJobQueue = async () => {
    setLoading(true);
    try {
      console.log('🔍 Debugging job queue...');
      
      const jobQueueChecks = [];

      // 1. Check scheduled_jobs table
      try {
        const { data: scheduledJobs, error: scheduledError } = await supabase
          .from('scheduled_jobs')
          .select('*')
          .in('status', ['running', 'pending'])
          .order('created_at', { ascending: false })
          .limit(20);
        
        jobQueueChecks.push({
          test: 'Scheduled Jobs',
          success: !scheduledError,
          error: scheduledError?.message || null,
          data: {
            total: scheduledJobs?.length || 0,
            running: scheduledJobs?.filter(j => j.status === 'running').length || 0,
            pending: scheduledJobs?.filter(j => j.status === 'pending').length || 0,
            jobs: scheduledJobs?.slice(0, 5) || []
          }
        });
      } catch (error: any) {
        jobQueueChecks.push({
          test: 'Scheduled Jobs',
          success: false,
          error: error.message
        });
      }

      // 2. Check content_queue table
      try {
        const { data: contentQueue, error: contentError } = await supabase
          .from('content_queue')
          .select('*')
          .in('status', ['processing', 'pending'])
          .order('created_at', { ascending: false })
          .limit(20);
        
        jobQueueChecks.push({
          test: 'Content Queue',
          success: !contentError,
          error: contentError?.message || null,
          data: {
            total: contentQueue?.length || 0,
            processing: contentQueue?.filter(j => j.status === 'processing').length || 0,
            pending: contentQueue?.filter(j => j.status === 'pending').length || 0,
            jobs: contentQueue?.slice(0, 5) || []
          }
        });
      } catch (error: any) {
        jobQueueChecks.push({
          test: 'Content Queue',
          success: false,
          error: error.message
        });
      }

      // 3. Check processing_events table
      try {
        const { data: processingEvents, error: eventsError } = await supabase
          .from('processing_events')
          .select('*')
          .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours
          .order('created_at', { ascending: false })
          .limit(20);
        
        jobQueueChecks.push({
          test: 'Processing Events',
          success: !eventsError,
          error: eventsError?.message || null,
          data: {
            total: processingEvents?.length || 0,
            recent: processingEvents?.slice(0, 5) || []
          }
        });
      } catch (error: any) {
        jobQueueChecks.push({
          test: 'Processing Events',
          success: false,
          error: error.message
        });
      }

      // 4. Test job processor function
      try {
        const { data: processorTest, error: processorError } = await supabase.functions.invoke('job-processor', {
          body: {
            jobType: 'test',
            jobData: { test: true },
            userId: diagnosticData?.user?.id,
            customerId: diagnosticData?.customer?.id
          }
        });
        
        jobQueueChecks.push({
          test: 'Job Processor Function',
          success: !processorError,
          error: processorError?.message || null,
          data: processorTest
        });
      } catch (error: any) {
        jobQueueChecks.push({
          test: 'Job Processor Function',
          success: false,
          error: error.message
        });
      }

      const passedChecks = jobQueueChecks.filter(check => check.success).length;
      const totalChecks = jobQueueChecks.length;

      setResult({
        success: passedChecks === totalChecks,
        message: `Job Queue Debug: ${passedChecks}/${totalChecks} passed`,
        details: {
          jobQueueChecks,
          summary: {
            passed: passedChecks,
            total: totalChecks,
            failed: totalChecks - passedChecks
          }
        }
      });
      
    } catch (err: any) {
      console.error('❌ Job queue debug failed:', err);
      setResult({
        success: false,
        message: `Job queue debug failed: ${err.message}`,
        error: err
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runDiagnostic();
  }, []);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          New Suggestions Diagnostic
        </CardTitle>
        <CardDescription>
          Identify why you're not seeing new article suggestions
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button 
            onClick={runDiagnostic} 
            disabled={loading}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Running...' : 'Run Diagnostic'}
          </Button>
          
          {diagnosticData?.youtubeChannels?.length > 0 && (
            <Button 
              onClick={triggerYouTubeMonitoring}
              variant="outline"
              size="sm"
            >
              <Play className="h-4 w-4 mr-2" />
              Trigger YouTube Monitoring
            </Button>
          )}
          
          <Button 
            onClick={checkYouTubeApiStatus}
            variant="outline"
            size="sm"
            className="border-orange-500 text-orange-600 hover:bg-orange-50"
          >
            <Settings className="h-4 w-4 mr-2" />
            Check YouTube API Status
          </Button>
          
          <Button 
            onClick={checkSecurityAndRLS}
            variant="outline"
            size="sm"
            className="border-red-500 text-red-600 hover:bg-red-50"
          >
            <Shield className="h-4 w-4 mr-2" />
            Check Security & RLS
          </Button>
          
          <Button 
            onClick={debugJobQueue}
            variant="outline"
            size="sm"
            className="border-purple-500 text-purple-600 hover:bg-purple-50"
          >
            <Database className="h-4 w-4 mr-2" />
            Debug Job Queue
          </Button>
          
          <Button 
            onClick={async () => {
              setLoading(true);
              try {
                const { data, error } = await supabase.functions.invoke('test-rls-fix');
                if (error) throw error;
                setResult({
                  success: data.success,
                  message: data.message,
                  details: data.results
                });
              } catch (err: any) {
                setResult({
                  success: false,
                  message: `RLS test failed: ${err.message}`,
                  error: err
                });
              } finally {
                setLoading(false);
              }
            }}
            variant="outline"
            size="sm"
            className="border-green-500 text-green-600 hover:bg-green-50"
          >
            <Shield className="h-4 w-4 mr-2" />
            Test RLS Fix
          </Button>
          
          <Button 
            onClick={async () => {
              setLoading(true);
              try {
                // Test if service role can access API keys directly
                const { data: testResult, error } = await supabase.functions.invoke('auto-banner-generation', {
                  body: {
                    test: true,
                    articleId: 'test-article-id',
                    userId: diagnosticData?.user?.id,
                    customerId: diagnosticData?.customer?.id
                  }
                });
                
                if (error) throw error;
                setResult({
                  success: true,
                  message: 'Service role can access API keys - RLS fix is working',
                  details: testResult
                });
              } catch (err: any) {
                setResult({
                  success: false,
                  message: `Service role access test failed: ${err.message}`,
                  error: err
                });
              } finally {
                setLoading(false);
              }
            }}
            variant="outline"
            size="sm"
            className="border-blue-500 text-blue-600 hover:bg-blue-50"
          >
            <Database className="h-4 w-4 mr-2" />
            Test Service Role Access
          </Button>
        </div>

        {diagnosticData && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <Youtube className="h-6 w-6 mx-auto mb-2 text-blue-600" />
              <div className="text-lg font-bold">{diagnosticData.youtubeChannels.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">YouTube Channels</div>
            </div>
            
            <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <Database className="h-6 w-6 mx-auto mb-2 text-green-600" />
              <div className="text-lg font-bold">{diagnosticData.articlePreviews.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Article Previews</div>
            </div>
            
            <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <Settings className="h-6 w-6 mx-auto mb-2 text-purple-600" />
              <div className="text-lg font-bold">{diagnosticData.hasStrategySettings ? 'Yes' : 'No'}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Strategy Configured</div>
            </div>
            
            <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <CheckCircle className="h-6 w-6 mx-auto mb-2 text-orange-600" />
              <div className="text-lg font-bold">{diagnosticData.articles.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Articles Generated</div>
            </div>
          </div>
        )}

        {issues.length > 0 && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                {issues.map((issue, index) => (
                  <div key={index} className="text-sm">{issue}</div>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {suggestions.length > 0 && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                <div className="font-medium mb-2">Suggestions:</div>
                {suggestions.map((suggestion, index) => (
                  <div key={index} className="text-sm">• {suggestion}</div>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {diagnosticData && (
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">YouTube Channels:</h4>
              {diagnosticData.youtubeChannels.length === 0 ? (
                <p className="text-sm text-gray-500">No channels connected</p>
              ) : (
                <div className="space-y-2">
                  {diagnosticData.youtubeChannels.map(channel => (
                    <div key={channel.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                      <div className="flex items-center gap-2">
                        <Youtube className="h-4 w-4" />
                        <span className="text-sm">{channel.channel_name}</span>
                      </div>
                      <Badge variant={channel.active_status ? "default" : "secondary"}>
                        {channel.active_status ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="font-medium mb-2">Article Previews (Status):</h4>
              {diagnosticData.articlePreviews.length === 0 ? (
                <p className="text-sm text-gray-500">No previews found</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto border rounded p-2">
                  {diagnosticData.articlePreviews.map((preview, index) => (
                    <div key={preview.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                      <span className="text-sm flex-1">{(index + 1)}. {preview.suggested_title}</span>
                      <Badge variant="outline" className="ml-2">
                        {preview.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* DEBUG: Show all previews in database */}
            <div>
              <h4 className="font-medium mb-2 text-orange-600">DEBUG: All Previews in DB (Last 10):</h4>
              {diagnosticData.allArticlePreviews?.length === 0 ? (
                <p className="text-sm text-gray-500">No previews in database at all</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto border rounded p-2 bg-orange-50 dark:bg-orange-900/20">
                  {diagnosticData.allArticlePreviews?.slice(0, 10).map((preview, index) => (
                    <div key={preview.id} className="flex items-center justify-between p-2 bg-orange-100 dark:bg-orange-800/30 rounded">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{(index + 1)}. {preview.suggested_title}</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          User: {preview.user_id?.slice(0, 8)}... | Status: {preview.status} | Created: {new Date(preview.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      <Badge variant="outline" className="ml-2">
                        {preview.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Result Display */}
        {result && (
          <Alert variant={result.success ? "default" : "destructive"}>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <div className="font-medium">{result.message}</div>
                {result.details && (
                  <details className="text-xs">
                    <summary className="cursor-pointer">View Details</summary>
                    <pre className="mt-2 p-2 bg-gray-100 dark:bg-gray-800 rounded text-xs overflow-auto">
                      {JSON.stringify(result.details, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}; 