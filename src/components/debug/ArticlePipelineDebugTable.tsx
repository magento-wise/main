import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, RefreshCw, AlertTriangle, CheckCircle, Clock, FileText, Send, Play, Edit, Eye, ChevronDown, ChevronRight, AlertCircle, Image, Upload, Download, XCircle, Database, Search, Youtube, Users, Wifi, WifiOff, Zap, Activity } from 'lucide-react';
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
  // Add validation fields
  has_errors?: boolean;
  error_messages?: string[];
  missing_fields?: string[];
  // Additional fields for previews
  suggested_title?: string;
  content?: string;
  // Add relationship validation fields
  relationship_errors?: RelationshipError[];
}

interface RelationshipError {
  type: 'foreign_key' | 'data_integrity' | 'orphaned_record' | 'duplicate' | 'invalid_reference';
  table: string;
  field: string;
  value: string;
  expected_value?: string;
  description: string;
  severity: 'error' | 'warning' | 'info';
}

interface StageInfo {
  name: string;
  table_name: string;
  field_name: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  missingFields: string[];
}

interface UserData {
  user_id: string;
  email: string;
  full_name: string;
  company: string | null;
}

interface RealTimeConfig {
  enabled: boolean;
  interval: number; // seconds
  autoRefresh: boolean;
  lastUpdate: Date | null;
  connectionStatus: 'connected' | 'disconnected' | 'connecting';
}

export const ArticlePipelineDebugTable: React.FC = () => {
  console.log('🔧 ArticlePipelineDebugTable component loaded');
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [lastChecked, setLastChecked] = useState(new Date());
  const [articlesByStage, setArticlesByStage] = useState<Record<string, ArticleData[]>>({});
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [lastUpdateTimes, setLastUpdateTimes] = useState<Record<string, Date>>({});
  const [recentChanges, setRecentChanges] = useState<Record<string, boolean>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, ValidationResult>>({});
  const [relationshipErrors, setRelationshipErrors] = useState<RelationshipError[]>([]);
  const [debugMode, setDebugMode] = useState(true);
  const [showDebugSummary, setShowDebugSummary] = useState(true);
  const [showValidationSummary, setShowValidationSummary] = useState(true);
  const [showTriggersTable, setShowTriggersTable] = useState(true);
  const [showTriggersRow, setShowTriggersRow] = useState(true);
  const [showDebugSummaryWindow, setShowDebugSummaryWindow] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isTriggeringYouTube, setIsTriggeringYouTube] = useState(false);
  
  // User selection state
  const [users, setUsers] = useState<UserData[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  
  // Real-time configuration
  const [realTimeConfig, setRealTimeConfig] = useState<RealTimeConfig>({
    enabled: true,
    interval: 30, // 30 seconds
    autoRefresh: true,
    lastUpdate: null,
    connectionStatus: 'disconnected'
  });
  
  // Real-time subscription references
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<NodeJS.Timeout | null>(null);
  
  // Check if there are any issues that require showing the triggers row
  const hasPipelineIssues = () => {
    return stages.some(stage => {
      const articles = articlesByStage[stage.name] || [];
      const hasRecentActivity = recentChanges[stage.name];
      return !hasRecentActivity && articles.length > 0;
    });
  };

  // Enhanced stages configuration based on actual data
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
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10'
    },
    {
      name: 'Awaiting Final Approval',
      table_name: 'articles',
      field_name: 'workflow_stage = awaiting_final_approval',
      icon: Edit,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10'
    },
    {
      name: 'Queued for Publishing',
      table_name: 'articles',
      field_name: 'workflow_stage = queued_for_publishing',
      icon: Send,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10'
    },
    {
      name: 'Published',
      table_name: 'articles',
      field_name: 'workflow_stage = published',
      icon: CheckCircle,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10'
    },
    {
      name: 'Rejected',
      table_name: 'articles',
      field_name: 'workflow_stage = rejected',
      icon: XCircle,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10'
    }
  ];

  // Create a mapping from workflow_stage to stage name for consistent processing
  const workflowStageToName: Record<string, string> = {
    'queued_for_generation': 'Queued for Generation',
    'generating_full_article': 'Generating Full Article',
    'awaiting_final_approval': 'Awaiting Final Approval',
    'queued_for_publishing': 'Queued for Publishing',
    'published': 'Published',
    'rejected': 'Rejected',
    'generating': 'Generating Content',
    'review': 'Under Review'
  };

  // Helper function to map workflow stages - now uses the same mapping
  const getWorkflowStage = (workflowStage: string): string => {
    return workflowStageToName[workflowStage] || 'Other';
  };

  // Validation function to check for data integrity issues
  const validateArticleData = (article: any, stageName: string): ValidationResult => {
    const errors: string[] = [];
    const missingFields: string[] = [];

    // Check for required fields
    if (!article.id) missingFields.push('id');
    if (!article.title && !article.suggested_title) missingFields.push('title');
    if (!article.created_at) missingFields.push('created_at');

    // Stage-specific validations - Strict approach
    switch (stageName) {
      case 'New Suggestions':
        if (!article.status) missingFields.push('status');
        if (article.status && !['pending', 'approved', 'generating'].includes(article.status)) {
          errors.push(`Invalid status: ${article.status}`);
        }
        break;
      
      case 'Queued for Generation':
        if (!article.workflow_stage) missingFields.push('workflow_stage');
        if (article.workflow_stage !== 'queued_for_generation') {
          errors.push(`Expected workflow_stage: queued_for_generation, got: ${article.workflow_stage}`);
        }
        break;
      
      case 'Generating Full Article':
        if (!article.workflow_stage) missingFields.push('workflow_stage');
        if (article.workflow_stage !== 'generating_full_article') {
          errors.push(`Expected workflow_stage: generating_full_article, got: ${article.workflow_stage}`);
        }
        if (!article.content) {
          errors.push('Missing content for generating stage');
        }
        break;
      
      case 'Awaiting Final Approval':
        if (!article.workflow_stage) missingFields.push('workflow_stage');
        if (article.workflow_stage !== 'awaiting_final_approval') {
          errors.push(`Expected workflow_stage: awaiting_final_approval, got: ${article.workflow_stage}`);
        }
        if (!article.content) {
          errors.push('Missing content for approval stage');
        }
        break;
      
      case 'Generating Banner':
        if (!article.workflow_stage) missingFields.push('workflow_stage');
        if (article.workflow_stage !== 'generating_banner') {
          errors.push(`Expected workflow_stage: generating_banner, got: ${article.workflow_stage}`);
        }
        break;
      
      case 'Queued for Publishing':
        if (!article.workflow_stage) missingFields.push('workflow_stage');
        if (article.workflow_stage !== 'queued_for_publishing') {
          errors.push(`Expected workflow_stage: queued_for_publishing, got: ${article.workflow_stage}`);
        }
        break;
      
      case 'Published':
        if (!article.status) missingFields.push('status');
        if (article.status !== 'published') {
          errors.push(`Expected status: published, got: ${article.status}`);
        }
        break;
    }

    // Check for data type issues
    if (article.created_at && isNaN(new Date(article.created_at).getTime())) {
      errors.push('Invalid created_at date format');
    }

    return {
      isValid: errors.length === 0 && missingFields.length === 0,
      errors,
      missingFields
    };
  };

  // Comprehensive data relationship validation
  const performComprehensiveValidation = async () => {
    if (!user?.id) return;

    setIsValidating(true);
    const errors: RelationshipError[] = [];

    try {
      // Get user_id for the current user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', user.id)
        .single();

      if (customerError) {
        errors.push({
          type: 'data_integrity',
          table: 'customers',
          field: 'user_id',
          value: user.id,
          description: `Customer record not found for user_id: ${user.id}`,
          severity: 'error'
        });
      }

      // Check article_previews relationships
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('id, user_id, suggested_title, status, created_at')
        .eq('user_id', user.id);

      if (previewsError) {
        errors.push({
          type: 'data_integrity',
          table: 'article_previews',
          field: 'user_id',
          value: user.id,
          description: `Error fetching previews: ${previewsError.message}`,
          severity: 'error'
        });
      } else if (previews) {
        // Check for orphaned previews (no corresponding article)
        for (const preview of previews) {
          if (preview.status === 'approved') {
            const { data: article, error: articleError } = await supabase
              .from('articles')
              .select('id')
              .eq('preview_id', preview.id)
              .single();

            if (!article && !articleError) {
              errors.push({
                type: 'orphaned_record',
                table: 'article_previews',
                field: 'id',
                value: preview.id,
                description: `Approved preview ${preview.id} has no corresponding article`,
                severity: 'error'
              });
            }
          }
        }
      }

      // Check articles relationships
      if (!user?.id) {
        errors.push({
          type: 'data_integrity',
          table: 'articles',
          field: 'user_id',
          value: 'null',
          description: 'User ID is null or undefined',
          severity: 'error'
        });
        return;
      }

      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('id, user_id, title, workflow_stage, status, preview_id, content')
        .eq('user_id', user.id);

      if (articlesError) {
        errors.push({
          type: 'data_integrity',
          table: 'articles',
          field: 'user_id',
          value: user?.id || 'null',
          description: `Error fetching articles: ${articlesError.message}`,
          severity: 'error'
        });
      } else if (articles) {
        // Check for articles with invalid user_id
        for (const article of articles) {
          if (!article.user_id) {
            errors.push({
              type: 'data_integrity',
              table: 'articles',
              field: 'user_id',
              value: 'null',
              description: `Article ${article.id} has null user_id`,
              severity: 'error'
            });
          }

          // Check for articles with preview_id but no corresponding preview
          if (article.preview_id) {
            const { data: preview, error: previewError } = await supabase
              .from('article_previews')
              .select('id')
              .eq('id', article.preview_id)
              .single();

            if (!preview && !previewError) {
              errors.push({
                type: 'orphaned_record',
                table: 'articles',
                field: 'preview_id',
                value: article.preview_id,
                description: `Article ${article.id} references non-existent preview ${article.preview_id}`,
                severity: 'error'
              });
            }
          }

          // Check for articles in wrong workflow stages
          if (article.workflow_stage === 'generating_full_article' && !article.content) {
            errors.push({
              type: 'data_integrity',
              table: 'articles',
              field: 'content',
              value: 'null',
              description: `Article ${article.id} in generating stage but has no content`,
              severity: 'error'
            });
          }

          if (article.workflow_stage === 'awaiting_final_approval' && !article.content) {
            errors.push({
              type: 'data_integrity',
              table: 'articles',
              field: 'content',
              value: 'null',
              description: `Article ${article.id} in approval stage but has no content`,
              severity: 'error'
            });
          }
        }
      }

      // Check for duplicate records
      const { data: allPreviews } = await supabase
        .from('article_previews')
        .select('suggested_title')
        .eq('user_id', user.id);

      if (allPreviews) {
        const titleCounts: Record<string, number> = {};
        allPreviews.forEach(preview => {
          titleCounts[preview.suggested_title] = (titleCounts[preview.suggested_title] || 0) + 1;
        });

        const duplicates = Object.entries(titleCounts).filter(([_, count]) => count > 1);
        if (duplicates.length > 0) {
          errors.push({
            type: 'duplicate',
            table: 'article_previews',
            field: 'suggested_title',
            value: 'multiple',
            description: `Found ${duplicates.length} duplicate preview titles`,
            severity: 'warning'
          });
        }
      }

      // Check for articles with invalid workflow transitions
      if (articles) {
        for (const article of articles) {
          if (article.status === 'published' && article.workflow_stage !== 'published') {
            errors.push({
              type: 'data_integrity',
              table: 'articles',
              field: 'workflow_stage',
              value: article.workflow_stage,
              expected_value: 'published',
              description: `Article ${article.id} has status=published but workflow_stage=${article.workflow_stage}`,
              severity: 'error'
            });
          }
        }
      }

      setRelationshipErrors(errors);
      
      // Update articles with relationship errors
      setArticlesByStage(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(stageName => {
          updated[stageName] = updated[stageName].map(article => ({
            ...article,
            relationship_errors: errors.filter(error => 
              error.table === article.table_name && 
              (error.field === 'id' ? error.value === article.id : true)
            )
          }));
        });
        return updated;
      });

    } catch (error) {
      console.error('Error during comprehensive validation:', error);
      errors.push({
        type: 'data_integrity',
        table: 'general',
        field: 'validation',
        value: 'error',
        description: `Validation error: ${error}`,
        severity: 'error'
      });
      setRelationshipErrors(errors);
    } finally {
      setIsValidating(false);
    }
  };

  // Real-time subscription setup
  const setupRealTimeSubscriptions = useCallback(() => {
    if (!realTimeConfig.enabled || !selectedUserId) return;

    console.log('🔌 Setting up real-time subscriptions for user:', selectedUserId);
    setRealTimeConfig(prev => ({ ...prev, connectionStatus: 'connecting' }));

    // Subscribe to article_previews changes
    const previewsSubscription = supabase
      .channel('article_previews_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'article_previews',
        filter: `user_id=eq.${selectedUserId}`
      }, (payload) => {
        console.log('📊 Real-time previews update:', payload);
        setRealTimeConfig(prev => ({ ...prev, lastUpdate: new Date() }));
        fetchAllArticles(); // Refresh data immediately
      })
      .subscribe();

    // Subscribe to articles changes
    const articlesSubscription = supabase
      .channel('articles_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'articles',
        filter: `user_id=eq.${selectedUserId}`
      }, (payload) => {
        console.log('📊 Real-time articles update:', payload);
        setRealTimeConfig(prev => ({ ...prev, lastUpdate: new Date() }));
        fetchAllArticles(); // Refresh data immediately
      })
      .subscribe();

    setSubscriptions([previewsSubscription, articlesSubscription]);
    setRealTimeConfig(prev => ({ ...prev, connectionStatus: 'connected' }));
  }, [selectedUserId, realTimeConfig.enabled]);

  // Cleanup real-time subscriptions
  const cleanupRealTimeSubscriptions = useCallback(() => {
    console.log('🔌 Cleaning up real-time subscriptions');
    subscriptions.forEach(sub => {
      supabase.removeChannel(sub);
    });
    setSubscriptions([]);
    setRealTimeConfig(prev => ({ ...prev, connectionStatus: 'disconnected' }));
  }, [subscriptions]);

  // Setup auto-refresh interval
  const setupAutoRefresh = useCallback(() => {
    if (!realTimeConfig.autoRefresh || !realTimeConfig.enabled) {
      if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        setAutoRefreshInterval(null);
      }
      return;
    }

    console.log(`⏰ Setting up auto-refresh every ${realTimeConfig.interval} seconds`);
    
    const interval = setInterval(() => {
      console.log('🔄 Auto-refresh triggered');
      fetchAllArticles();
      setRealTimeConfig(prev => ({ ...prev, lastUpdate: new Date() }));
    }, realTimeConfig.interval * 1000);

    setAutoRefreshInterval(interval);
  }, [realTimeConfig.autoRefresh, realTimeConfig.enabled, realTimeConfig.interval]);

  // Enhanced fetch function with real-time updates
  const fetchAllArticles = useCallback(async () => {
    if (!selectedUserId) {
      console.log('❌ No user selected');
      return;
    }
    console.log('✅ Selected user:', selectedUserId);

    setIsLoading(true);
    try {
      // Get user_id for the selected user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', selectedUserId)
        .single();

      if (customerError) {
        console.error('Error fetching customer:', customerError);
        return;
      } else {
        console.log('✅ Customer found:', customer);
      }

      // Fetch from article_previews table with real-time tracking
      console.log('🔍 Fetching previews for user:', selectedUserId);
      
      const { data: tableInfo, error: tableError } = await supabase
        .from('article_previews')
        .select('*')
        .limit(1);
      
      if (tableError) {
        console.error('❌ Error accessing article_previews table:', tableError);
        return;
      }
      
      console.log('✅ article_previews table accessible');
      
      // Enhanced previews query with real-time data
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('id, suggested_title, status, created_at, updated_at')
        .eq('user_id', selectedUserId)
        .in('status', ['pending', 'approved', 'generating'])
        .order('updated_at', { ascending: false });

      if (previewsError) {
        console.error('Error fetching previews:', previewsError);
      } else {
        console.log('✅ Preview query successful, found:', previews?.length || 0, 'previews');
      }

      // Enhanced articles query with real-time data
      console.log('🔍 Fetching articles for user:', selectedUserId);
      
      const { data: articlesTableInfo, error: articlesTableError } = await supabase
        .from('articles')
        .select('*')
        .limit(1);
      
      if (articlesTableError) {
        console.error('❌ Error accessing articles table:', articlesTableError);
        return;
      }
      
      console.log('✅ articles table accessible');
      
      // Enhanced articles query
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at, content, updated_at')
        .eq('user_id', selectedUserId)
        .order('updated_at', { ascending: false });

      if (articlesError) {
        console.error('Error fetching articles:', articlesError);
      } else {
        console.log('✅ Articles query successful, found:', articles?.length || 0, 'articles');
      }

      // Enhanced queued articles query
      const { data: queuedArticles, error: queuedError } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at, content, updated_at')
        .eq('user_id', selectedUserId)
        .eq('workflow_stage', 'queued_for_generation')
        .order('updated_at', { ascending: false });

      if (queuedError) {
        console.error('Error fetching queued articles:', queuedError);
      } else {
        console.log('🔍 Found queued_for_generation articles:', queuedArticles?.length || 0);
      }

      // Process and organize data with real-time timestamps
      const processedData: Record<string, ArticleData[]> = {};
      
      // Process previews
      if (previews && previews.length > 0) {
        processedData['New Suggestions'] = previews.map(preview => ({
          id: preview.id,
          title: preview.suggested_title || 'Untitled',
          workflow_stage: 'preview',
          status: preview.status,
          created_at: preview.created_at,
          table_name: 'article_previews',
          suggested_title: preview.suggested_title,
          content_length: 0,
          has_content: false
        }));
      }

      // Process articles
      if (articles && articles.length > 0) {
        const articlesByWorkflow: Record<string, ArticleData[]> = {};
        
                 articles.forEach(article => {
           // Use the consistent stage mapping
           const stage = getWorkflowStage(article.workflow_stage);
          
          if (!articlesByWorkflow[stage]) {
            articlesByWorkflow[stage] = [];
          }
          
          articlesByWorkflow[stage].push({
            id: article.id,
            title: article.title || 'Untitled',
            workflow_stage: article.workflow_stage,
            status: article.status,
            created_at: article.created_at,
            table_name: 'articles',
            content: article.content,
            content_length: article.content?.length || 0,
            has_content: !!article.content
          });
        });

        Object.assign(processedData, articlesByWorkflow);
      }

             // Filter processed data to only include stages that are defined in the stages array
       const filteredData: Record<string, ArticleData[]> = {};
       const stageNames = stages.map(stage => stage.name);
       
       Object.entries(processedData).forEach(([stageName, articles]) => {
         if (stageNames.includes(stageName)) {
           filteredData[stageName] = articles;
         } else {
           console.log(`⚠️ Skipping undefined stage: ${stageName} with ${articles.length} articles`);
         }
       });

       // Update state with filtered real-time data
       setArticlesByStage(filteredData);
       setLastChecked(new Date());
       setRealTimeConfig(prev => ({ ...prev, lastUpdate: new Date() }));

       // Check for recent changes only for defined stages
       Object.keys(filteredData).forEach(stageName => {
         const articles = filteredData[stageName];
         const hasRecentActivity = checkForRecentChanges(stageName, articles);
         setRecentChanges(prev => ({ ...prev, [stageName]: hasRecentActivity }));
       });

      console.log('✅ Real-time data update completed');

    } catch (error) {
      console.error('❌ Error in fetchAllArticles:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedUserId]);

  // Get workflow statistics matching the data structure
  const getWorkflowStatistics = async (): Promise<any[]> => {
    if (!selectedUserId) return [];

    try {
      const { data: articles, error } = await supabase
        .from('articles')
        .select('workflow_stage, status')
        .eq('user_id', selectedUserId);

      if (error) {
        console.error('Error fetching workflow statistics:', error);
        return [];
      }

      // Group by workflow_stage and status
      const stats: Record<string, Record<string, number>> = {};
      
      articles?.forEach(article => {
        const stage = article.workflow_stage || 'unknown';
        const status = article.status || 'unknown';
        
        if (!stats[stage]) {
          stats[stage] = {};
        }
        if (!stats[stage][status]) {
          stats[stage][status] = 0;
        }
        stats[stage][status]++;
      });

      // Convert to the format shown in the data
      const result = [];
      for (const [workflow_stage, statusCounts] of Object.entries(stats)) {
        for (const [status, count] of Object.entries(statusCounts)) {
          result.push({
            info: "AFTER ERROR FIX:",
            workflow_stage,
            status,
            count
          });
        }
      }

      return result;
    } catch (error) {
      console.error('Error getting workflow statistics:', error);
      return [];
    }
  };

  useEffect(() => {
    fetchAllArticles();
    const interval = setInterval(fetchAllArticles, 60000); // Update every 1 minute
    return () => clearInterval(interval);
  }, [user?.id]);

  // Live timer effect for countdown updates
  useEffect(() => {
    const timerInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(timerInterval);
  }, []);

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

  // New function to get trigger information for each stage
  const getStageTriggerInfo = (stageName: string) => {
    switch (stageName) {
      case 'New Suggestions':
        return {
          triggers: [
            'YouTube Monitor (every 6h)',
            'Manual Generation',
            'Auto Discovery'
          ]
        };
      case 'Queued for Generation':
        return {
          triggers: [
            'Process Queue (every 5m)',
            'Manual Trigger',
            'Auto Fix (every 15m)'
          ]
        };
      case 'Generating Full Article':
        return {
          triggers: [
            'Generate Full Article',
            'API Key Rotation',
            'Fallback Models'
          ]
        };
      case 'Awaiting Final Approval':
        return {
          triggers: [
            'Generation Complete',
            'Manual Approval',
            'Quality Check'
          ]
        };
      case 'Generating Banner':
        return {
          triggers: [
            'Banner Generation',
            'Auto Banner (every 10m)',
            'Manual Trigger'
          ]
        };
      case 'Queued for Publishing':
        return {
          triggers: [
            'Publishing Queue',
            'Smart Scheduler',
            'Manual Publish'
          ]
        };
      default:
        return { triggers: [] };
    }
  };

  // New function to get cron job information for each stage
  const getStageCronInfo = (stageName: string) => {
    const now = new Date();
    
    switch (stageName) {
      case 'New Suggestions':
        return {
          jobs: [
            {
              name: 'youtube-monitoring-schedule',
              schedule: '0 */6 * * *',
              status: 'active',
              lastRun: new Date(now.getTime() - 2 * 60 * 60 * 1000), // 2 hours ago
              nextRun: new Date(now.getTime() + 4 * 60 * 60 * 1000)  // 4 hours from now
            }
          ]
        };
      case 'Queued for Generation':
        return {
          jobs: [
            {
              name: 'process-queued-articles-schedule',
              schedule: '*/5 * * * *',
              status: 'active',
              lastRun: new Date(now.getTime() - 2 * 60 * 1000), // 2 minutes ago
              nextRun: new Date(now.getTime() + 3 * 60 * 1000)  // 3 minutes from now
            },
            {
              name: 'auto-fix-stuck-articles',
              schedule: '*/15 * * * *',
              status: 'active',
              lastRun: new Date(now.getTime() - 10 * 60 * 1000), // 10 minutes ago
              nextRun: new Date(now.getTime() + 5 * 60 * 1000)  // 5 minutes from now
            }
          ]
        };
      case 'Generating Full Article':
        return {
          jobs: [
            {
              name: 'refresh-stuck-articles-backup',
              schedule: '*/10 * * * *',
              status: 'active',
              lastRun: new Date(now.getTime() - 5 * 60 * 1000), // 5 minutes ago
              nextRun: new Date(now.getTime() + 5 * 60 * 1000)  // 5 minutes from now
            }
          ]
        };
      case 'Awaiting Final Approval':
        return {
          jobs: [
            {
              name: 'auto-fix-stuck-articles',
              schedule: '*/15 * * * *',
              status: 'active',
              lastRun: new Date(now.getTime() - 10 * 60 * 1000), // 10 minutes ago
              nextRun: new Date(now.getTime() + 5 * 60 * 1000)  // 5 minutes from now
            }
          ]
        };
      case 'Generating Banner':
        return {
          jobs: [
            {
              name: 'auto-banner-generation',
              schedule: '*/10 * * * *',
              status: 'active',
              lastRun: new Date(now.getTime() - 3 * 60 * 1000), // 3 minutes ago
              nextRun: new Date(now.getTime() + 7 * 60 * 1000)  // 7 minutes from now
            }
          ]
        };
      case 'Queued for Publishing':
        return {
          jobs: [
            {
              name: 'smart-publishing-scheduler',
              schedule: '*/30 * * * *',
              status: 'active',
              lastRun: new Date(now.getTime() - 15 * 60 * 1000), // 15 minutes ago
              nextRun: new Date(now.getTime() + 15 * 60 * 1000)  // 15 minutes from now
            }
          ]
        };
      default:
        return { jobs: [] };
    }
  };

  // Function to handle stage reset
  const handleStageReset = async (stageName: string) => {
    console.log(`🚀 handleStageReset called with: ${stageName}`);
    try {
      console.log(`🔄 Resetting stage: ${stageName}`);
      
      // Call the appropriate reset function based on stage
      let resetFunction = '';
      let bodyParams: any = {
        trigger: 'manual_reset',
        user_id: user?.id
      };

      switch (stageName) {
        case 'New Suggestions':
          resetFunction = 'fix-youtube-new-suggestions';
          break;
        case 'Queued for Generation':
          resetFunction = 'fix-queued-articles';
          bodyParams = { ...bodyParams, stage: stageName };
          break;
        case 'Generating Full Article':
          resetFunction = 'auto-fix-stuck-articles';
          break;
        case 'Awaiting Final Approval':
          resetFunction = 'auto-fix-stuck-articles';
          break;
        case 'Generating Banner':
          resetFunction = 'fix-banner-generation';
          break;
        case 'Queued for Publishing':
          resetFunction = 'auto-fix-stuck-articles';
          break;
        default:
          resetFunction = 'auto-fix-stuck-articles';
      }

      console.log(`📞 Calling function: ${resetFunction} with params:`, bodyParams);

      // Call the Supabase function
      const { data, error } = await supabase.functions.invoke(resetFunction, {
        body: bodyParams
      });

      if (error) {
        console.error(`❌ Error resetting ${stageName}:`, error);
        throw new Error(`Function ${resetFunction} failed: ${error.message}`);
      }

      console.log(`✅ Successfully reset ${stageName}:`, data);
      
      // Refresh the data
      await fetchAllArticles();
      
      // Show success notification
      console.log(`🔄 Stage ${stageName} has been reset successfully`);
      
    } catch (error) {
      console.error(`❌ Failed to reset ${stageName}:`, error);
      // Show error to user
      alert(`Failed to reset stage ${stageName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Function to handle cron job reset
  const handleCronReset = async (cronJobName: string, stageName: string) => {
    console.log(`🚀 handleCronReset called with: ${cronJobName}, ${stageName}`);
    try {
      console.log(`🔄 Resetting cron job: ${cronJobName} for stage: ${stageName}`);
      
      // Call the appropriate cron reset function
      let resetFunction = '';
      let bodyParams: any = {
        trigger: 'manual_cron_reset',
        user_id: user?.id
      };

      switch (cronJobName) {
        case 'process-queued-articles-schedule':
          resetFunction = 'process-queued-articles';
          bodyParams = { ...bodyParams, scheduled: false };
          break;
        case 'auto-fix-stuck-articles':
          resetFunction = 'auto-fix-stuck-articles';
          break;
        case 'refresh-stuck-articles-backup':
          resetFunction = 'refresh-stuck-articles';
          break;
        case 'youtube-monitoring-schedule':
          resetFunction = 'schedule-youtube-monitor';
          bodyParams = { ...bodyParams, scheduled: false, trigger: 'manual_reset' };
          break;
        case 'auto-banner-generation':
          resetFunction = 'auto-banner-generation';
          break;
        case 'smart-publishing-scheduler':
          resetFunction = 'smart-publishing-scheduler';
          break;
        default:
          resetFunction = 'auto-fix-stuck-articles';
      }

      console.log(`📞 Calling function: ${resetFunction} with params:`, bodyParams);

      // Call the Supabase function
      const { data, error } = await supabase.functions.invoke(resetFunction, {
        body: bodyParams
      });

      if (error) {
        console.error(`❌ Error resetting cron job ${cronJobName}:`, error);
        throw new Error(`Function ${resetFunction} failed: ${error.message}`);
      }

      console.log(`✅ Successfully reset cron job ${cronJobName}:`, data);
      
      // Refresh the data
      await fetchAllArticles();
      
      // Show success notification
      console.log(`🔄 Cron job ${cronJobName} has been reset successfully`);
      
    } catch (error) {
      console.error(`❌ Failed to reset cron job ${cronJobName}:`, error);
      // Show error to user
      alert(`Failed to reset cron job ${cronJobName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const triggerYouTubeMonitoring = async () => {
    if (isTriggeringYouTube) return;
    
    setIsTriggeringYouTube(true);
    
    try {
      console.log('🎬 Triggering YouTube monitoring from debug table...');
      
      // Get customer ID for the current user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customerError || !customer) {
        throw new Error('Customer not found. Please ensure you have a valid customer account.');
      }

      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          timestamp: new Date().toISOString(),
          trigger: 'manual_debug_table',
          customerId: customer.id,
          userId: user?.id || 'unknown', // Fallback for missing user_id
          previewMode: true,
          manual: true,
          forceLatest: true,
          test: false
        }
      });

      if (error) {
        console.error('YouTube monitoring error:', error);
        throw error;
      }

      console.log('YouTube monitoring response:', data);

      // Show success message
      alert(`YouTube monitoring triggered successfully!\n\nResponse: ${JSON.stringify(data, null, 2)}`);
      
      // Refresh the data to show new items
      fetchAllArticles();
    } catch (error: any) {
      console.error('Failed to trigger YouTube monitoring:', error);
      
      // Show more detailed error message
      let errorMessage = 'Unknown error';
      if (error.message) {
        errorMessage = error.message;
      } else if (error.error) {
        errorMessage = error.error;
      } else if (typeof error === 'string') {
        errorMessage = error;
      }
      
      alert(`Failed to trigger YouTube monitoring:\n\n${errorMessage}\n\nPlease check:\n1. You have a customer account set up\n2. You have active YouTube channels\n3. Your API keys are valid\n4. Your customer account is properly configured\n\nIf no customers exist, you need to set up the system first.`);
    } finally {
      setIsTriggeringYouTube(false);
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

  // Fetch all users for selection
  const fetchUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('user_id, email, full_name, company')
        .order('full_name', { ascending: true });

      if (error) {
        console.error('Error fetching users:', error);
        return;
      }

      setUsers(data || []);
      
      // Set current user as default if no user is selected
      if (!selectedUserId && user?.id) {
        setSelectedUserId(user.id);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  // Load users on component mount
  useEffect(() => {
    fetchUsers();
  }, []);

  // Fetch data when user selection changes
  useEffect(() => {
    if (selectedUserId) {
      fetchAllArticles();
    }
  }, [selectedUserId]);

  // Setup real-time subscriptions when user changes
  useEffect(() => {
    cleanupRealTimeSubscriptions();
    if (selectedUserId && realTimeConfig.enabled) {
      setupRealTimeSubscriptions();
    }
  }, [selectedUserId, realTimeConfig.enabled, setupRealTimeSubscriptions, cleanupRealTimeSubscriptions]);

  // Setup auto-refresh when config changes
  useEffect(() => {
    setupAutoRefresh();
    return () => {
      if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
      }
    };
  }, [setupAutoRefresh, autoRefreshInterval]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupRealTimeSubscriptions();
      if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
      }
    };
  }, [cleanupRealTimeSubscriptions, autoRefreshInterval]);

  // Live timer update
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span>Article Pipeline Debug Table</span>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-400" />
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="w-48 h-8 bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Select User" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {isLoadingUsers ? (
                    <SelectItem value="loading" disabled>
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Loading users...
                      </div>
                    </SelectItem>
                  ) : (
                    users.map((user) => (
                      <SelectItem key={user.user_id} value={user.user_id}>
                        <div className="flex flex-col">
                          <span className="font-medium">{user.full_name}</span>
                          <span className="text-xs text-slate-400">{user.email}</span>
                          {user.company && (
                            <span className="text-xs text-slate-500">{user.company}</span>
                          )}
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-blue-400" />}
            <Button 
              onClick={fetchAllArticles} 
              variant="outline" 
              size="sm" 
              className={`border-white/30 text-white hover:bg-white/10 ${realTimeConfig.lastUpdate ? 'border-green-500/50' : ''}`}
              title={`Last update: ${realTimeConfig.lastUpdate?.toLocaleTimeString() || 'Never'}`}
            >
              <RefreshCw className={`w-4 h-4 ${realTimeConfig.lastUpdate ? 'text-green-400' : ''}`} />
              <span className="ml-1 text-xs">
                {realTimeConfig.lastUpdate ? 'Live Data' : 'Refresh Data'}
              </span>
              {realTimeConfig.lastUpdate && (
                <Activity className="w-3 h-3 ml-1 text-green-400 animate-pulse" />
              )}
            </Button>
            <Button 
              onClick={exportTableData} 
              variant="outline" 
              size="sm" 
              className="border-green-500/30 text-green-400 hover:bg-green-500/10"
              title="Export table data as JSON"
            >
              <Download className="w-4 h-4" />
              <span className="ml-1 text-xs">Export Data</span>
            </Button>
            <Button 
              onClick={performComprehensiveValidation} 
              variant="outline" 
              size="sm" 
              className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
              title="Perform comprehensive data relationship validation"
              disabled={isValidating}
            >
              {isValidating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              <span className="ml-1 text-xs">Validate Data</span>
            </Button>
            <Button 
              onClick={() => setDebugMode(!debugMode)} 
              variant="outline" 
              size="sm" 
              className={`${debugMode ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-gray-500/30 text-gray-400 hover:bg-gray-500/10'}`}
              title="Toggle debug mode (disable validation)"
            >
              <Search className="w-4 h-4" />
              <span className="ml-1 text-xs">Debug Mode</span>
            </Button>
            <Button 
              onClick={() => {
                const debugInfo = {
                  totalArticles: getTotalArticles(),
                  stages: Object.entries(articlesByStage).map(([stageName, articles]) => ({
                    stageName,
                    count: articles.length,
                    workflowStages: [...new Set(articles.map(a => a.workflow_stage))],
                    statuses: [...new Set(articles.map(a => a.status))]
                  })).filter(stage => stage.count > 0)
                };
                alert(`DATA DEBUG SUMMARY:\n\nTotal Articles: ${debugInfo.totalArticles}\n\n${debugInfo.stages.map(stage => 
                  `${stage.stageName}:\n• Count: ${stage.count}\n• Workflow Stages: ${stage.workflowStages.join(', ') || 'none'}\n• Statuses: ${stage.statuses.join(', ') || 'none'}`
                ).join('\n\n')}`);
              }} 
              variant="outline" 
              size="sm" 
              className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
              title="Show DATA DEBUG SUMMARY in popup"
            >
              <Database className="w-4 h-4" />
              <span className="ml-1 text-xs">Show Summary</span>
            </Button>
            <Button 
              onClick={() => setShowDebugSummaryWindow(v => !v)} 
              variant="outline" 
              size="sm" 
              className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
              title="Open DATA DEBUG SUMMARY window"
            >
              <FileText className="w-4 h-4" />
              <span className="ml-1 text-xs">Open Window</span>
            </Button>
            
            <Button 
              onClick={async () => {
                const stats = await getWorkflowStatistics();
                const statsText = stats.map(stat => 
                  `${stat.workflow_stage} (${stat.status}): ${stat.count}`
                ).join('\n');
                alert(`WORKFLOW STATISTICS:\n\n${statsText || 'No data available'}`);
              }} 
              variant="outline" 
              size="sm" 
              className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
              title="Show workflow statistics"
            >
              <Database className="w-4 h-4" />
              <span className="ml-1 text-xs">Workflow Stats</span>
            </Button>
            
            {/* Real-time Controls */}
            <div className="flex items-center gap-2 border-l border-slate-600 pl-2">
              <div className="flex items-center gap-1">
                {realTimeConfig.connectionStatus === 'connected' ? (
                  <Wifi className="w-4 h-4 text-green-400" />
                ) : realTimeConfig.connectionStatus === 'connecting' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-yellow-400" />
                ) : (
                  <WifiOff className="w-4 h-4 text-red-400" />
                )}
                <Switch
                  checked={realTimeConfig.enabled}
                  onCheckedChange={(checked) => setRealTimeConfig(prev => ({ ...prev, enabled: checked }))}
                  className="scale-75"
                />
              </div>
              
              <div className="flex items-center gap-1">
                <Zap className="w-4 h-4 text-blue-400" />
                <Switch
                  checked={realTimeConfig.autoRefresh}
                  onCheckedChange={(checked) => setRealTimeConfig(prev => ({ ...prev, autoRefresh: checked }))}
                  className="scale-75"
                />
              </div>
              
              <Select 
                value={realTimeConfig.interval.toString()} 
                onValueChange={(value) => setRealTimeConfig(prev => ({ ...prev, interval: parseInt(value) }))}
              >
                <SelectTrigger className="w-20 h-8 bg-slate-700 border-slate-600 text-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="15">15s</SelectItem>
                  <SelectItem value="30">30s</SelectItem>
                  <SelectItem value="60">1m</SelectItem>
                  <SelectItem value="300">5m</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <span className="text-xs text-slate-400">
              {realTimeConfig.lastUpdate ? 
                `${realTimeConfig.lastUpdate.toLocaleTimeString()} (${realTimeConfig.connectionStatus})` : 
                lastChecked.toLocaleTimeString()
              }
            </span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-sm text-slate-300 mb-4">
          Total Articles: {getTotalArticles()} • Updates every 1 minute
        </div>
        {/* Validation Summary - Only show validation errors, not debug info */}
        {(() => {
          const totalErrors = Object.values(articlesByStage).flat().filter(article => article.has_errors).length;
          const totalMissingFields = Object.values(articlesByStage).flat().filter(article => article.missing_fields && article.missing_fields.length > 0).length;
          if (totalErrors > 0 || totalMissingFields > 0) {
            return (
              <div className="mb-4 border border-red-500/30 bg-red-500/10 rounded-lg">
                <div className="flex items-center gap-2 mb-2 cursor-pointer select-none p-3" onClick={() => setShowValidationSummary(v => !v)}>
                  {showValidationSummary ? <ChevronDown className="w-5 h-5 text-red-400" /> : <ChevronRight className="w-5 h-5 text-red-400" />}
                  <span className="text-red-400 font-bold">DATA VALIDATION ISSUES DETECTED</span>
                </div>
                {showValidationSummary && (
                  <div className="text-red-300 text-sm px-4 pb-3">
                    {totalErrors > 0 && <div>• {totalErrors} articles with data errors</div>}
                    {totalMissingFields > 0 && <div>• {totalMissingFields} articles with missing fields</div>}
                    <div className="text-red-400 font-medium mt-1">⚠️ These issues need to be fixed in the database</div>
                  </div>
                )}
              </div>
            );
          }
          return null;
        })()}



        {/* Relationship Validation Summary */}
        {(() => {
          const totalErrors = relationshipErrors.filter(error => error.severity === 'error').length;
          const totalWarnings = relationshipErrors.filter(error => error.severity === 'warning').length;
          const totalInfos = relationshipErrors.filter(error => error.severity === 'info').length;

          if (totalErrors > 0 || totalWarnings > 0 || totalInfos > 0) {
            return (
              <div className="mb-4 p-3 border border-yellow-500/30 bg-yellow-500/10 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-400" />
                  <span className="text-yellow-400 font-bold">DATA RELATIONSHIP ISSUES DETECTED</span>
                </div>
                <div className="text-yellow-300 text-sm">
                  {totalErrors > 0 && <div>• {totalErrors} critical relationship errors</div>}
                  {totalWarnings > 0 && <div>• {totalWarnings} potential issues</div>}
                  {totalInfos > 0 && <div>• {totalInfos} informational messages</div>}
                  <div className="text-yellow-400 font-medium mt-1">⚠️ These issues need to be addressed</div>
                </div>
              </div>
            );
          }
          return null;
        })()}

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
                        {/* Debug: Show actual workflow_stage values */}
                        {stage.name === 'Queued for Generation' && (
                          <div className="text-xs text-orange-400 mt-1">
                            <div className="font-bold">DEBUG:</div>
                            {(() => {
                              const articles = articlesByStage[stage.name] || [];
                              const actualStages = [...new Set(articles.map(a => a.workflow_stage))];
                              return actualStages.length > 0 ? (
                                <div>Actual stages: {actualStages.join(', ')}</div>
                              ) : (
                                <div>No articles found</div>
                              );
                            })()}
                          </div>
                        )}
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
                        {/* YouTube Monitor Trigger Button - Only for New Suggestions */}
                        {stage.name === 'New Suggestions' && (
                          <div className="mt-2">
                            <Button
                              onClick={triggerYouTubeMonitoring}
                              disabled={isTriggeringYouTube}
                              size="sm"
                              className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs px-2 py-1"
                              title="Trigger YouTube monitoring to scan for new videos"
                            >
                              {isTriggeringYouTube ? (
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                              ) : (
                                <Youtube className="w-3 h-3 mr-1" />
                              )}
                              {isTriggeringYouTube ? 'Triggering...' : 'Trigger YouTube'}
                            </Button>
                          </div>
                        )}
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

              {/* Empty row for spacing */}
              <tr>
                <td colSpan={stages.length} className="py-1"></td>
              </tr>
              
              {/* Pipeline Triggers & Cron Jobs Row */}
              <tr className="border-b border-slate-600">
                <td colSpan={stages.length} className={`text-center font-bold text-xs py-2 border-b border-slate-600 ${hasPipelineIssues() ? 'bg-red-500/20 border-red-500/30 text-red-200' : 'bg-green-500/20 border-green-500/30 text-green-200'}`}>
                  <div className="flex items-center justify-center gap-2 cursor-pointer" onClick={() => setShowTriggersRow(v => !v)}>
                    {showTriggersRow ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    {hasPipelineIssues() ? 'PIPELINE ISSUES DETECTED - CLICK TO VIEW TRIGGERS & CRON JOBS' : 'PIPELINE TRIGGERS & CRON JOBS STATUS - CLICK TO VIEW'}
                  </div>
                </td>
              </tr>
              {showTriggersRow && (
                <tr className="border-b border-slate-600">
                  {stages.map((stage) => {
                    const triggerInfo = getStageTriggerInfo(stage.name);
                    const cronInfo = getStageCronInfo(stage.name);
                    const articles = articlesByStage[stage.name] || [];
                    const hasRecentActivity = recentChanges[stage.name];
                    const hasIssues = !hasRecentActivity && articles.length > 0;
                    
                    return (
                      <td key={stage.name} className={`p-2 border ${hasIssues ? 'border-red-500 bg-red-500/10' : 'border-slate-700/50'}`}>
                        <div className="text-xs">
                          {/* Triggers Section */}
                          <div className="mb-3">
                            <div className="text-green-400 font-medium text-center mb-1">
                              Triggers
                            </div>
                            <div className="space-y-1">
                              {triggerInfo?.triggers?.map((trigger, index) => (
                                <div key={index} className="text-green-300 text-xs">
                                  • {trigger}
                                </div>
                              )) || (
                                <div className="text-slate-500 text-xs italic text-center">No triggers</div>
                              )}
                            </div>
                          </div>

                          {/* Cron Jobs Section */}
                          <div className="mb-3">
                            <div className="text-blue-400 font-medium text-center mb-1">
                              Cron Jobs
                            </div>
                            <div className="space-y-1">
                              {cronInfo?.jobs?.map((job, index) => (
                                <div key={index} className={`text-xs p-1 rounded ${job.status === 'active' ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'bg-red-500/20 text-red-300 border border-red-500/30'}`}>
                                  <div className="font-medium">{job.name}</div>
                                  <div className="text-xs opacity-75">Schedule: {job.schedule}</div>
                                  <div className="text-xs opacity-75">
                                    <div>Last: {(() => {
                                      const diffInSeconds = Math.floor((currentTime.getTime() - job.lastRun.getTime()) / 1000);
                                      if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
                                      if (diffInSeconds < 3600) {
                                        const minutes = Math.floor(diffInSeconds / 60);
                                        const seconds = diffInSeconds % 60;
                                        return `${minutes}:${seconds.toString().padStart(2, '0')} ago`;
                                      }
                                      const hours = Math.floor(diffInSeconds / 3600);
                                      const minutes = Math.floor((diffInSeconds % 3600) / 60);
                                      return `${hours}:${minutes.toString().padStart(2, '0')}:${(diffInSeconds % 60).toString().padStart(2, '0')} ago`;
                                    })()}</div>
                                    <div>Next: {(() => {
                                      const diffInSeconds = Math.floor((job.nextRun.getTime() - currentTime.getTime()) / 1000);
                                      if (diffInSeconds <= 0) return 'Now';
                                      if (diffInSeconds < 60) return `in ${diffInSeconds}s`;
                                      if (diffInSeconds < 3600) {
                                        const minutes = Math.floor(diffInSeconds / 60);
                                        const seconds = diffInSeconds % 60;
                                        return `in ${minutes}:${seconds.toString().padStart(2, '0')}`;
                                      }
                                      const hours = Math.floor(diffInSeconds / 3600);
                                      const minutes = Math.floor((diffInSeconds % 3600) / 60);
                                      return `in ${hours}:${minutes.toString().padStart(2, '0')}:${(diffInSeconds % 60).toString().padStart(2, '0')}`;
                                    })()}</div>
                                    <div className="text-green-400 text-xs">🕐 Live</div>
                                  </div>
                                  
                                  {/* Reset Cron Job Button */}
                                                                  <Button
                                  onClick={() => {
                                    console.log(`🖱️ Reset Cron button clicked for: ${job.name}, ${stage.name}`);
                                    handleCronReset(job.name, stage.name);
                                  }}
                                  variant="outline"
                                  size="sm"
                                  className="mt-1 w-full text-xs border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                                >
                                  Reset Cron
                                </Button>
                                </div>
                              )) || (
                                <div className="text-slate-500 text-xs italic text-center">No cron jobs</div>
                              )}
                            </div>
                          </div>

                          {/* Status Section */}
                          <div>
                            <div className="text-purple-400 font-medium text-center mb-1">
                              Status
                            </div>
                            <div className="space-y-1">
                              <div className={`text-xs font-medium text-center ${hasRecentActivity ? 'text-green-400' : 'text-slate-400'}`}>
                                {hasRecentActivity ? 'Active' : 'Inactive'}
                              </div>
                              {hasRecentActivity && lastUpdateTimes[stage.name] && (
                                <div className="text-green-300 text-xs text-center">
                                  Last: {formatDateTime(lastUpdateTimes[stage.name].toISOString())}
                                </div>
                              )}
                              <div className="text-slate-400 text-xs text-center">
                                {articles.length > 0 ? `${articles.length} articles` : 'No articles'}
                              </div>
                              
                              {/* Reset Stage Button */}
                              <Button
                                onClick={() => {
                                  console.log(`🖱️ Reset Stage button clicked for: ${stage.name}`);
                                  handleStageReset(stage.name);
                                }}
                                variant="outline"
                                size="sm"
                                className="mt-1 w-full text-xs border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                              >
                                Reset Stage
                              </Button>
                            </div>
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              )}
              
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
                            <div className={`font-medium ${article.has_errors ? 'text-red-400' : 'text-white'}`}>
                              {index + 1}. {article.title}
                            </div>
                            <div className={`${article.has_errors ? 'text-red-300' : 'text-slate-400'}`}>
                              ID: {article.id}
                            </div>
                            <div className={`${article.has_errors ? 'text-red-300' : 'text-slate-500'}`}>
                              {formatTime(article.created_at)}
                              {article.has_content && ` • ${article.content_length} chars`}
                            </div>
                            {article.has_errors && (
                              <div className="text-red-400 text-xs mt-1 border border-red-500/30 bg-red-500/10 p-1 rounded">
                                <XCircle className="w-3 h-3 inline-block mr-1" />
                                <div className="font-bold">DATA ERRORS:</div>
                                {article.error_messages?.map((error, idx) => (
                                  <div key={idx} className="text-red-300">• {error}</div>
                                ))}
                              </div>
                            )}
                            {article.missing_fields && article.missing_fields.length > 0 && (
                              <div className="text-yellow-400 text-xs mt-1 border border-yellow-500/30 bg-yellow-500/10 p-1 rounded">
                                <AlertCircle className="w-3 h-3 inline-block mr-1" />
                                <div className="font-bold">MISSING FIELDS:</div>
                                {article.missing_fields.map((field, idx) => (
                                  <div key={idx} className="text-yellow-300">• {field}</div>
                                ))}
                              </div>
                            )}
                            {article.relationship_errors && article.relationship_errors.length > 0 && (
                              <div className="text-orange-400 text-xs mt-1 border border-yellow-500/30 bg-yellow-500/10 p-1 rounded">
                                <AlertTriangle className="w-3 h-3 inline-block mr-1" />
                                <div className="font-bold">RELATIONSHIP ERRORS:</div>
                                {article.relationship_errors.map((error, idx) => (
                                  <div key={idx} className="text-orange-300">• {error.description}</div>
                                ))}
                              </div>
                            )}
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