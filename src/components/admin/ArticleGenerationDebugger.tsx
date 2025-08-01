import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Play,
  Key,
  Database,
  Bug
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { validateOpenAIApiKey, validateAnthropicApiKey } from '@/utils/apiValidation';

interface Article {
  id: string;
  title: string;
  status: string;
  workflow_stage: string;
  created_at: string;
  updated_at: string;
  preview_id?: string;
}

interface ApiKeyStatus {
  openai: {
    configured: boolean;
    testable: boolean;
    error: string | null;
  };
  claude: {
    configured: boolean;
    testable: boolean;
    error: string | null;
  };
}

const ArticleGenerationDebugger = () => {
  const [isTesting, setIsTesting] = useState(false);
  const [isRetrying, setIsRetrying] = useState<string | null>(null);
  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus | null>(null);

  // Get articles with generation issues
  const { data: failedArticles, refetch: refetchArticles } = useQuery({
    queryKey: ['failed-articles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .in('status', ['error', 'queued'])
        .in('workflow_stage', ['generation_failed', 'queued_for_generation'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Article[];
    },
    retry: false
  });

  // Get owner configuration for API keys
  const { data: ownerConfig } = useQuery({
    queryKey: ['ownerConfig'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('owner_config')
        .select('openai_api_key, claude_api_key')
        .eq('owner_user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    retry: false
  });

  const testApiKeys = async () => {
    setIsTesting(true);
    try {
      const status: ApiKeyStatus = {
        openai: {
          configured: false,
          testable: false,
          error: null
        },
        claude: {
          configured: false,
          testable: false,
          error: null
        }
      };

      // Test OpenAI API key
      if (ownerConfig?.openai_api_key) {
        status.openai.configured = true;
        try {
          const isValid = await validateOpenAIApiKey(ownerConfig.openai_api_key);
          status.openai.testable = isValid;
          if (!isValid) {
            status.openai.error = 'OpenAI API key validation failed';
          }
        } catch (error: any) {
          status.openai.error = error.message;
        }
      } else {
        status.openai.error = 'OpenAI API key not configured';
      }

      // Test Claude API key
      if (ownerConfig?.claude_api_key) {
        status.claude.configured = true;
        try {
          const isValid = await validateAnthropicApiKey(ownerConfig.claude_api_key);
          status.claude.testable = isValid;
          if (!isValid) {
            status.claude.error = 'Claude API key validation failed';
          }
        } catch (error: any) {
          status.claude.error = error.message;
        }
      } else {
        status.claude.error = 'Claude API key not configured';
      }

      setApiKeyStatus(status);

      const anyWorking = status.openai.testable || status.claude.testable;
      if (anyWorking) {
        toast({
          title: "API Key Test Complete",
          description: "At least one AI service is working",
        });
      } else {
        toast({
          title: "API Key Test Complete",
          description: "No AI services are working - this will cause article generation to fail",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      toast({
        title: "API Key Test Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsTesting(false);
    }
  };

  const retryArticleGeneration = async (articleId: string) => {
    setIsRetrying(articleId);
    try {
      // Find the preview for this article
      const { data: article } = await supabase
        .from('articles')
        .select('preview_id')
        .eq('id', articleId)
        .single();

      if (article?.preview_id) {
        // Call the approve function again
        const { data, error } = await supabase.functions.invoke('approve-preview-standalone', {
          body: {
            previewId: article.preview_id
          }
        });

        if (error) throw error;

        toast({
          title: "Retry Initiated",
          description: data.message || "Article generation retry started",
        });

        // Refresh the articles list
        await refetchArticles();
      } else {
        throw new Error('No preview found for this article');
      }
    } catch (error: any) {
      toast({
        title: "Retry Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsRetrying(null);
    }
  };

  const getStatusColor = (status: string, stage: string) => {
    if (status === 'error' || stage === 'generation_failed') return 'destructive';
    if (status === 'queued' || stage === 'queued_for_generation') return 'warning';
    return 'default';
  };

  const getStatusText = (status: string, stage: string) => {
    if (status === 'error' || stage === 'generation_failed') return 'Generation Failed';
    if (status === 'queued' || stage === 'queued_for_generation') return 'Queued for Generation';
    return status;
  };

  return (
    <div className="space-y-6">
      {/* API Key Testing */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Key className="w-5 h-5 mr-2" />
            API Key Configuration Test
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={testApiKeys}
            disabled={isTesting}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isTesting ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <Key className="w-4 h-4 mr-2" />
                Test API Keys
              </>
            )}
          </Button>

          {apiKeyStatus && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* OpenAI Status */}
                <div className="bg-white/5 rounded-lg p-3">
                  <h4 className="text-white font-medium mb-2">OpenAI</h4>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Configured:</span>
                      <Badge variant={apiKeyStatus.openai.configured ? "default" : "destructive"}>
                        {apiKeyStatus.openai.configured ? "Yes" : "No"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Working:</span>
                      <Badge variant={apiKeyStatus.openai.testable ? "default" : "destructive"}>
                        {apiKeyStatus.openai.testable ? "Yes" : "No"}
                      </Badge>
                    </div>
                    {apiKeyStatus.openai.error && (
                      <p className="text-red-400 text-xs mt-2">{apiKeyStatus.openai.error}</p>
                    )}
                  </div>
                </div>

                {/* Claude Status */}
                <div className="bg-white/5 rounded-lg p-3">
                  <h4 className="text-white font-medium mb-2">Claude</h4>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Configured:</span>
                      <Badge variant={apiKeyStatus.claude.configured ? "default" : "destructive"}>
                        {apiKeyStatus.claude.configured ? "Yes" : "No"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Working:</span>
                      <Badge variant={apiKeyStatus.claude.testable ? "default" : "destructive"}>
                        {apiKeyStatus.claude.testable ? "Yes" : "No"}
                      </Badge>
                    </div>
                    {apiKeyStatus.claude.error && (
                      <p className="text-red-400 text-xs mt-2">{apiKeyStatus.claude.error}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Summary */}
              <Alert className={(apiKeyStatus.openai.testable || apiKeyStatus.claude.testable) ? "border-green-500 bg-green-500/10" : "border-red-500 bg-red-500/10"}>
                {(apiKeyStatus.openai.testable || apiKeyStatus.claude.testable) ? (
                  <CheckCircle className="h-4 w-4 text-green-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                )}
                <AlertDescription className={(apiKeyStatus.openai.testable || apiKeyStatus.claude.testable) ? "text-green-300" : "text-red-300"}>
                  {(apiKeyStatus.openai.testable || apiKeyStatus.claude.testable) 
                    ? "✅ At least one AI service is working" 
                    : "❌ No AI services are working - this will cause article generation to fail"
                  }
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Failed Articles */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Bug className="w-5 h-5 mr-2" />
            Failed Article Generations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {failedArticles && failedArticles.length > 0 ? (
            <div className="space-y-3">
              {failedArticles.map((article) => (
                <div key={article.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="text-white font-medium">{article.title}</p>
                      <p className="text-gray-400 text-sm">
                        Created: {new Date(article.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={getStatusColor(article.status, article.workflow_stage)}>
                      {getStatusText(article.status, article.workflow_stage)}
                    </Badge>
                    <Button
                      onClick={() => retryArticleGeneration(article.id)}
                      disabled={isRetrying === article.id}
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      {isRetrying === article.id ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Retrying...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 mr-2" />
                          Retry
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-4">No failed article generations found</p>
          )}
        </CardContent>
      </Card>

      {/* Information Alert */}
      <Alert className="border-blue-500 bg-blue-500/10">
        <FileText className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          <strong>How to fix article generation issues:</strong><br/>
          1. Test API keys to ensure they're configured correctly<br/>
          2. Check that at least one AI service (OpenAI or Claude) is working<br/>
          3. Use the retry button to manually trigger article generation for failed articles<br/>
          4. Monitor the function logs for detailed error messages<br/>
          5. Configure API keys in Admin → API Keys if needed
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default ArticleGenerationDebugger; 