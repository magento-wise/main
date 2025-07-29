import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface FixResult {
  id: string;
  title: string;
  status: 'success' | 'error';
  message?: string;
  error?: string;
}

export const FixStuckArticles: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<FixResult[]>([]);
  const [lastRun, setLastRun] = useState<Date | null>(null);

  const fixStuckArticles = async () => {
    setIsLoading(true);
    setResults([]);

    try {
      console.log('🔧 Starting stuck articles fix...');

      // Get stuck articles (no content, in generation stages)
      const { data: stuckArticles, error: fetchError } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at')
        .in('workflow_stage', ['queued_for_generation', 'generating_full_article', 'generating_banner'])
        .is('content', null)
        .order('created_at', { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      console.log(`Found ${stuckArticles?.length || 0} stuck articles`);

      const fixResults: FixResult[] = [];

      // Process each stuck article
      for (const article of stuckArticles || []) {
        try {
          console.log(`Processing article: ${article.title} (${article.id})`);

          // Update to queued_for_generation to restart the process
          const { error: updateError } = await supabase
            .from('articles')
            .update({
              workflow_stage: 'queued_for_generation',
              status: 'pending'
            })
            .eq('id', article.id);

          if (updateError) {
            console.error(`Error updating article ${article.id}:`, updateError);
            fixResults.push({
              id: article.id,
              title: article.title,
              status: 'error',
              error: updateError.message
            });
            continue;
          }

          // Trigger the generation process
          const { error: invokeError } = await supabase.functions.invoke('generate-articles', {
            body: { article_id: article.id }
          });

          if (invokeError) {
            console.error(`Error invoking generation for ${article.id}:`, invokeError);
            fixResults.push({
              id: article.id,
              title: article.title,
              status: 'error',
              error: invokeError.message
            });
          } else {
            fixResults.push({
              id: article.id,
              title: article.title,
              status: 'success',
              message: 'Generation triggered'
            });
          }

          // Small delay between articles
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (error: any) {
          console.error(`Error processing article ${article.id}:`, error);
          fixResults.push({
            id: article.id,
            title: article.title,
            status: 'error',
            error: error.message
          });
        }
      }

      setResults(fixResults);
      setLastRun(new Date());

      console.log(`✅ Fix completed: ${fixResults.filter(r => r.status === 'success').length} successful, ${fixResults.filter(r => r.status === 'error').length} errors`);

    } catch (error: any) {
      console.error('Error in fix-stuck-articles:', error);
      setResults([{
        id: 'error',
        title: 'General Error',
        status: 'error',
        error: error.message
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const successCount = results.filter(r => r.status === 'success').length;
  const errorCount = results.filter(r => r.status === 'error').length;

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Fix Stuck Articles</span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fixStuckArticles}
              disabled={isLoading}
              className="border-slate-600 text-slate-300 hover:bg-slate-700/50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {isLoading ? 'Fixing...' : 'Fix Stuck Articles'}
            </Button>
            {lastRun && (
              <span className="text-xs text-slate-400">
                {lastRun.toLocaleTimeString()}
              </span>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {results.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <span className="text-green-400">{successCount} successful</span>
              </div>
              {errorCount > 0 && (
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-red-400">{errorCount} errors</span>
                </div>
              )}
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {results.map((result, index) => (
                <div
                  key={result.id}
                  className={`p-2 rounded text-xs ${
                    result.status === 'success'
                      ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                      : 'bg-red-500/10 border border-red-500/30 text-red-400'
                  }`}
                >
                  <div className="font-medium">
                    {result.title}
                  </div>
                  <div className="text-slate-400">
                    {result.status === 'success' ? result.message : result.error}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {results.length === 0 && !isLoading && (
          <div className="text-slate-400 text-sm">
            Click "Fix Stuck Articles" to restart the generation process for articles with no content.
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 