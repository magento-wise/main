import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface RealtimeData {
  articles: any[] | null;
  articlePreviews: any[] | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useRealtimeData = (customerId: string, userId?: string): RealtimeData => {
  const [articles, setArticles] = useState<any[] | null>(null);
  const [articlePreviews, setArticlePreviews] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInitialData = async () => {
    if (!customerId) return;
    
    try {
      setLoading(true);
      
      // Fetch articles - filter by customer_id and user_id
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .eq('user_id', userId) // Ensure user only sees their own articles
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      // Fetch article previews - filter by customer_id and user_id
      const { data: previewsData, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('customer_id', customerId)
        .eq('user_id', userId) // Ensure user only sees their own previews
        .order('created_at', { ascending: false });

      if (previewsError) throw previewsError;

      setArticles(articlesData || []);
      setArticlePreviews(previewsData || []);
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
    // Only proceed if we have a valid customerId and userId
    if (!customerId || !userId) {
      console.log('🔍 DEBUGGING: No customerId or userId provided, skipping data fetch');
      setArticles(null);
      setArticlePreviews(null);
      setLoading(false);
      return;
    }

    console.log('🔄 DEBUGGING: Setting up data fetch for customerId:', customerId, 'userId:', userId);
    fetchInitialData();

    // Set up real-time subscriptions with optimistic updates
    const articlesChannel = supabase
      .channel('articles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'articles',
          filter: `customer_id=eq.${customerId} AND user_id=eq.${userId}`
        },
        (payload) => {
          console.log('Articles change:', payload);
          
          // Handle real-time updates optimistically without full refetch
          setArticles(current => {
            if (!current) return current;
            
            switch (payload.eventType) {
              case 'INSERT':
                return [payload.new, ...current];
              case 'UPDATE':
                return current.map(article => 
                  article.id === payload.new.id ? payload.new : article
                );
              case 'DELETE':
                return current.filter(article => article.id !== payload.old.id);
              default:
                return current;
            }
          });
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
          table: 'article_previews',
          filter: `customer_id=eq.${customerId} AND user_id=eq.${userId}`
        },
        (payload) => {
          console.log('Previews change:', payload);
          
          // Handle real-time updates optimistically without full refetch
          setArticlePreviews(current => {
            if (!current) return current;
            
            switch (payload.eventType) {
              case 'INSERT':
                return [payload.new, ...current];
              case 'UPDATE':
                // If preview is approved, remove it from the list since it moves to articles
                if (payload.new.status === 'approved' || payload.new.approved_at) {
                  return current.filter(preview => preview.id !== payload.new.id);
                }
                // Otherwise just update the preview
                return current.map(preview => 
                  preview.id === payload.new.id ? payload.new : preview
                );
              case 'DELETE':
                return current.filter(preview => preview.id !== payload.old.id);
              default:
                return current;
            }
          });
        }
      )
      .subscribe();

    // Cleanup subscriptions on unmount
    return () => {
      supabase.removeChannel(articlesChannel);
      supabase.removeChannel(previewsChannel);
    };
  }, [customerId, userId]);

  return {
    articles,
    articlePreviews,
    loading,
    error,
    refetch
  };
};