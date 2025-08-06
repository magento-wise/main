
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface BannerSettings {
  id: string;
  user_id: string;
  color_intensity: number;
  style_preference: string;
  brand_colors: string[];
  logo_placement: string;
  text_style: string;
  created_at: string;
  updated_at: string;
}

export const useBannerSettings = (userId: string) => {
  const queryClient = useQueryClient();

  const { data: settings, isLoading, error } = useQuery({
    queryKey: ['banner-settings', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('banner_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows returned
      return data;
    },
    enabled: !!userId
  });

  const updateSettings = useMutation({
    mutationFn: async (newSettings: Partial<BannerSettings>) => {
      if (settings) {
        // Update existing settings
        const { data, error } = await supabase
          .from('banner_settings')
          .update({
            ...newSettings,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Create new settings
        const { data, error } = await supabase
          .from('banner_settings')
          .insert([{
            user_id: userId,
            ...newSettings
          }])
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banner-settings', userId] });
      toast.success('Banner settings updated successfully');
    },
    onError: (error) => {
      console.error('Error updating banner settings:', error);
      toast.error('Failed to update banner settings');
    }
  });

  return {
    settings,
    isLoading,
    error,
    updateSettings
  };
};
