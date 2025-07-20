
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export interface ArticleBanner {
  id?: string;
  article_id: string;
  customer_id: string;
  banner_url?: string;
  banner_prompt?: string;
  ai_service_used?: string;
  generation_settings?: any;
  banner_width?: number;
  banner_height?: number;
  file_size_bytes?: number;
  file_format?: string;
  generation_status?: 'draft' | 'pending' | 'approved' | 'rejected' | 'generating' | 'completed' | 'published' | 'failed';
  generation_started_at?: string;
  generation_completed_at?: string;
  error_message?: string;
  created_at?: string;
  updated_at?: string;
  actual_image_size?: string;
  dalle_model_used?: string;
  generation_duration_ms?: number;
  is_featured?: boolean;
  preview_id?: string;
}

export const useArticleBanners = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Create a new article banner record with article-specific validation
  const createArticleBanner = async (articleId: string, bannerData: Partial<ArticleBanner>) => {
    if (!user || !articleId) {
      console.error('User or article ID missing for banner creation');
      return null;
    }

    try {
      setLoading(true);

      // Verify the article belongs to this user before creating banner
      const { data: articleData, error: articleError } = await supabase
        .from('articles')
        .select('id, customer_id, title')
        .eq('id', articleId)
        .single();

      if (articleError || !articleData) {
        throw new Error('Article not found or access denied');
      }

      const bannerRecord = {
        ...bannerData,
        article_id: articleId,
        customer_id: articleData.customer_id
      };

      // Check if banner already exists for this article
      const { data: existingBanner } = await supabase
        .from('article_banners')
        .select('id')
        .eq('article_id', articleId)
        .eq('customer_id', articleData.customer_id)
        .maybeSingle();

      let result;
      if (existingBanner) {
        // Update existing banner
        result = await supabase
          .from('article_banners')
          .update(bannerRecord)
          .eq('id', existingBanner.id)
          .select()
          .single();
      } else {
        // Create new banner
        result = await supabase
          .from('article_banners')
          .insert([bannerRecord])
          .select()
          .single();
      }

      if (result.error) throw result.error;
      
      console.log(`Banner ${existingBanner ? 'updated' : 'created'} for article: ${articleData.title}`);
      return result.data;
    } catch (error) {
      console.error('Error creating article banner:', error);
      toast({
        title: "Error",
        description: "Failed to create banner record",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Update an existing article banner
  const updateArticleBanner = async (bannerId: string, updates: Partial<ArticleBanner>) => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('article_banners')
        .update(updates)
        .eq('id', bannerId)
        .eq('customer_id', (await supabase.from('customers').select('id').eq('user_id', user?.id).single()).data?.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating article banner:', error);
      toast({
        title: "Error",
        description: "Failed to update banner",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Get banner for a specific article with article context
  const getArticleBanner = async (articleId: string) => {
    if (!user || !articleId) return null;

    try {
      // Get customer ID first
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!customer) return null;

      const { data, error } = await supabase
        .from('article_banners')
        .select(`
          *,
          articles (
            title,
            excerpt
          )
        `)
        .eq('article_id', articleId)
        .eq('customer_id', customer.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error getting article banner:', error);
      return null;
    }
  };

  // Get all banners for the current user with article information
  const getUserBanners = async () => {
    if (!user) return [];

    try {
      // Get customer ID first
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!customer) return [];

      const { data, error } = await supabase
        .from('article_banners')
        .select(`
          *,
          articles (
            title,
            excerpt,
            status
          )
        `)
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting user banners:', error);
      return [];
    }
  };

  // Check if article has an associated banner
  const hasArticleBanner = async (articleId: string): Promise<boolean> => {
    if (!user || !articleId) return false;

    try {
      // Get customer ID first
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!customer) return false;

      const { data, error } = await supabase
        .from('article_banners')
        .select('id')
        .eq('article_id', articleId)
        .eq('customer_id', customer.id)
        .eq('generation_status', 'completed')
        .maybeSingle();

      if (error) throw error;
      return !!data;
    } catch (error) {
      console.error('Error checking article banner:', error);
      return false;
    }
  };

  return {
    loading,
    createArticleBanner,
    updateArticleBanner,
    getArticleBanner,
    getUserBanners,
    hasArticleBanner
  };
};
