import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface BannerPrompt {
  id: string;
  user_id: string;
  prompt_text: string;
  category: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useBannerPrompts = (userId: string) => {
  const queryClient = useQueryClient();

  const { data: prompts, isLoading, error } = useQuery({
    queryKey: ['banner-prompts', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('banner_prompts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!userId
  });

  const addPrompt = useMutation({
    mutationFn: async (newPrompt: Omit<BannerPrompt, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('banner_prompts')
        .insert([{
          user_id: userId,
          ...newPrompt
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banner-prompts', userId] });
      toast.success('Banner prompt added successfully');
    },
    onError: (error) => {
      console.error('Error adding banner prompt:', error);
      toast.error('Failed to add banner prompt');
    }
  });

  const updatePrompt = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BannerPrompt> & { id: string }) => {
      const { data, error } = await supabase
        .from('banner_prompts')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banner-prompts', userId] });
      toast.success('Banner prompt updated successfully');
    },
    onError: (error) => {
      console.error('Error updating banner prompt:', error);
      toast.error('Failed to update banner prompt');
    }
  });

  const deletePrompt = useMutation({
    mutationFn: async (promptId: string) => {
      const { error } = await supabase
        .from('banner_prompts')
        .delete()
        .eq('id', promptId)
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banner-prompts', userId] });
      toast.success('Banner prompt deleted successfully');
    },
    onError: (error) => {
      console.error('Error deleting banner prompt:', error);
      toast.error('Failed to delete banner prompt');
    }
  });

  return {
    prompts,
    isLoading,
    error,
    addPrompt,
    updatePrompt,
    deletePrompt
  };
};