import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export type UserPrivilege = 
  | 'admin_full_access'
  | 'view_all_users'
  | 'manage_users'
  | 'delete_users'
  | 'view_content'
  | 'manage_content'
  | 'delete_content'
  | 'view_analytics'
  | 'manage_system_settings'
  | 'manage_api_keys'
  | 'view_audit_logs'
  | 'manage_developers'
  | 'view_financial_data'
  | 'manage_notifications';

export interface UserPrivilegeRecord {
  id: string;
  user_id: string;
  privilege: UserPrivilege;
  granted_by: string | null;
  granted_at: string;
  expires_at: string | null;
  is_active: boolean;
  notes: string | null;
}

export const useUserPrivileges = (userId?: string) => {
  const { user } = useAuth();
  const targetUserId = userId || user?.id;

  return useQuery({
    queryKey: ['user-privileges', targetUserId],
    queryFn: async () => {
      if (!targetUserId) return [];
      
      const { data, error } = await supabase
        .from('user_privileges')
        .select('*')
        .eq('user_id', targetUserId)
        .eq('is_active', true)
        .order('granted_at', { ascending: false });

      if (error) throw error;
      return data as UserPrivilegeRecord[];
    },
    enabled: !!targetUserId
  });
};

export const useHasPrivilege = (privilege: UserPrivilege) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['has-privilege', user?.id, privilege],
    queryFn: async () => {
      if (!user?.id) return false;
      
      const { data, error } = await supabase
        .rpc('user_has_privilege', {
          p_user_id: user.id,
          p_privilege: privilege
        });

      if (error) throw error;
      return data as boolean;
    },
    enabled: !!user?.id
  });
};

export const useAllUserPrivileges = () => {
  return useQuery({
    queryKey: ['all-user-privileges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_privileges')
        .select(`
          *,
          profiles:user_id (
            full_name,
            username
          )
        `)
        .eq('is_active', true)
        .order('granted_at', { ascending: false });

      if (error) throw error;
      return data;
    }
  });
};

export const useGrantPrivilege = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      privilege,
      expiresAt,
      notes
    }: {
      userId: string;
      privilege: UserPrivilege;
      expiresAt?: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('user_privileges')
        .insert({
          user_id: userId,
          privilege,
          expires_at: expiresAt,
          notes
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-privileges'] });
      queryClient.invalidateQueries({ queryKey: ['all-user-privileges'] });
      queryClient.invalidateQueries({ queryKey: ['has-privilege'] });
      toast.success('Privilege granted successfully');
    },
    onError: (error) => {
      toast.error('Failed to grant privilege: ' + error.message);
    }
  });
};

export const useRevokePrivilege = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (privilegeId: string) => {
      const { error } = await supabase
        .from('user_privileges')
        .update({ is_active: false })
        .eq('id', privilegeId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-privileges'] });
      queryClient.invalidateQueries({ queryKey: ['all-user-privileges'] });
      queryClient.invalidateQueries({ queryKey: ['has-privilege'] });
      toast.success('Privilege revoked successfully');
    },
    onError: (error) => {
      toast.error('Failed to revoke privilege: ' + error.message);
    }
  });
};