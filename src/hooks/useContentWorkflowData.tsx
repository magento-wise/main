import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface WorkflowItem {
  id: string;
  title: string;
  stage: string;
  status: string;
  channel_name?: string;
  video_url?: string;
  created_at: string;
  updated_at: string;
  time_in_stage: string;
  error_message?: string;
}

interface WorkflowStats {
  processing_queue: number;
  awaiting_review: number;
  banner_approval: number;
  full_generation: number;
  final_approval: number;
  publishing_queue: number;
  published: number;
  total: number;
}

interface ContentWorkflowData {
  items: WorkflowItem[];
  stats: WorkflowStats;
  loading: boolean;
  error: string | null;
  lastUpdated: Date;
  refresh: () => void;
}

// Status mapping from database to workflow stages
const statusToStageMap: Record<string, string> = {
  'processing': 'processing_queue',
  'pending': 'processing_queue',
  'preview_ready': 'awaiting_review',
  'awaiting_banner': 'banner_approval',
  'banner_approved': 'full_generation',
  'article_ready': 'final_approval',
  'ready_to_publish': 'publishing_queue',
  'published': 'published'
};

export const useContentWorkflowData = (): ContentWorkflowData => {
  const { user } = useAuth();
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [stats, setStats] = useState<WorkflowStats>({
    processing_queue: 0,
    awaiting_review: 0,
    banner_approval: 0,
    full_generation: 0,
    final_approval: 0,
    publishing_queue: 0,
    published: 0,
    total: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const calculateTimeInStage = (createdAt: string, updatedAt: string): string => {
    const created = new Date(createdAt);
    const updated = new Date(updatedAt);
    const now = new Date();
    
    // Use the more recent timestamp
    const referenceTime = updated > created ? updated : created;
    const diffMs = now.getTime() - referenceTime.getTime();
    
    const minutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  const fetchWorkflowData = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Get customer ID for the current user
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        throw new Error('Customer not found');
      }

      // Fetch articles data
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select(`
          id,
          title,
          status,
          channel_name,
          video_id,
          created_at,
          updated_at,
          workflow_stage,
          queued_for_generation_at,
          full_article_generated_at,
          final_approval_at,
          published_at
        `)
        .eq('customer_id', customer.id)
        .order('updated_at', { ascending: false });

      if (articlesError) throw articlesError;

      // Fetch article previews data
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select(`
          id,
          suggested_title,
          status,
          channel_name,
          video_url,
          created_at,
          updated_at,
          video_id
        `)
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (previewsError) throw previewsError;

      // Transform data to workflow items
      const workflowItems: WorkflowItem[] = [];

      // Process articles
      articles?.forEach(article => {
        let stage = 'processing_queue';
        let status = article.status || 'processing';

        // Determine stage based on workflow_stage and status
        if (article.workflow_stage) {
          switch (article.workflow_stage) {
            case 'queued_for_generation':
              stage = 'full_generation';
              break;
            case 'awaiting_final_approval':
              stage = 'final_approval';
              break;
            case 'queued_for_publishing':
              stage = 'publishing_queue';
              break;
            case 'published':
              stage = 'published';
              break;
            default:
              stage = statusToStageMap[status] || 'processing_queue';
          }
        } else {
          stage = statusToStageMap[status] || 'processing_queue';
        }

        workflowItems.push({
          id: article.id,
          title: article.title,
          stage,
          status,
          channel_name: article.channel_name,
          video_url: article.video_id ? `https://youtube.com/watch?v=${article.video_id}` : undefined,
          created_at: article.created_at,
          updated_at: article.updated_at,
          time_in_stage: calculateTimeInStage(article.created_at, article.updated_at)
        });
      });

      // Process article previews
      previews?.forEach(preview => {
        let stage = 'awaiting_review';
        let status = preview.status || 'pending';

        if (preview.status === 'approved') {
          stage = 'full_generation';
        } else if (preview.status === 'pending') {
          stage = 'awaiting_review';
        }

        workflowItems.push({
          id: preview.id,
          title: preview.suggested_title,
          stage,
          status,
          channel_name: preview.channel_name,
          video_url: preview.video_url,
          created_at: preview.created_at,
          updated_at: preview.updated_at,
          time_in_stage: calculateTimeInStage(preview.created_at, preview.updated_at)
        });
      });

      // Calculate stats
      const newStats: WorkflowStats = {
        processing_queue: workflowItems.filter(item => item.stage === 'processing_queue').length,
        awaiting_review: workflowItems.filter(item => item.stage === 'awaiting_review').length,
        banner_approval: workflowItems.filter(item => item.stage === 'banner_approval').length,
        full_generation: workflowItems.filter(item => item.stage === 'full_generation').length,
        final_approval: workflowItems.filter(item => item.stage === 'final_approval').length,
        publishing_queue: workflowItems.filter(item => item.stage === 'publishing_queue').length,
        published: workflowItems.filter(item => item.stage === 'published').length,
        total: workflowItems.length
      };

      setItems(workflowItems);
      setStats(newStats);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching workflow data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch workflow data');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const refresh = useCallback(() => {
    fetchWorkflowData();
  }, [fetchWorkflowData]);

  // Initial fetch and auto-refresh every 15 seconds
  useEffect(() => {
    fetchWorkflowData();
    
    const interval = setInterval(fetchWorkflowData, 15000); // 15 seconds

    return () => clearInterval(interval);
  }, [fetchWorkflowData]);

  return {
    items,
    stats,
    loading,
    error,
    lastUpdated,
    refresh
  };
};