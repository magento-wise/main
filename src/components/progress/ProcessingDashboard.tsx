
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import ProgressTracker from './ProgressTracker';
import { Clock, CheckCircle, AlertCircle, FileText } from 'lucide-react';

interface Article {
  id: string;
  title: string;
  status: string;
  created_at: string;
  customer_id: string;
}

interface ProcessingStats {
  pending: number;
  processing: number;
  completed: number;
  error: number;
}

const ProcessingDashboard: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [stats, setStats] = useState<ProcessingStats>({
    pending: 0,
    processing: 0,
    completed: 0,
    error: 0
  });
  const [activeTab, setActiveTab] = useState('processing');
  const [isLoading, setIsLoading] = useState(true);

  const fetchArticles = async () => {
    try {
      // Get current user's customer ID
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Fetch articles with processing events
      const { data: articlesData, error } = await supabase
        .from('articles')
        .select(`
          id,
          title,
          status,
          created_at,
          customer_id
        `)
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setArticles(articlesData || []);

      // Calculate stats
      const newStats = {
        pending: 0,
        processing: 0,
        completed: 0,
        error: 0
      };

      articlesData?.forEach((article) => {
        if (article.status === 'pending') newStats.pending++;
        else if (article.status === 'generating') newStats.processing++;
        else if (article.status === 'published') newStats.completed++;
        else newStats.error++;
      });

      setStats(newStats);
    } catch (error) {
      console.error('Error fetching articles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'processing':
        return <FileText className="w-4 h-4 text-blue-500" />;
      case 'published':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
  };

  const filterArticlesByStatus = (status: string) => {
    switch (status) {
      case 'processing':
        return articles.filter(a => a.status === 'pending' || a.status === 'processing');
      case 'completed':
        return articles.filter(a => a.status === 'published');
      case 'all':
      default:
        return articles;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-yellow-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">In Queue</p>
                <p className="text-2xl font-bold">{stats.pending}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">Processing</p>
                <p className="text-2xl font-bold">{stats.processing}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold">{stats.completed}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">Errors</p>
                <p className="text-2xl font-bold">{stats.error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Article Progress Tracking */}
      <Card>
        <CardHeader>
          <CardTitle>Article Progress</CardTitle>
          <CardDescription>
            Track your articles through the production pipeline
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="processing">Processing ({stats.pending + stats.processing})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({stats.completed})</TabsTrigger>
              <TabsTrigger value="all">All Articles ({articles.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="processing" className="mt-6">
              <div className="space-y-4">
                {filterArticlesByStatus('processing').length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No articles currently processing
                  </div>
                ) : (
                  filterArticlesByStatus('processing').map((article) => (
                    <ProgressTracker
                      key={article.id}
                      articleId={article.id}
                      customerId={article.customer_id}
                      title={article.title}
                      compact={false}
                    />
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="completed" className="mt-6">
              <div className="space-y-4">
                {filterArticlesByStatus('completed').length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No completed articles yet
                  </div>
                ) : (
                  filterArticlesByStatus('completed').map((article) => (
                    <div key={article.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(article.status)}
                        <div>
                          <h4 className="font-medium">{article.title}</h4>
                          <p className="text-sm text-gray-500">
                            Completed {new Date(article.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant="default">Published</Badge>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="all" className="mt-6">
              <div className="space-y-4">
                {articles.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No articles found
                  </div>
                ) : (
                  articles.map((article) => (
                    <div key={article.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(article.status)}
                        <div>
                          <h4 className="font-medium">{article.title}</h4>
                          <p className="text-sm text-gray-500">
                            Created {new Date(article.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant={article.status === 'published' ? 'default' : 'secondary'}>
                        {article.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProcessingDashboard;
