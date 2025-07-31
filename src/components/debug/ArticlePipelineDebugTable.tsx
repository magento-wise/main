import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, AlertTriangle, CheckCircle, Clock, FileText, Send, Play, Edit, Eye, ChevronDown, ChevronRight, AlertCircle, Image, Upload, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface ArticleData {
  id: string;
  title: string;
  workflow_stage: string;
  status: string;
  created_at: string;
  table_name: string;
  content_length?: number;
  has_content?: boolean;
}

interface StageInfo {
  name: string;
  table_name: string;
  field_name: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}

export const ArticlePipelineDebugTable: React.FC = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState(new Date());
  const [articlesByStage, setArticlesByStage] = useState<Record<string, ArticleData[]>>({});
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [lastUpdateTimes, setLastUpdateTimes] = useState<Record<string, Date>>({});
  const [recentChanges, setRecentChanges] = useState<Record<string, boolean>>({});

  const stages: StageInfo[] = [
    {
      name: 'New Suggestions',
      table_name: 'article_previews',
      field_name: 'status = pending',
      icon: FileText,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10'
    },
    {
      name: 'Queued for Generation',
      table_name: 'articles',
      field_name: 'workflow_stage = queued_for_generation',
      icon: Clock,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10'
    },
    {
      name: 'Generating Full Article',
      table_name: 'articles',
      field_name: 'workflow_stage = generating_full_article',
      icon: Play,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10'
    },
    {
      name: 'Awaiting Final Approval',
      table_name: 'articles',
      field_name: 'workflow_stage = awaiting_final_approval',
      icon: Edit,
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10'
    },
    {
      name: 'Generating Banner',
      table_name: 'articles',
      field_name: 'workflow_stage = generating_banner',
      icon: Eye,
      color: 'text-pink-400',
      bgColor: 'bg-pink-500/10'
    },
    {
      name: 'Queued for Publishing',
      table_name: 'articles',
      field_name: 'workflow_stage = queued_for_publishing',
      icon: Send,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10'
    },
    {
      name: 'Published',
      table_name: 'articles',
      field_name: 'status = published',
      icon: CheckCircle,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10'
    }
  ];

  const fetchAllArticles = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Get customer_id for the current user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) {
        console.error('Error fetching customer:', customerError);
        return;
      }

      // Fetch from article_previews table
      console.log('🔍 Fetching previews for user:', user.id);
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('id, suggested_title, status, created_at')
        .eq('user_id', user.id)
        .in('status', ['pending', 'approved', 'generating']);

      if (previewsError) {
        console.error('Error fetching previews:', previewsError);
      } else {
        console.log('✅ Preview query successful, found:', previews?.length || 0, 'previews');
      }

      // Fetch from articles table using customer_id
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at, content')
        .eq('customer_id', customer.id);

      // Also check specifically for queued_for_generation articles
      const { data: queuedArticles, error: queuedError } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at, content')
        .eq('customer_id', customer.id)
        .eq('workflow_stage', 'queued_for_generation');

      if (queuedError) {
        console.error('Error fetching queued articles:', queuedError);
      } else {
        console.log('🔍 Found queued_for_generation articles:', queuedArticles?.length || 0);
      }

      if (articlesError) {
        console.error('Error fetching articles:', articlesError);
      }

      // Process and categorize articles
      const categorized: Record<string, ArticleData[]> = {};

      // Add previews
      if (previews) {
        console.log('🔍 Found previews:', previews.length);
        previews.forEach(preview => {
          console.log('📝 Preview:', {
            id: preview.id,
            suggested_title: preview.suggested_title,
            status: preview.status
          });
          
          const stage = preview.status === 'pending' ? 'New Suggestions' : 
                       preview.status === 'approved' ? 'Queued for Generation' : 'Awaiting Final Approval';
          
          console.log('🎯 Categorized to stage:', stage);
          
          if (!categorized[stage]) categorized[stage] = [];
          
          categorized[stage].push({
            ...preview,
            title: preview.suggested_title, // Use suggested_title as title
            workflow_stage: preview.status, // Map status to workflow_stage
            table_name: 'article_previews',
            content_length: 0,
            has_content: false
          });
        });
      } else {
        console.log('⚠️ No previews found');
      }

      // Add articles
      if (articles) {
        console.log('🔍 Found articles:', articles.length);
        articles.forEach(article => {
          console.log('📝 Article:', {
            id: article.id,
            title: article.title,
            workflow_stage: article.workflow_stage,
            status: article.status
          });
          
          let stage = 'Published';
          if (article.workflow_stage === 'queued_for_generation') stage = 'Queued for Generation';
          else if (article.workflow_stage === 'generating_full_article') stage = 'Generating Full Article';
          else if (article.workflow_stage === 'awaiting_final_approval') stage = 'Awaiting Final Approval';
          else if (article.workflow_stage === 'generating_banner') stage = 'Generating Banner';
          else if (article.workflow_stage === 'queued_for_publishing') stage = 'Queued for Publishing';
          else if (article.status === 'published') stage = 'Published';

          console.log('🎯 Article categorized to stage:', stage);
          
          if (!categorized[stage]) categorized[stage] = [];
          
          categorized[stage].push({
            ...article,
            table_name: 'articles',
            content_length: article.content?.length || 0,
            has_content: !!article.content
          });
        });
      }

      setArticlesByStage(categorized);
      
      // Check for recent changes in each stage
      Object.entries(categorized).forEach(([stageName, articles]) => {
        checkForRecentChanges(stageName, articles);
      });
      
      setLastChecked(new Date());
    } catch (error) {
      console.error('Error fetching articles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllArticles();
    const interval = setInterval(fetchAllArticles, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [user?.id]);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('he-IL', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const time = date.toLocaleTimeString('he-IL', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
    const dateStr = date.toLocaleDateString('he-IL', { 
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    return `${dateStr} ${time}`;
  };

  const getTotalArticles = () => {
    return Object.values(articlesByStage).reduce((total, articles) => total + articles.length, 0);
  };

  const getMaxArticlesCount = () => {
    return Math.max(...stages.map(stage => (articlesByStage[stage.name] || []).length), 1);
  };

  const toggleStageExpansion = (stageName: string) => {
    setExpandedStages(prev => ({
      ...prev,
      [stageName]: !prev[stageName]
    }));
  };

  const getStageProcessInfo = (stageName: string) => {
    switch (stageName) {
      case 'New Suggestions':
        return {
          description: 'Stage for creating new article suggestions',
          tables: ['youtube_channels', 'article_previews'],
          process: [
            '1. Scan enabled YouTube channels',
            '2. Identify new videos with minimum views',
            '3. Generate article title suggestion',
            '4. Save to article_previews with status=pending',
            '5. Wait for user approval'
          ],
          triggers: [
            'YouTube Monitor Function (schedule-youtube-monitor)',
            'Manual channel scan',
            'New video detection'
          ],
          conditions: [
            'Channel is active (active_status=true)',
            'Monitoring is enabled (monitoring_enabled=true)',
            'New video with views >= min_views_threshold',
            'No existing article for the same video'
          ],
          displayCondition: {
            field: 'status',
            value: 'pending',
            table: 'article_previews',
            description: 'Articles with status = pending'
          }
        };
      case 'Queued for Generation':
        return {
          description: 'Stage for articles waiting to be generated',
          tables: ['articles'],
          process: [
            '1. Article preview approved by user',
            '2. Move to articles table with workflow_stage=queued_for_generation',
            '3. Queue for AI content generation',
            '4. Wait for generation slot availability'
          ],
          triggers: [
            'User approval of article preview',
            'Manual generation trigger',
            'Bulk approval process'
          ],
          conditions: [
            'Preview status = approved',
            'No existing article for this preview',
            'Generation queue not full'
          ],
          displayCondition: {
            field: 'workflow_stage',
            value: 'queued_for_generation',
            table: 'articles',
            description: 'Articles with workflow_stage = queued_for_generation'
          }
        };
      case 'Generating Full Article':
        return {
          description: 'Stage for AI content generation in progress',
          tables: ['articles'],
          process: [
            '1. AI analyzes video content and transcript',
            '2. Generate comprehensive article content',
            '3. Apply SEO optimization',
            '4. Save to articles table with workflow_stage=generating_full_article'
          ],
          triggers: [
            'Generation queue processing',
            'Manual generation trigger',
            'Background job execution'
          ],
          conditions: [
            'Article in queued_for_generation stage',
            'AI service available',
            'Sufficient API credits'
          ],
          displayCondition: {
            field: 'workflow_stage',
            value: 'generating_full_article',
            table: 'articles',
            description: 'Articles with workflow_stage = generating_full_article'
          }
        };
      case 'Awaiting Final Approval':
        return {
          description: 'Stage for user review of generated article',
          tables: ['articles'],
          process: [
            '1. Article content generated successfully',
            '2. Move to workflow_stage=awaiting_final_approval',
            '3. Present to user for review',
            '4. Wait for user approval or rejection'
          ],
          triggers: [
            'Article generation completed',
            'Manual approval process',
            'Quality check passed'
          ],
          conditions: [
            'Article content exists',
            'Generation completed successfully',
            'User review required'
          ],
          displayCondition: {
            field: 'workflow_stage',
            value: 'awaiting_final_approval',
            table: 'articles',
            description: 'Articles with workflow_stage = awaiting_final_approval'
          }
        };
      case 'Generating Banner':
        return {
          description: 'Stage for banner image generation',
          tables: ['articles', 'article_banners'],
          process: [
            '1. Article approved by user',
            '2. Generate banner image using AI',
            '3. Save banner to article_banners table',
            '4. Update article with banner reference'
          ],
          triggers: [
            'Article approval',
            'Manual banner generation',
            'Banner generation queue'
          ],
          conditions: [
            'Article status = approved',
            'Banner generation enabled',
            'AI image service available'
          ],
          displayCondition: {
            field: 'workflow_stage',
            value: 'generating_banner',
            table: 'articles',
            description: 'Articles with workflow_stage = generating_banner'
          }
        };
      case 'Queued for Publishing':
        return {
          description: 'Stage for articles ready to be published',
          tables: ['articles'],
          process: [
            '1. Banner generation completed',
            '2. Move to workflow_stage=queued_for_publishing',
            '3. Queue for publishing process',
            '4. Wait for publishing slot'
          ],
          triggers: [
            'Banner generation completed',
            'Manual publishing trigger',
            'Publishing schedule'
          ],
          conditions: [
            'Article has banner',
            'All approvals completed',
            'Publishing queue available'
          ],
          displayCondition: {
            field: 'workflow_stage',
            value: 'queued_for_publishing',
            table: 'articles',
            description: 'Articles with workflow_stage = queued_for_publishing'
          }
        };
      case 'Published':
        return {
          description: 'Stage for successfully published articles',
          tables: ['articles'],
          process: [
            '1. Article published to target platform',
            '2. Update status to published',
            '3. Record publishing timestamp',
            '4. Archive for analytics'
          ],
          triggers: [
            'Publishing process completed',
            'Manual publishing',
            'Scheduled publishing'
          ],
          conditions: [
            'Article ready for publishing',
            'Publishing platform available',
            'All content approved'
          ],
          displayCondition: {
            field: 'status',
            value: 'published',
            table: 'articles',
            description: 'Articles with status = published'
          }
        };
      default:
        return null;
    }
  };

  const checkForRecentChanges = (stageName: string, articles: ArticleData[]) => {
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000); // 5 minutes ago
    
    const recentArticle = articles.find(article => {
      const articleTime = new Date(article.created_at);
      return articleTime > fiveMinutesAgo;
    });
    
    const hasRecentChanges = !!recentArticle;
    
    setRecentChanges(prev => ({
      ...prev,
      [stageName]: hasRecentChanges
    }));
    
    if (hasRecentChanges && recentArticle) {
      setLastUpdateTimes(prev => ({
        ...prev,
        [stageName]: new Date(recentArticle.created_at)
      }));
    }
  };

  const exportTableData = () => {
    const exportData = {
      exportTimestamp: new Date().toISOString(),
      user: {
        id: user?.id,
        email: user?.email
      },
      pipelineData: {
        stages: stages.map(stage => ({
          name: stage.name,
          table_name: stage.table_name,
          field_name: stage.field_name,
          articles_count: (articlesByStage[stage.name] || []).length,
          articles: articlesByStage[stage.name] || []
        })),
        totalArticles: getTotalArticles(),
        lastRefresh: lastChecked.toISOString()
      },
      processInfo: stages.map(stage => {
        const processInfo = getStageProcessInfo(stage.name);
        return {
          stage: stage.name,
          processInfo: processInfo
        };
      }).filter(item => item.processInfo !== null)
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `article-pipeline-debug-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Article Pipeline Debug Table</span>
          <div className="flex items-center gap-2">
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-blue-400" />}
            <Button onClick={fetchAllArticles} variant="outline" size="sm" className="border-white/30 text-white hover:bg-white/10">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button 
              onClick={exportTableData} 
              variant="outline" 
              size="sm" 
              className="border-green-500/30 text-green-400 hover:bg-green-500/10"
              title="Export table data as JSON"
            >
              <Download className="w-4 h-4" />
            </Button>
            <span className="text-xs text-slate-400">
              {lastChecked.toLocaleTimeString()}
            </span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-sm text-slate-300 mb-4">
          Total Articles: {getTotalArticles()} • Updates every 10 seconds
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-600">
                {/* Header row with stage names */}
                {stages.map((stage) => {
                  const articles = articlesByStage[stage.name] || [];
                  const Icon = stage.icon;
                  
                  return (
                    <th key={stage.name} className={`p-2 text-center border ${recentChanges[stage.name] ? 'border-red-500 bg-red-500/10' : 'border-slate-600'}`}>
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${stage.color}`} />
                          <div className="text-white font-medium text-center">
                            {stage.name.split(' ').map((word, index) => (
                              <div key={index} className="leading-tight">
                                {word}
                              </div>
                            ))}
                          </div>
                        </div>
                        <Badge className={`${stage.bgColor} ${stage.color} border-0`}>
                          {articles.length}
                        </Badge>
                        <div className="text-slate-400 font-mono text-xs">
                          {stage.table_name}
                        </div>
                        <div className="text-slate-500 font-mono text-xs text-center">
                          {stage.field_name.split(' = ').map((part, index) => (
                            <div key={index} className="leading-tight">
                              {part}
                            </div>
                          ))}
                        </div>
                        <div className="text-green-400 text-xs text-center">
                          {articles.length > 0 ? (
                            <div>
                              <div className="text-green-400 font-medium">Last Activity:</div>
                              <div className={`${recentChanges[stage.name] ? 'text-green-400 font-bold' : 'text-green-400'}`}>
                                {formatDateTime(articles[0].created_at)}
                              </div>
                            </div>
                          ) : (
                            <div className="text-green-400 italic">
                              No activity
                            </div>
                          )}
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {/* Pipeline Display Condition Section Header */}
              <tr>
                <td colSpan={stages.length} className="bg-slate-800 text-cyan-200 text-center font-bold text-xs py-2 border-b border-slate-600">
                  Pipeline Display Condition
                </td>
              </tr>
              {/* Display Conditions Row */}
              <tr className="border-b border-slate-600">
                {stages.map((stage) => {
                  const processInfo = getStageProcessInfo(stage.name);
                  
                  return (
                    <td key={stage.name} className={`p-2 border ${recentChanges[stage.name] ? 'border-red-500 bg-red-500/10' : 'border-slate-700/50'}`}>
                      {processInfo?.displayCondition ? (
                        <div className="text-xs text-center">
                          <div className="text-slate-400 font-medium mb-1">
                            Display Condition
                          </div>
                          <div className="text-slate-300 font-medium">
                            {processInfo.displayCondition.description}
                          </div>
                          <div className="text-purple-400 font-mono text-xs mt-1">
                            Field: {processInfo.displayCondition.field} = <span className="text-purple-300">{processInfo.displayCondition.value}</span>
                          </div>
                          <div className="text-cyan-300 font-mono text-xs">
                            Table: {processInfo.displayCondition.table}
                          </div>
                        </div>
                      ) : (
                        <div className="text-slate-500 text-xs italic text-center">
                          No display condition
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
              
              {/* Process Information Row */}
              <tr className="border-b border-slate-600">
                {stages.map((stage) => {
                  const processInfo = getStageProcessInfo(stage.name);
                  const isExpanded = expandedStages[stage.name] || false;
                  
                  return (
                    <td key={stage.name} className={`p-2 border ${recentChanges[stage.name] ? 'border-red-500 bg-red-500/10' : 'border-slate-700/50'}`}>
                      {processInfo ? (
                        <div className="text-xs">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleStageExpansion(stage.name)}
                            className="p-1 h-auto text-slate-400 hover:text-white"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3 h-3" />
                            ) : (
                              <ChevronRight className="w-3 h-3" />
                            )}
                          </Button>
                          <div className="text-slate-400 font-medium text-center">
                            Process Info
                          </div>
                          {isExpanded && (
                            <div className="mt-2 space-y-2 text-left">
                              <div className="text-slate-300 font-medium">
                                {processInfo.description}
                              </div>
                              
                              <div>
                                <div className="text-slate-400 font-medium">Tables Involved:</div>
                                <div className="text-slate-500 text-xs">
                                  {processInfo.tables.join(', ')}
                                </div>
                              </div>
                              
                              <div>
                                <div className="text-slate-400 font-medium">Process:</div>
                                <div className="text-slate-500 text-xs space-y-1">
                                  {processInfo.process.map((step, idx) => (
                                    <div key={idx}>
                                      {step}
                                      {recentChanges[stage.name] && lastUpdateTimes[stage.name] && (
                                        <span className="text-green-400 font-bold ml-1">
                                          ({formatDateTime(lastUpdateTimes[stage.name].toISOString())})
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                              
                              <div>
                                <div className="text-slate-400 font-medium">Triggers:</div>
                                <div className="text-slate-500 text-xs space-y-1">
                                  {processInfo.triggers.map((trigger, idx) => (
                                    <div key={idx}>{trigger}</div>
                                  ))}
                                </div>
                                {recentChanges[stage.name] && lastUpdateTimes[stage.name] && (
                                  <div className="mt-2">
                                    <div className="text-green-400 font-bold text-xs">
                                      Last Trigger: {formatDateTime(lastUpdateTimes[stage.name].toISOString())}
                                    </div>
                                  </div>
                                )}
                              </div>
                              
                              <div>
                                <div className="text-slate-400 font-medium">Conditions:</div>
                                <div className="text-slate-500 text-xs space-y-1">
                                  {processInfo.conditions.map((condition, idx) => (
                                    <div key={idx}>{condition}</div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-slate-500 text-xs italic text-center">
                          No process info
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
              
              {/* Article rows - each row represents an article index */}
              {Array.from({ length: getMaxArticlesCount() }, (_, index) => (
                <tr key={index} className="border-b border-slate-700/50">
                  {stages.map((stage) => {
                    const articles = articlesByStage[stage.name] || [];
                    const article = articles[index];
                    
                    return (
                      <td key={stage.name} className={`p-2 text-center border ${recentChanges[stage.name] ? 'border-red-500 bg-red-500/10' : 'border-slate-700/50'}`}>
                        {article ? (
                          <div className="text-xs">
                            <div className="text-white font-medium">
                              {index + 1}. {article.title}
                            </div>
                            <div className="text-slate-400">
                              ID: {article.id}
                            </div>
                            <div className="text-slate-500">
                              {formatTime(article.created_at)}
                              {article.has_content && ` • ${article.content_length} chars`}
                            </div>
                          </div>
                        ) : (
                          <div className="text-slate-500 text-xs italic">
                            -
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {getTotalArticles() === 0 && (
          <div className="text-center py-8 text-slate-400">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm">No articles found in any stage</p>
            <p className="text-xs mt-1">Check if articles were created or if there are database issues</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 