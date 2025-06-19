
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export interface ArticleBanner {
  id?: string;
  article_id: string;
  user_id: string;
  customer_id: string;
  banner_url?: string;
  banner_prompt?: string;
  ai_service_used?: string;
  generation_settings?: any;
  banner_width?: number;
  banner_height?: number;
  file_size_bytes?: number;
  file_format?: string;
  generation_status?: string;
  generation_started_at?: string;
  generation_completed_at?: string;
  error_message?: string;
}

export const useArticleBanners = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Create a new article banner record
  const createArticleBanner = async (articleId: string, bannerData: Partial<ArticleBanner>) => {
    if (!user) return null;

    try {
      setLoading(true);

      // Get customer_id from customers table
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      const bannerRecord = {
        ...bannerData,
        article_id: articleId,
        user_id: user.id,
        customer_id: customerData.id
      };

      const { data, error } = await supabase
        .from('article_banners')
        .insert([bannerRecord])
        .select()
        .single();

      if (error) throw error;
      return data;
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

  // Get banner for a specific article
  const getArticleBanner = async (articleId: string) => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('article_banners')
        .select('*')
        .eq('article_id', articleId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error getting article banner:', error);
      return null;
    }
  };

  // Get all banners for the current user
  const getUserBanners = async () => {
    if (!user) return [];

    try {
      const { data, error } = await supabase
        .from('article_banners')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting user banners:', error);
      return [];
    }
  };

  return {
    loading,
    createArticleBanner,
    updateArticleBanner,
    getArticleBanner,
    getUserBanners
  };
};
