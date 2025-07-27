import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Database, 
  Clock, 
  AlertTriangle,
  RefreshCw,
  FileText,
  Calendar
} from 'lucide-react';

interface ArticleData {
  id: string;
  title: string;
  workflow_stage: string;
  status: string;
  created_at: string;
  updated_at: string;
  full_article_generated_at: string;
  final_approval_at: string;
  published_at: string;
  content: boolean;
  featured_image_url: string;
}

interface StageCount {
  stage: string;
  count: number;
  articles: ArticleData[];
}

export default function ArticleCountInvestigation() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [stageCounts, setStageCounts] = useState<StageCount[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [customerId, setCustomerId] = useState<string>('');
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const getWorkflowStage = (article: ArticleData): string => {
    // Same logic as in useContentWorkflowData
    if (!article.workflow_stage) {
      if (article.content && article.full_article_generated_at) {
        return 'awaiting_final_approval';
      }
      return 'processing';
    }

    switch (article.workflow_stage) {
      case 'queued_for_generation':
      case 'generating_full_article':
        return 'processing';
      
      case 'awaiting_final_approval':
      // case 'awaiting_banner_approval': // Stage removed - consolidated into awaiting_final_approval
      case 'generating_banner':
        return 'awaiting_final_approval';
      
      case 'publishing':
      case 'queued_for_publishing':
        return 'publishing_queue';
      
      case 'published':
        return 'published';
      
      default:
        if (article.content && article.full_article_generated_at) {
          return 'awaiting_final_approval';
        }
        return 'processing';
    }
  };

  const investigateArticleCounts = async () => {
    if (!user) {
      console.log('❌ No user found');
      return;
    }
    
    setLoading(true);
    
    try {
      console.log('🔍 Starting investigation for user:', user.id);
      
      // Get customer ID with detailed logging
      console.log('📊 Querying customers table...');
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id, email, full_name')
        .eq('user_id', user.id)
        .single();

      console.log('📊 Customer query result:', { customer, customerError });

      if (customerError) {
        console.error('❌ Customer error:', customerError);
        throw new Error(`Customer query failed: ${customerError.message}`);
      }

      if (!customer) {
        console.error('❌ No customer found for user_id:', user.id);
        throw new Error('Customer not found');
      }

      console.log('✅ Found customer:', customer);
      setCustomerId(customer.id);

      // Get ALL articles with detailed information and logging
      console.log('📊 Querying articles table for customer_id:', customer.id);
      
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
         .select(`
           id,
           title,
           workflow_stage,
           status,
           created_at,
           full_article_generated_at,
           final_approval_at,
           published_at,
           content,
           featured_image_url,
           customer_id
         `)
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });

      console.log('📊 Articles query result:', { 
        articlesCount: articles?.length || 0, 
        articlesError,
        sampleArticles: articles?.slice(0, 3)
      });

      if (articlesError) {
        console.error('❌ Articles error:', articlesError);
        throw new Error(`Articles query failed: ${articlesError.message}`);
      }

      console.log('🔍 Raw articles data:', articles);
      
      // Also check if there are ANY articles in the table (debugging)
      console.log('🔍 Checking total articles in database...');
      const { data: allArticles, error: allArticlesError } = await supabase
        .from('articles')
        .select('id, customer_id, title')
        .limit(10);
      
      console.log('📊 Sample of all articles in DB:', { 
        totalSample: allArticles?.length || 0, 
        sampleData: allArticles,
        error: allArticlesError 
      });
      
      // Also check article_previews for comparison
      console.log('🔍 Checking article_previews...');
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('id, suggested_title, status, user_id')
        .eq('user_id', user.id)
        .limit(10);
      
      console.log('📊 Article previews:', { 
        previewsCount: previews?.length || 0, 
        previewsData: previews,
        error: previewsError 
      });

      // Process articles and group by determined stage
      const stageGroups: { [key: string]: ArticleData[] } = {};
      
      articles?.forEach(article => {
        const processedArticle: ArticleData = {
          id: article.id,
          title: article.title,
          workflow_stage: article.workflow_stage,
          status: article.status,
          created_at: article.created_at,
          updated_at: article.created_at,
          full_article_generated_at: article.full_article_generated_at || '',
          final_approval_at: article.final_approval_at || '',
          published_at: article.published_at || '',
          content: !!article.content,
          featured_image_url: article.featured_image_url || ''
        };
        
        const determinedStage = getWorkflowStage(processedArticle);
        
        if (!stageGroups[determinedStage]) {
          stageGroups[determinedStage] = [];
        }
        
        stageGroups[determinedStage].push(processedArticle);
      });

      // Convert to stage counts
      const counts: StageCount[] = Object.entries(stageGroups).map(([stage, articles]) => ({
        stage,
        count: articles.length,
        articles
      }));

      // Add empty stages
      const allStages = ['processing', 'awaiting_final_approval', 'publishing_queue', 'published'];
      allStages.forEach(stage => {
        if (!counts.find(c => c.stage === stage)) {
          counts.push({ stage, count: 0, articles: [] });
        }
      });

      // Sort by stage order
      const stageOrder = ['processing', 'awaiting_final_approval', 'publishing_queue', 'published'];
      counts.sort((a, b) => stageOrder.indexOf(a.stage) - stageOrder.indexOf(b.stage));

      setStageCounts(counts);
      setTotalArticles(articles?.length || 0);
      setLastChecked(new Date());

      console.log('📊 Stage analysis:', counts);

    } catch (error) {
      console.error('❌ Investigation failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      investigateArticleCounts();
    }
  }, [user]);

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'processing': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'awaiting_final_approval': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'publishing_queue': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'published': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStageName = (stage: string) => {
    switch (stage) {
      case 'processing': return 'Processing';
      case 'awaiting_final_approval': return 'Awaiting Final Approval';
      case 'publishing_queue': return 'Publishing Queue';
      case 'published': return 'Published';
      default: return stage;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Search className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-3xl font-bold">Article Count Investigation</h1>
          <p className="text-muted-foreground">
            Investigate why article counts changed in Awaiting Final Approval
          </p>
        </div>
      </div>

      <Alert className="bg-yellow-50 border-yellow-200">
        <AlertTriangle className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="text-yellow-800">
          <div className="space-y-2">
            <strong>🔍 Investigation Purpose:</strong>
            <ul className="text-sm space-y-1 ml-4">
              <li>• Check current article counts by stage</li>
              <li>• Analyze workflow_stage values in database</li>
              <li>• Compare with expected "Awaiting Final Approval" count</li>
              <li>• Identify where the 26 missing articles went</li>
            </ul>
          </div>
        </AlertDescription>
      </Alert>

      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Customer ID: {customerId || 'Loading...'}
          </Badge>
          <Badge variant="outline" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Total Articles: {totalArticles}
          </Badge>
          {lastChecked && (
            <Badge variant="outline" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Last Checked: {lastChecked.toLocaleTimeString()}
            </Badge>
          )}
        </div>
        <Button 
          onClick={investigateArticleCounts} 
          disabled={loading}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Investigating...' : 'Refresh Investigation'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stageCounts.map((stageCount) => (
          <Card key={stageCount.stage} className="border-2">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">{getStageName(stageCount.stage)}</CardTitle>
                <Badge className={getStageColor(stageCount.stage)}>
                  {stageCount.count}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {stageCount.articles.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Recent Articles:</h4>
                  {stageCount.articles.slice(0, 3).map((article) => (
                    <div key={article.id} className="p-2 bg-muted rounded text-xs">
                      <div className="font-medium truncate" title={article.title}>
                        {article.title}
                      </div>
                      <div className="text-muted-foreground mt-1">
                        <div>DB Stage: {article.workflow_stage || 'null'}</div>
                        <div>Status: {article.status}</div>
                        <div>Has Content: {article.content ? 'Yes' : 'No'}</div>
                        <div>Created: {new Date(article.created_at).toLocaleDateString()}</div>
                      </div>
                    </div>
                  ))}
                  {stageCount.articles.length > 3 && (
                    <div className="text-xs text-muted-foreground">
                      +{stageCount.articles.length - 3} more articles
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  No articles in this stage
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Detailed Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-2">Stage Mapping Logic:</h4>
              <div className="text-sm space-y-1 font-mono bg-muted p-3 rounded">
                <div>queued_for_generation → processing</div>
                <div>generating_full_article → processing</div>
                <div>awaiting_final_approval → awaiting_final_approval</div>
                <div>awaiting_banner_approval → awaiting_final_approval (STAGE REMOVED)</div>
                <div>generating_banner → awaiting_final_approval</div>
                <div>publishing → publishing_queue</div>
                <div>published → published</div>
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-2">Investigation Questions:</h4>
              <div className="text-sm space-y-1">
                <div>• Did articles move from awaiting_final_approval to another stage?</div>
                <div>• Are there articles with unexpected workflow_stage values?</div>
                <div>• Did the stage mapping logic change recently?</div>
                <div>• Are articles being auto-processed to the next stage?</div>
              </div>
            </div>
          </div>
          
          <Alert className="bg-blue-50 border-blue-200">
            <Calendar className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>Next Steps:</strong> Compare these results with yesterday's data to identify what changed.
              Look for articles that moved from "awaiting_final_approval" to other stages.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}