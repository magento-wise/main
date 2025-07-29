import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  FileText, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Play,
  Database,
  Settings,
  Zap,
  ArrowRight
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface PipelineData {
  articles: any[];
  previews: any[];
  stuckArticles: any[];
  workflowStages: any[];
  processingEvents: any[];
}

export const ArticlePipelineDiagnostic = () => {
  const [pipelineData, setPipelineData] = useState<PipelineData | null>(null);
  const [loading, setLoading] = useState(false);
  const [issues, setIssues] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);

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

      // Get all articles
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });

      if (articlesError) {
        setIssues(['❌ Error fetching articles']);
        return;
      }

      // Get all article previews
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (previewsError) {
        setIssues(['❌ Error fetching article previews']);
        return;
      }

      // Get processing events
      const { data: processingEvents, error: eventsError } = await supabase
        .from('processing_events')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });

      if (eventsError) {
        console.log('No processing events found');
      }

      // Analyze stuck articles (articles that haven't progressed in 24 hours)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const stuckArticles = articles?.filter(article => {
        const lastUpdate = new Date(article.enhanced_at || article.created_at);
        return lastUpdate < oneDayAgo && article.workflow_stage !== 'published';
      }) || [];

      // Group articles by workflow stage
      const workflowStages = articles?.reduce((acc, article) => {
        const stage = article.workflow_stage || 'unknown';
        if (!acc[stage]) acc[stage] = [];
        acc[stage].push(article);
        return acc;
      }, {} as any) || {};

      const data: PipelineData = {
        articles: articles || [],
        previews: previews || [],
        stuckArticles,
        workflowStages,
        processingEvents: processingEvents || []
      };

      setPipelineData(data);

      // Analyze issues
      const newIssues: string[] = [];
      const newSuggestions: string[] = [];

      // Check for stuck articles
      if (stuckArticles.length > 0) {
        newIssues.push(`⚠️ ${stuckArticles.length} articles stuck for over 24 hours`);
        newSuggestions.push('Force restart article generation for stuck articles');
      }

      // Check workflow stage distribution
      Object.entries(workflowStages).forEach(([stage, articles]: [string, any]) => {
        if (stage === 'queued_for_generation' && articles.length > 0) {
          newIssues.push(`⚠️ ${articles.length} articles stuck in generation queue`);
          newSuggestions.push('Trigger article generation for queued articles');
        }
        if (stage === 'awaiting_final_approval' && articles.length > 0) {
          newSuggestions.push(`${articles.length} articles ready for final approval`);
        }
      });

      // Check for processing events
      if (!processingEvents || processingEvents.length === 0) {
        newIssues.push('⚠️ No recent processing events found');
        newSuggestions.push('Check if article generation is working');
      }

      setIssues(newIssues);
      setSuggestions(newSuggestions);

    } catch (error: any) {
      console.error('Pipeline diagnostic error:', error);
      setIssues(['❌ Diagnostic failed: ' + error.message]);
    } finally {
      setLoading(false);
    }
  };

  const forceRestartGeneration = async () => {
    if (!pipelineData?.stuckArticles || pipelineData.stuckArticles.length === 0) return;

    try {
      toast({
        title: "Restarting Generation",
        description: "Force restarting article generation for stuck articles...",
      });

      // Restart generation for stuck articles
      for (const article of pipelineData.stuckArticles) {
        const { error } = await supabase.functions.invoke('unified-article-generation', {
          body: {
            user_id: article.user_id,
            customer_id: article.customer_id,
            article_id: article.id,
            force_restart: true
          }
        });

        if (error) {
          console.error(`Failed to restart generation for article ${article.id}:`, error);
        }
      }

      toast({
        title: "Generation Restarted",
        description: "Successfully restarted article generation for stuck articles.",
      });

      // Re-run diagnostic
      setTimeout(runDiagnostic, 2000);

    } catch (error: any) {
      console.error('Force restart error:', error);
      toast({
        title: "Restart Failed",
        description: error.message || "Failed to restart article generation",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    runDiagnostic();
  }, []);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          Article Pipeline Diagnostic
        </CardTitle>
        <CardDescription>
          Check article processing pipeline and identify stuck articles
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
          
          {pipelineData?.stuckArticles && pipelineData.stuckArticles.length > 0 && (
            <Button 
              onClick={forceRestartGeneration}
              variant="outline"
              size="sm"
            >
              <Play className="h-4 w-4 mr-2" />
              Force Restart Generation
            </Button>
          )}
        </div>

        {pipelineData && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <FileText className="h-6 w-6 mx-auto mb-2 text-blue-600" />
              <div className="text-lg font-bold">{pipelineData.articles.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Total Articles</div>
            </div>
            
            <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <Clock className="h-6 w-6 mx-auto mb-2 text-red-600" />
              <div className="text-lg font-bold">{pipelineData.stuckArticles.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Stuck Articles</div>
            </div>
            
            <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <Database className="h-6 w-6 mx-auto mb-2 text-green-600" />
              <div className="text-lg font-bold">{pipelineData.processingEvents.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Processing Events</div>
            </div>
            
            <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <Settings className="h-6 w-6 mx-auto mb-2 text-purple-600" />
              <div className="text-lg font-bold">{Object.keys(pipelineData.workflowStages).length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Workflow Stages</div>
            </div>
          </div>
        )}

        {/* Workflow Stage Breakdown */}
        {pipelineData && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Workflow Stage Distribution:</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {Object.entries(pipelineData.workflowStages).map(([stage, articles]: [string, any]) => (
                <div key={stage} className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-xs">
                  <div className="font-medium">{stage}</div>
                  <div className="text-gray-600 dark:text-gray-400">{articles.length} articles</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Issues and Suggestions */}
        {issues.length > 0 && (
          <Alert>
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
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Suggestions:</h4>
            <div className="space-y-1">
              {suggestions.map((suggestion, index) => (
                <div key={index} className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                  <ArrowRight className="h-3 w-3 mr-1" />
                  {suggestion}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stuck Articles List */}
        {pipelineData?.stuckArticles && pipelineData.stuckArticles.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Stuck Articles:</h4>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {pipelineData.stuckArticles.map((article) => (
                <div key={article.id} className="text-xs p-2 bg-red-50 dark:bg-red-900/20 rounded">
                  <div className="font-medium">{article.title}</div>
                  <div className="text-gray-600 dark:text-gray-400">
                    Stage: {article.workflow_stage} | Updated: {new Date(article.updated_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 