import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Info,
  Database,
  Code,
  Zap,
  Loader2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface ArticlePreview {
  id: string;
  suggested_title?: string;
  title: string;
  status: string;
  created_at: string;
  workflow_stage?: string;
  table_name?: string;
  content_length?: number;
  has_content?: boolean;
}

interface PipelineStageData {
  name: string;
  table_name: string;
  field_name: string;
  articles_count: number;
  articles: ArticlePreview[];
}

interface ProcessInfoDetail {
  description: string;
  tables: string[];
  process: string[];
  triggers: string[];
  conditions: string[];
  displayCondition: {
    field: string;
    value: string;
    table: string;
    description: string;
  };
}

interface PipelineProcessInfo {
  stage: string;
  processInfo: ProcessInfoDetail;
}

export const PipelineProcessDebugger: React.FC = () => {
  const { user } = useAuth();
  const [pipelineStagesData, setPipelineStagesData] = useState<PipelineStageData[]>([]);
  const [pipelineProcessInfo, setPipelineProcessInfo] = useState<PipelineProcessInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedStageDetails, setExpandedStageDetails] = useState<Set<string>>(new Set());
  const [expandedProcessInfo, setExpandedProcessInfo] = useState<Set<string>>(new Set());

  const staticProcessInfo: PipelineProcessInfo[] = [
    {
      stage: "New Suggestions",
      processInfo: {
        description: "Stage for creating new article suggestions",
        tables: ["youtube_channels", "article_previews"],
        process: [
          "1. Scan enabled YouTube channels",
          "2. Identify new videos with minimum views",
          "3. Generate article title suggestion",
          "4. Save to article_previews with status=pending",
          "5. Wait for user approval"
        ],
        triggers: [
          "YouTube Monitor Function (schedule-youtube-monitor)",
          "Manual channel scan",
          "New video detection"
        ],
        conditions: [
          "Channel is active (active_status=true)",
          "Monitoring is enabled (monitoring_enabled=true)",
          "New video with views >= min_views_threshold",
          "No existing article for the same video"
        ],
        displayCondition: {
          field: "status",
          value: "pending",
          table: "article_previews",
          description: "Articles with status = pending"
        }
      }
    },
    {
      stage: "Queued for Generation",
      processInfo: {
        description: "Stage for articles waiting to be generated",
        tables: ["articles"],
        process: [
          "1. Article preview approved by user",
          "2. Move to articles table with workflow_stage=queued_for_generation",
          "3. Queue for AI content generation",
          "4. Wait for generation slot availability"
        ],
        triggers: [
          "User approval of article preview",
          "Manual generation trigger",
          "Bulk approval process"
        ],
        conditions: [
          "Preview status = approved",
          "No existing article for this preview",
          "Generation queue not full"
        ],
        displayCondition: {
          field: "workflow_stage",
          value: "queued_for_generation",
          table: "articles",
          description: "Articles with workflow_stage = queued_for_generation"
        }
      }
    },
    {
      stage: "Generating Full Article",
      processInfo: {
        description: "Stage for AI content generation in progress",
        tables: ["articles"],
        process: [
          "1. AI analyzes video content and transcript",
          "2. Generate comprehensive article content",
          "3. Apply SEO optimization",
          "4. Save to articles table with workflow_stage=generating_full_article"
        ],
        triggers: [
          "Generation queue processing",
          "Manual generation trigger",
          "Background job execution"
        ],
        conditions: [
          "Article in queued_for_generation stage",
          "AI service available",
          "Sufficient API credits"
        ],
        displayCondition: {
          field: "workflow_stage",
          value: "generating_full_article",
          table: "articles",
          description: "Articles with workflow_stage = generating_full_article"
        }
      }
    },
    {
      stage: "Awaiting Final Approval",
      processInfo: {
        description: "Stage for user review of generated article",
        tables: ["articles"],
        process: [
          "1. Article content generated successfully",
          "2. Move to workflow_stage=awaiting_final_approval",
          "3. Present to user for review",
          "4. Wait for user approval or rejection"
        ],
        triggers: [
          "Article generation completed",
          "Manual approval process",
          "Quality check passed"
        ],
        conditions: [
          "Article content exists",
          "Generation completed successfully",
          "User review required"
        ],
        displayCondition: {
          field: "workflow_stage",
          value: "awaiting_final_approval",
          table: "articles",
          description: "Articles with workflow_stage = awaiting_final_approval"
        }
      }
    },
    {
      stage: "Generating Banner",
      processInfo: {
        description: "Stage for banner image generation",
        tables: ["articles", "article_banners"],
        process: [
          "1. Article approved by user",
          "2. Generate banner image using AI",
          "3. Save banner to article_banners table",
          "4. Update article with banner reference"
        ],
        triggers: [
          "Article approval",
          "Manual banner generation",
          "Banner generation queue"
        ],
        conditions: [
          "Article status = approved",
          "Banner generation enabled",
          "AI image service available"
        ],
        displayCondition: {
          field: "workflow_stage",
          value: "generating_banner",
          table: "articles",
          description: "Articles with workflow_stage = generating_banner"
        }
      }
    },
    {
      stage: "Queued for Publishing",
      processInfo: {
        description: "Stage for articles ready to be published",
        tables: ["articles"],
        process: [
          "1. Banner generation completed",
          "2. Move to workflow_stage=queued_for_publishing",
          "3. Queue for publishing process",
          "4. Wait for publishing slot"
        ],
        triggers: [
          "Banner generation completed",
          "Manual publishing trigger",
          "Publishing schedule"
        ],
        conditions: [
          "Article has banner",
          "All approvals completed",
          "Publishing queue available"
        ],
        displayCondition: {
          field: "workflow_stage",
          value: "queued_for_publishing",
          table: "articles",
          description: "Articles with workflow_stage = queued_for_publishing"
        }
      }
    },
    {
      stage: "Published",
      processInfo: {
        description: "Stage for successfully published articles",
        tables: ["articles"],
        process: [
          "1. Article published to target platform",
          "2. Update status to published",
          "3. Record publishing timestamp",
          "4. Archive for analytics"
        ],
        triggers: [
          "Publishing process completed",
          "Manual publishing",
          "Scheduled publishing"
        ],
        conditions: [
          "Article ready for publishing",
          "Publishing platform available",
          "All content approved"
        ],
        displayCondition: {
          field: "status",
          value: "published",
          table: "articles",
          description: "Articles with status = published"
        }
      }
    }
  ];

  const fetchPipelineData = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customer) {
        console.error('Error fetching customer data:', customerError);
        toast({
          title: "Error",
          description: "Failed to load customer data.",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      const stagesToFetch = [
        { name: "New Suggestions", table: "article_previews", field: "status", value: "pending" },
        { name: "Queued for Generation", table: "articles", field: "workflow_stage", value: "queued_for_generation" },
        { name: "Generating Full Article", table: "articles", field: "workflow_stage", value: "generating_full_article" },
        { name: "Awaiting Final Approval", table: "articles", field: "workflow_stage", value: "awaiting_final_approval" },
        { name: "Generating Banner", table: "articles", field: "workflow_stage", value: "generating_banner" },
        { name: "Queued for Publishing", table: "articles", field: "workflow_stage", value: "queued_for_publishing" },
        { name: "Published", table: "articles", field: "status", value: "published" },
      ];

      const fetchedStages: PipelineStageData[] = [];

      for (const stageConfig of stagesToFetch) {
        let query;
        let selectFields = 'id, suggested_title, title, status, created_at, workflow_stage'; // Common fields

        if (stageConfig.table === 'article_previews') {
          // For article_previews, content_length and has_content are typically 0/false as it's just a preview
          query = supabase
            .from('article_previews')
            .select(selectFields)
            .eq('user_id', user.id)
            .eq(stageConfig.field, stageConfig.value)
            .order('created_at', { ascending: false });
        } else { // articles table
          // For articles, fetch content to calculate content_length and has_content
          query = supabase
            .from('articles')
            .select(`${selectFields}, content`) // Add content field
            .eq('customer_id', customer.id)
            .eq(stageConfig.field, stageConfig.value)
            .order('created_at', { ascending: false });
        }

        const { data, error } = await query;

        if (error) {
          console.error(`Error fetching ${stageConfig.name}:`, error);
          toast({
            title: "Error",
            description: `Failed to load data for ${stageConfig.name}.`,
            variant: "destructive"
          });
          // Continue to next stage even if one fails
        }

        fetchedStages.push({
          name: stageConfig.name,
          table_name: stageConfig.table,
          field_name: `${stageConfig.field} = ${stageConfig.value}`,
          articles_count: data?.length || 0,
          articles: (data || []).map((item: any) => ({
            id: item.id,
            suggested_title: item.suggested_title || item.title,
            title: item.title,
            status: item.status,
            created_at: item.created_at,
            workflow_stage: item.workflow_stage,
            table_name: stageConfig.table,
            content_length: stageConfig.table === 'articles' && item.content ? item.content.length : 0,
            has_content: stageConfig.table === 'articles' && !!item.content
          })) as ArticlePreview[],
        });
      }
      setPipelineStagesData(fetchedStages);
      setPipelineProcessInfo(staticProcessInfo); // Use static process info for now
    } catch (error) {
      console.error('Overall error fetching pipeline data:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while fetching pipeline data.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPipelineData();
    const interval = setInterval(fetchPipelineData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [user]);

  const toggleStageDetails = (stageName: string) => {
    setExpandedStageDetails(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stageName)) {
        newSet.delete(stageName);
      } else {
        newSet.add(stageName);
      }
      return newSet;
    });
  };

  const toggleProcessInfo = (stageName: string) => {
    setExpandedProcessInfo(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stageName)) {
        newSet.delete(stageName);
      } else {
        newSet.add(stageName);
      }
      return newSet;
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'published':
      case 'approved':
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'pending':
      case 'queued_for_generation':
      case 'generating_full_article':
      case 'generating_banner':
      case 'awaiting_final_approval':
      case 'queued_for_publishing':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'failed':
      case 'rejected':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-3 text-lg text-gray-400">Loading pipeline data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Database className="w-5 h-5" />
            Article Pipeline Debug Table
          </CardTitle>
          <p className="text-gray-400 text-sm">Detailed view of articles in each pipeline stage and their process information.</p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead className="text-white">Stage</TableHead>
                  <TableHead className="text-white">Articles Count</TableHead>
                  <TableHead className="text-white">Table Name</TableHead>
                  <TableHead className="text-white">Field Condition</TableHead>
                  <TableHead className="text-white">Details</TableHead>
                  <TableHead className="text-white">Process Info</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pipelineStagesData.map((stageData) => (
                  <>
                    <TableRow key={`${stageData.name}-main`} className="border-white/5 hover:bg-white/10">
                      <TableCell className="font-medium text-white flex items-center gap-2">
                        {getStatusIcon(stageData.name === "New Suggestions" ? stageData.articles[0]?.status || 'pending' : stageData.articles[0]?.workflow_stage || 'pending')}
                        {stageData.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs text-gray-300">
                          {stageData.articles_count} articles
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-300 text-sm">{stageData.table_name}</TableCell>
                      <TableCell className="text-gray-300 text-sm">{stageData.field_name}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleStageDetails(stageData.name)}
                          className="text-blue-400 hover:text-blue-300"
                        >
                          {expandedStageDetails.has(stageData.name) ? (
                            <ChevronDown className="w-4 h-4 mr-1" />
                          ) : (
                            <ChevronRight className="w-4 h-4 mr-1" />
                          )}
                          {expandedStageDetails.has(stageData.name) ? 'Hide Articles' : 'Show Articles'}
                        </Button>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleProcessInfo(stageData.name)}
                          className="text-purple-400 hover:text-purple-300"
                        >
                          {expandedProcessInfo.has(stageData.name) ? (
                            <ChevronDown className="w-4 h-4 mr-1" />
                          ) : (
                            <ChevronRight className="w-4 h-4 mr-1" />
                          )}
                          {expandedProcessInfo.has(stageData.name) ? 'Hide Info' : 'Show Info'}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {expandedStageDetails.has(stageData.name) && stageData.articles.length > 0 && (
                      <TableRow key={`${stageData.name}-details`}>
                        <TableCell colSpan={6} className="p-0">
                          <Collapsible open={expandedStageDetails.has(stageData.name)}>
                            <CollapsibleContent className="p-4 bg-white/5 border-t border-white/10">
                              <h4 className="text-md font-semibold text-white mb-3">Articles in "{stageData.name}" ({stageData.articles_count})</h4>
                              <div className="overflow-x-auto">
                                <Table>
                                  <TableHeader>
                                    <TableRow className="border-white/10">
                                      <TableHead className="text-white">ID</TableHead>
                                      <TableHead className="text-white">Title</TableHead>
                                      <TableHead className="text-white">Status</TableHead>
                                      <TableHead className="text-white">Created At</TableHead>
                                      <TableHead className="text-white">Content Length</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {stageData.articles.map(article => (
                                      <TableRow key={article.id} className="border-white/5">
                                        <TableCell className="text-xs text-gray-300 font-mono">{article.id.substring(0, 8)}...</TableCell>
                                        <TableCell className="text-sm text-white">{article.suggested_title || article.title}</TableCell>
                                        <TableCell className="text-sm text-gray-300 flex items-center gap-1">
                                          {getStatusIcon(article.status)} {article.status}
                                        </TableCell>
                                        <TableCell className="text-xs text-gray-300">{formatDate(article.created_at)}</TableCell>
                                        <TableCell className="text-xs text-gray-300">{article.content_length} chars</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </CollapsibleContent>
                          </Collapsible>
                        </TableCell>
                      </TableRow>
                    )}
                    {expandedProcessInfo.has(stageData.name) && (
                      <TableRow key={`${stageData.name}-process`}>
                        <TableCell colSpan={6} className="p-0">
                          <Collapsible open={expandedProcessInfo.has(stageData.name)}>
                            <CollapsibleContent className="p-4 bg-white/5 border-t border-white/10">
                              {pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo && (
                                <div className="space-y-3 text-gray-300 text-sm">
                                  <h4 className="text-md font-semibold text-white mb-2">Process Information for "{stageData.name}"</h4>
                                  <p>{pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.description}</p>
                                  
                                  <div>
                                    <p className="font-semibold text-white">Tables Involved:</p>
                                    <ul className="list-disc list-inside ml-4">
                                      {pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.tables.map((table, idx) => (
                                        <li key={idx}>{table}</li>
                                      ))}
                                    </ul>
                                  </div>

                                  <div>
                                    <p className="font-semibold text-white">Process Steps:</p>
                                    <ul className="list-decimal list-inside ml-4">
                                      {pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.process.map((step, idx) => (
                                        <li key={idx}>{step}</li>
                                      ))}
                                    </ul>
                                  </div>

                                  <div>
                                    <p className="font-semibold text-white">Triggers:</p>
                                    <ul className="list-disc list-inside ml-4">
                                      {pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.triggers.map((trigger, idx) => (
                                        <li key={idx}>{trigger}</li>
                                      ))}
                                    </ul>
                                  </div>

                                  <div>
                                    <p className="font-semibold text-white">Conditions:</p>
                                    <ul className="list-disc list-inside ml-4">
                                      {pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.conditions.map((condition, idx) => (
                                        <li key={idx}>{condition}</li>
                                      ))}
                                    </ul>
                                  </div>

                                  <div>
                                    <p className="font-semibold text-white">Display Condition:</p>
                                    <p className="ml-4">{pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.displayCondition.description}</p>
                                    <p className="ml-4 text-xs text-gray-400">({pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.displayCondition.table}.{pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.displayCondition.field} = '{pipelineProcessInfo.find(info => info.stage === stageData.name)?.processInfo.displayCondition.value}')</p>
                                  </div>
                                </div>
                              )}
                            </CollapsibleContent>
                          </Collapsible>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 