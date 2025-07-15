import { supabase } from '@/integrations/supabase/client';
import { FieldMapping } from './DatabaseDiscoveryService';

export interface PipelineOverview {
  total: number;
  statusCounts: Record<string, number>;
  recentActivity: number;
  processingProgress: number;
}

export interface PipelineItem {
  id: string;
  title: string;
  status: string;
  stage: string;
  priority?: number;
  progress?: number;
  createdAt: string;
  updatedAt?: string;
  videoUrl?: string;
  channelName?: string;
  metadata?: Record<string, any>;
}

export class AdaptiveQueryBuilder {
  async buildPipelineOverview(
    tableName: string, 
    mappedFields: FieldMapping, 
    userId: string
  ): Promise<PipelineOverview> {
    try {
      let baseQuery;
      let userField = mappedFields.userId || mappedFields.customerId;

      // Build base query based on table type
      switch (tableName) {
        case 'content_queue':
          baseQuery = supabase.from('content_queue');
          userField = mappedFields.customerId || 'client_id';
          break;
        case 'articles':
          baseQuery = supabase.from('articles');
          userField = mappedFields.customerId || 'customer_id';
          break;
        case 'article_previews':
          baseQuery = supabase.from('article_previews');
          userField = mappedFields.userId || 'user_id';
          break;
        case 'processing_events':
          baseQuery = supabase.from('processing_events');
          userField = mappedFields.customerId || 'customer_id';
          break;
        default:
          throw new Error(`Unsupported table: ${tableName}`);
      }

      // Get total count
      const { count: total } = await baseQuery
        .select('*', { count: 'exact', head: true })
        .eq(userField!, userId);

      // Get status counts if status field exists
      let statusCounts: Record<string, number> = {};
      if (mappedFields.status) {
        const { data: statusData } = await baseQuery
          .select(mappedFields.status)
          .eq(userField!, userId);

        if (statusData) {
          statusCounts = statusData.reduce((acc: Record<string, number>, item: any) => {
            const status = item[mappedFields.status!] || 'unknown';
            acc[status] = (acc[status] || 0) + 1;
            return acc;
          }, {});
        }
      }

      // Calculate recent activity (last 24 hours)
      let recentActivity = 0;
      if (mappedFields.createdAt) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        const { count: recentCount } = await baseQuery
          .select('*', { count: 'exact', head: true })
          .eq(userField!, userId)
          .gte(mappedFields.createdAt, yesterday.toISOString());

        recentActivity = recentCount || 0;
      }

      // Calculate average processing progress
      let processingProgress = 0;
      if (mappedFields.progress) {
        const { data: progressData } = await baseQuery
          .select(mappedFields.progress)
          .eq(userField!, userId)
          .not(mappedFields.progress, 'is', null);

        if (progressData && progressData.length > 0) {
          const totalProgress = progressData.reduce((sum: number, item: any) => {
            return sum + (item[mappedFields.progress!] || 0);
          }, 0);
          processingProgress = Math.round(totalProgress / progressData.length);
        }
      }

      return {
        total: total || 0,
        statusCounts,
        recentActivity,
        processingProgress
      };

    } catch (error) {
      console.error(`Error building pipeline overview for ${tableName}:`, error);
      return {
        total: 0,
        statusCounts: {},
        recentActivity: 0,
        processingProgress: 0
      };
    }
  }

  async buildArticlesList(
    tableName: string,
    mappedFields: FieldMapping,
    userId: string,
    limit = 20,
    offset = 0
  ): Promise<PipelineItem[]> {
    try {
      let baseQuery;
      let userField = mappedFields.userId || mappedFields.customerId;
      let selectFields = '*';

      // Build query based on table type
      switch (tableName) {
        case 'content_queue':
          baseQuery = supabase.from('content_queue');
          userField = 'client_id';
          break;
        case 'articles':
          baseQuery = supabase.from('articles');
          userField = 'customer_id';
          break;
        case 'article_previews':
          baseQuery = supabase.from('article_previews');
          userField = 'user_id';
          break;
        case 'processing_events':
          baseQuery = supabase.from('processing_events');
          userField = 'customer_id';
          break;
        default:
          throw new Error(`Unsupported table: ${tableName}`);
      }

      let query = baseQuery
        .select(selectFields)
        .eq(userField!, userId)
        .range(offset, offset + limit - 1);

      // Order by created date if available
      if (mappedFields.createdAt) {
        query = query.order(mappedFields.createdAt, { ascending: false });
      }

      const { data, error } = await query;

      if (error) {
        console.error(`Error fetching data from ${tableName}:`, error);
        return [];
      }

      // Transform data to PipelineItem format and filter out unwanted stages
      const transformedItems = (data || []).map((item: any) => ({
        id: item[mappedFields.id || 'id'],
        title: item[mappedFields.title || 'title'] || item[mappedFields.title || 'suggested_title'] || `Item ${item[mappedFields.id || 'id']?.substring(0, 8)}`,
        status: item[mappedFields.status || 'status'] || 'unknown',
        stage: this.mapWorkflowStageToStage(item, tableName),
        priority: item[mappedFields.priority || 'priority'],
        progress: item[mappedFields.progress || 'progress'],
        createdAt: item[mappedFields.createdAt || 'created_at'],
        updatedAt: item[mappedFields.updatedAt || 'updated_at'],
        videoUrl: item[mappedFields.videoUrl || 'video_url'],
        channelName: item[mappedFields.channelName || 'channel_name'] || item[mappedFields.channelName || 'channel'],
        metadata: {
          tableName,
          originalData: item
        }
      }));

      // Only return items with valid stages for our 4-stage pipeline
      const validStages = ['awaiting_review', 'final_approval', 'publishing_queue', 'published'];
      return transformedItems.filter(item => validStages.includes(item.stage));

    } catch (error) {
      console.error(`Error building articles list for ${tableName}:`, error);
      return [];
    }
  }

  private mapWorkflowStageToStage(item: any, tableName: string): string {
    // For articles table, use workflow_stage field for better stage mapping
    if (tableName === 'articles' && item.workflow_stage) {
      const workflowStage = item.workflow_stage.toLowerCase();
      
      if (workflowStage === 'awaiting_final_approval') return 'final_approval';
      if (workflowStage === 'publishing' || workflowStage === 'queued_for_publishing') return 'publishing_queue';
      if (workflowStage === 'published') return 'published';
      
      // All other stages map to unknown for processing
      return 'unknown';
    }
    
    // For article_previews table, map to awaiting_review
    if (tableName === 'article_previews') {
      const status = (item.status || '').toLowerCase();
      if (['processing', 'ready', 'pending'].some(s => status.includes(s))) {
        return 'awaiting_review';
      }
      return 'unknown';
    }
    
    // Fall back to status-based mapping for other tables or when workflow_stage is not available
    const status = item.status || item.workflow_stage || 'unknown';
    return this.mapStatusToStage(status);
  }

  private mapStatusToStage(status?: string): string {
    if (!status) return 'unknown';
    
    const statusLower = status.toLowerCase();
    
    // Map to our 4-stage pipeline
    if (['awaiting_review', 'processing', 'ready', 'pending'].some(s => statusLower.includes(s))) {
      return 'awaiting_review';
    }
    if (['final_approval', 'awaiting_final_approval', 'needs_approval'].some(s => statusLower.includes(s))) {
      return 'final_approval';
    }
    if (['publishing', 'queued_for_publishing', 'scheduled', 'publishing_queue'].some(s => statusLower.includes(s))) {
      return 'publishing_queue';
    }
    if (['complete', 'completed', 'finished', 'done', 'published'].some(s => statusLower.includes(s))) {
      return 'published';
    }
    
    // Everything else goes to unknown/processing
    return 'unknown';
  }

  calculateStageProgress(stage: string): number {
    const progressMap: Record<string, number> = {
      'awaiting_review': 25,
      'final_approval': 50,
      'publishing_queue': 80,
      'published': 100,
      'unknown': 10
    };
    return progressMap[stage] || 0;
  }
}

export const adaptiveQueryBuilder = new AdaptiveQueryBuilder();