
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useArticleData = (userId: string) => {
  const { data: articles, isLoading, error } = useQuery({
    queryKey: ['articles', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!userId
  });

  const { data: previews, isLoading: previewsLoading, error: previewsError } = useQuery({
    queryKey: ['article-previews', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!userId
  });

  return {
    articles,
    previews,
    isLoading: isLoading || previewsLoading,
    error: error || previewsError
  };
};
