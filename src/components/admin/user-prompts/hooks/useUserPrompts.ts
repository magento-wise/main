import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface UserPromptData {
  user_id: string;
  email: string;
  full_name: string;
  company: string | null;
  custom_prompt: string | null;
  updated_at: string;
  strategy_settings: any;
  prompt_length: number;
}

interface UserPromptStats {
  totalUsersWithCustomPrompts: number;
  totalUsers: number;
  mostActiveEditor: string | null;
  recentModifications: number;
  defaultPromptUsage: number;
}

export const useUserPrompts = () => {
  const queryClient = useQueryClient();

  // Fetch all users with their prompt data
  const { data: users = [], isLoading, error, refetch } = useQuery({
    queryKey: ['admin-user-prompts'],
    queryFn: async (): Promise<UserPromptData[]> => {
      console.log('Fetching user prompts data...');
      
      const { data, error } = await supabase
        .from('customers')
        .select(`
          user_id,
          email,
          full_name,
          company,
          strategy_settings,
          updated_at
        `)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Error fetching user prompts:', error);
        throw error;
      }

      // Process the data to extract custom prompts and calculate lengths
      const processedUsers = data.map(user => {
        const strategySettings = user.strategy_settings as any;
        const customPrompt = strategySettings?.customPrompt || null;
        
        return {
          ...user,
          custom_prompt: customPrompt,
          prompt_length: customPrompt ? customPrompt.length : 0
        };
      });

      console.log('Fetched user prompts:', processedUsers.length);
      return processedUsers;
    }
  });

  // Calculate stats
  const stats: UserPromptStats = {
    totalUsers: users.length,
    totalUsersWithCustomPrompts: users.filter(u => u.custom_prompt).length,
    mostActiveEditor: users.find(u => u.custom_prompt && u.prompt_length > 0)?.full_name || null,
    recentModifications: users.filter(u => {
      const updatedAt = new Date(u.updated_at);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return updatedAt > weekAgo && u.custom_prompt;
    }).length,
    defaultPromptUsage: users.length > 0 ? 
      Math.round(((users.length - users.filter(u => u.custom_prompt).length) / users.length) * 100) : 100
  };

  // Update user prompt mutation
  const updatePromptMutation = useMutation({
    mutationFn: async ({ userId, prompt }: { userId: string; prompt: string }) => {
      console.log('Updating prompt for user:', userId);
      
      // First get the current strategy_settings
      const { data: currentData, error: fetchError } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('user_id', userId)
        .single();

      if (fetchError) throw fetchError;

      const currentSettings = (currentData?.strategy_settings as any) || {};
      const updatedSettings = {
        ...currentSettings,
        customPrompt: prompt.trim() || null
      };

      const { error } = await supabase
        .from('customers')
        .update({ 
          strategy_settings: updatedSettings,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (error) throw error;

      // Log the action for audit trail
      console.log(`Prompt updated for user ${userId}:`, prompt.substring(0, 100) + '...');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user-prompts'] });
      toast({
        title: "Prompt Updated",
        description: "User prompt has been successfully updated.",
      });
    },
    onError: (error) => {
      console.error('Error updating prompt:', error);
      toast({
        title: "Update Failed",
        description: "Failed to update user prompt. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Reset user prompt mutation
  const resetPromptMutation = useMutation({
    mutationFn: async (userId: string) => {
      console.log('Resetting prompt for user:', userId);
      
      // Get current strategy_settings and remove customPrompt
      const { data: currentData, error: fetchError } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('user_id', userId)
        .single();

      if (fetchError) throw fetchError;

      const currentSettings = (currentData?.strategy_settings as any) || {};
      const updatedSettings = { ...currentSettings };
      delete updatedSettings.customPrompt;

      const { error } = await supabase
        .from('customers')
        .update({ 
          strategy_settings: updatedSettings,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (error) throw error;

      console.log(`Prompt reset for user ${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user-prompts'] });
      toast({
        title: "Prompt Reset",
        description: "User prompt has been reset to default.",
      });
    },
    onError: (error) => {
      console.error('Error resetting prompt:', error);
      toast({
        title: "Reset Failed",
        description: "Failed to reset user prompt. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Bulk reset mutation
  const bulkResetMutation = useMutation({
    mutationFn: async (userIds: string[]) => {
      console.log('Bulk resetting prompts for users:', userIds);
      
      for (const userId of userIds) {
        // Get current strategy_settings and remove customPrompt
        const { data: currentData, error: fetchError } = await supabase
          .from('customers')
          .select('strategy_settings')
          .eq('user_id', userId)
          .single();

        if (fetchError) {
          console.error(`Error fetching data for user ${userId}:`, fetchError);
          continue;
        }

        const currentSettings = (currentData?.strategy_settings as any) || {};
        const updatedSettings = { ...currentSettings };
        delete updatedSettings.customPrompt;

        const { error } = await supabase
          .from('customers')
          .update({ 
            strategy_settings: updatedSettings,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId);

        if (error) {
          console.error(`Error resetting prompt for user ${userId}:`, error);
        }
      }
    },
    onSuccess: (_, userIds) => {
      queryClient.invalidateQueries({ queryKey: ['admin-user-prompts'] });
      toast({
        title: "Bulk Reset Complete",
        description: `Successfully reset prompts for ${userIds.length} users.`,
      });
    },
    onError: (error) => {
      console.error('Error in bulk reset:', error);
      toast({
        title: "Bulk Reset Failed",
        description: "Failed to reset some user prompts. Please try again.",
        variant: "destructive"
      });
    }
  });

  return {
    users,
    stats,
    isLoading,
    error,
    refetch,
    updatePrompt: updatePromptMutation.mutateAsync,
    resetPrompt: resetPromptMutation.mutateAsync,
    bulkReset: bulkResetMutation.mutateAsync,
    isUpdating: updatePromptMutation.isPending,
    isResetting: resetPromptMutation.isPending,
    isBulkResetting: bulkResetMutation.isPending
  };
};