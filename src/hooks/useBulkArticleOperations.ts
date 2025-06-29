
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface Article {
  id: string;
  title: string;
  content?: string;
  excerpt?: string;
  video_id?: string;
  channel_name?: string;
  status: 'pending' | 'approved' | 'published' | 'rejected';
  featured_image_url?: string;
  wordpress_post_id?: number;
  created_at: string;
  published_at?: string;
  analytics_data?: {
    strategy_settings_used?: any;
    generation_metadata?: any;
  };
}

export const useBulkArticleOperations = (
  articles: Article[],
  setArticles: React.Dispatch<React.SetStateAction<Article[]>>
) => {
  const [selectedArticles, setSelectedArticles] = useState<string[]>([]);

  const handleBulkStatusUpdate = async (newStatus: Article['status']) => {
    if (selectedArticles.length === 0) {
      toast({
        title: "No Selection",
        description: "No articles selected for bulk update.",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('articles')
        .update({ status: newStatus })
        .in('id', selectedArticles);

      if (error) throw error;

      setArticles(prev =>
        prev.map(article =>
          selectedArticles.includes(article.id) ? { ...article, status: newStatus } : article
        )
      );
      setSelectedArticles([]);
      toast({
        title: "Success",
        description: `Bulk update: ${selectedArticles.length} articles updated to ${newStatus}`,
      });
    } catch (error: any) {
      console.error('Error updating article status:', error);
      toast({
        title: "Error",
        description: "Failed to update article status",
        variant: "destructive"
      });
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    try {
      const { error } = await supabase
        .from('articles')
        .delete()
        .in('id', ids);

      if (error) throw error;

      setArticles(prev => prev.filter(article => !ids.includes(article.id)));
      toast({
        title: "Success",
        description: `${ids.length} articles deleted`,
      });
    } catch (error: any) {
      console.error('Error deleting articles:', error);
      toast({
        title: "Error",
        description: "Failed to delete articles",
        variant: "destructive"
      });
    }
  };

  const handleBulkExport = async (ids: string[]) => {
    try {
      const articlesToExport = articles.filter(article => ids.includes(article.id));
      const exportData = JSON.stringify(articlesToExport, null, 2);
      
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `articles-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: `${ids.length} articles exported`,
      });
    } catch (error: any) {
      console.error('Error exporting articles:', error);
      toast({
        title: "Error",
        description: "Failed to export articles",
        variant: "destructive"
      });
    }
  };

  return {
    selectedArticles,
    setSelectedArticles,
    handleBulkStatusUpdate,
    handleBulkDelete,
    handleBulkExport
  };
};
