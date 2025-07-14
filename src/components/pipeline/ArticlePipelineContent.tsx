
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import PipelineStatusRow from './PipelineStatusRow';

interface Article {
  id: string;
  title: string;
  status: string;
  workflow_stage: string;
  created_at: string;
  customer_id: string;
}

const ArticlePipelineContent = () => {
  const { user } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchArticles = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (!user) return;

      // Get current user's customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Fetch articles that are currently being processed
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select('id, title, status, workflow_stage, created_at, customer_id')
        .eq('customer_id', customer.id)
        .in('workflow_stage', ['queued_for_generation', 'generating_full_article', 'awaiting_final_approval', 'awaiting_banner_approval'])
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      setArticles(articlesData || []);
    } catch (err) {
      console.error('Error fetching articles:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch articles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [user]);

  const getStatusStats = () => {
    const stats = {
      input: 0,
      analysis: 0,
      approval: 0,
      generation: 0,
      enhancement: 0,
      complete: 0
    };

    articles.forEach(article => {
      switch (article.workflow_stage) {
        case 'queued_for_generation':
          stats.input++;
          break;
        case 'generating_full_article':
          stats.generation++;
          break;
        case 'awaiting_final_approval':
          stats.approval++;
          break;
        case 'awaiting_banner_approval':
          stats.enhancement++;
          break;
        case 'published':
          stats.complete++;
          break;
        default:
          stats.input++;
      }
    });

    return stats;
  };

  const stats = getStatusStats();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/10 rounded w-1/4"></div>
          <div className="h-4 bg-white/10 rounded w-1/2"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-white/10 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white">Article Processing Pipeline</h2>
          <p className="text-gray-300 mt-2">
            Monitor the real-time status of your articles through the processing pipeline
          </p>
        </div>
        <Button 
          onClick={fetchArticles} 
          disabled={isLoading}
          variant="outline"
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Pipeline Stats */}
      <div className="grid grid-cols-6 gap-4">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-400">{stats.input}</div>
            <div className="text-sm text-gray-300">Input</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-400">{stats.analysis}</div>
            <div className="text-sm text-gray-300">Analysis</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-400">{stats.approval}</div>
            <div className="text-sm text-gray-300">Approval</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-400">{stats.generation}</div>
            <div className="text-sm text-gray-300">Generation</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-indigo-400">{stats.enhancement}</div>
            <div className="text-sm text-gray-300">Enhancement</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-400">{stats.complete}</div>
            <div className="text-sm text-gray-300">Complete</div>
          </CardContent>
        </Card>
      </div>

      {/* Articles Pipeline List */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Processing Articles</CardTitle>
          <CardDescription className="text-gray-300">
            Articles currently in the processing pipeline ({articles.length} total)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="text-red-400 text-center py-4">
              Error: {error}
            </div>
          )}
          
          {articles.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400">No articles currently being processed</p>
            </div>
          ) : (
            <div className="space-y-4">
              {articles.map((article) => (
                <PipelineStatusRow
                  key={article.id}
                  article={article}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ArticlePipelineContent;
