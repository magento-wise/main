import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface EmailTemplate {
  id: string;
  template_name: string;
  template_type: string;
  subject_line: string;
  body_content: string;
  status: 'active' | 'draft' | 'inactive';
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmailStatistics {
  id: string;
  stat_date: string;
  total_sent: number;
  total_delivered: number;
  total_opened: number;
  total_clicked: number;
  total_bounced: number;
  open_rate: number;
  click_rate: number;
  bounce_rate: number;
}

export interface EmailActivity {
  id: string;
  event_type: string;
  recipient_email: string;
  subject_line: string | null;
  status: string;
  created_at: string;
}

export interface EmailConfiguration {
  id: string;
  setting_key: string;
  setting_value: string;
  description: string | null;
}

export const useEmailStatistics = () => {
  return useQuery({
    queryKey: ['email-statistics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_statistics')
        .select('*')
        .order('stat_date', { ascending: false })
        .limit(2);

      if (error) throw error;
      return data as EmailStatistics[];
    },
  });
};

export const useEmailTemplates = () => {
  return useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as EmailTemplate[];
    },
  });
};

export const useEmailActivity = () => {
  return useQuery({
    queryKey: ['email-activity'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_activity_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data as EmailActivity[];
    },
  });
};

export const useEmailConfiguration = () => {
  return useQuery({
    queryKey: ['email-configuration'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_configuration')
        .select('*');

      if (error) throw error;
      return data as EmailConfiguration[];
    },
  });
};

// Aliases for backwards compatibility
export const useEmailStats = () => {
  return useQuery({
    queryKey: ['email-statistics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_statistics')
        .select('*')
        .order('stat_date', { ascending: false })
        .limit(2);

      if (error) throw error;
      
      if (data && data.length >= 2) {
        return {
          current: data[0],
          previous: data[1]
        };
      }
      
      return {
        current: data?.[0] || {
          total_sent: 0,
          open_rate: 0,
          click_rate: 0,
          bounce_rate: 0
        },
        previous: {
          total_sent: 0,
          open_rate: 0,
          click_rate: 0,
          bounce_rate: 0
        }
      };
    },
  });
};

export const useEmailConfig = () => {
  return useEmailConfiguration();
};

// Mutation for updating email templates
export const useUpdateEmailTemplate = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (templateData: Partial<EmailTemplate> & { id: string }) => {
      const { data, error } = await supabase
        .from('email_templates')
        .update({
          template_name: templateData.template_name,
          subject_line: templateData.subject_line,
          body_content: templateData.body_content,
          status: templateData.status,
          updated_at: new Date().toISOString()
        })
        .eq('id', templateData.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      toast({
        title: 'Template updated',
        description: 'Email template has been updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Update failed',
        description: 'Failed to update email template. Please try again.',
        variant: 'destructive',
      });
    },
  });
};

// Mutation for sending test emails
export const useSendTestEmail = () => {
  return useMutation({
    mutationFn: async ({ templateId, testEmail }: { templateId: string; testEmail: string }) => {
      // Get template data
      const { data: template, error: templateError } = await supabase
        .from('email_templates')
        .select('*')
        .eq('id', templateId)
        .single();

      if (templateError) throw templateError;

      // Call the send-auth-email function for testing
      const { data, error } = await supabase.functions.invoke('send-auth-email', {
        body: {
          user: {
            email: testEmail,
            id: 'test-user-id'
          },
          email_data: {
            token: 'test-token',
            token_hash: 'test-hash',
            redirect_to: window.location.origin,
            email_action_type: 'test',
            site_url: window.location.origin
          },
          template_override: {
            subject: template.subject_line,
            body: template.body_content
          }
        }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: 'Test email sent',
        description: 'Test email has been sent successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Send failed',
        description: 'Failed to send test email. Please try again.',
        variant: 'destructive',
      });
    },
  });
};