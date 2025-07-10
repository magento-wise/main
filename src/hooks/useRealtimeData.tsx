import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface RealtimeData {
  articles: any[] | null;
  articlePreviews: any[] | null;
  contentQueue: any[] | null;
  publishingQueue: any[] | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useRealtimeData = (customerId: string): RealtimeData => {
  const [articles, setArticles] = useState<any[] | null>(null);
  const [articlePreviews, setArticlePreviews] = useState<any[] | null>(null);
  const [contentQueue, setContentQueue] = useState<any[] | null>(null);
  const [publishingQueue, setPublishingQueue] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInitialData = async () => {
    if (!customerId) return;
    
    try {
      setLoading(true);
      
      // Fetch articles
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      // Fetch article previews
      const { data: previewsData, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .order('created_at', { ascending: false });

      if (previewsError) throw previewsError;

      // Fetch content queue
      const { data: queueData, error: queueError } = await supabase
        .from('content_queue')
        .select('*')
        .order('created_at', { ascending: false });

      if (queueError) throw queueError;

      // Fetch publishing queue
      const { data: publishingData, error: publishingError } = await supabase
        .from('publishing_queue')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (publishingError) throw publishingError;

      setArticles(articlesData || []);
      setArticlePreviews(previewsData || []);
      setContentQueue(queueData || []);
      setPublishingQueue(publishingData || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching realtime data:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    fetchInitialData();
  };

  useEffect(() => {
    fetchInitialData();

    // Set up real-time subscriptions
    const articlesChannel = supabase
      .channel('articles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'articles',
          filter: `customer_id=eq.${customerId}`
        },
        (payload) => {
          console.log('Articles change:', payload);
          fetchInitialData(); // Refetch data on changes
        }
      )
      .subscribe();

    const previewsChannel = supabase
      .channel('previews-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'article_previews'
        },
        (payload) => {
          console.log('Previews change:', payload);
          fetchInitialData(); // Refetch data on changes
        }
      )
      .subscribe();

    const queueChannel = supabase
      .channel('queue-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'content_queue'
        },
        (payload) => {
          console.log('Queue change:', payload);
          fetchInitialData(); // Refetch data on changes
        }
      )
      .subscribe();

    const publishingChannel = supabase
      .channel('publishing-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'publishing_queue',
          filter: `customer_id=eq.${customerId}`
        },
        (payload) => {
          console.log('Publishing queue change:', payload);
          fetchInitialData(); // Refetch data on changes
        }
      )
      .subscribe();

    // Cleanup subscriptions on unmount
    return () => {
      supabase.removeChannel(articlesChannel);
      supabase.removeChannel(previewsChannel);
      supabase.removeChannel(queueChannel);
      supabase.removeChannel(publishingChannel);
    };
  }, [customerId]);

  return {
    articles,
    articlePreviews,
    contentQueue,
    publishingQueue,
    loading,
    error,
    refetch
  };
};