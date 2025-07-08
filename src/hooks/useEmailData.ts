import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

// Types for email data
export interface EmailTemplate {
  id: string;
  template_name: string;
  template_type: string;
  subject_line: string;
  body_content: string;
  status: 'active' | 'draft' | 'inactive';
  last_used_at?: string;
  created_at: string;
  updated_at: string;
}

export interface EmailActivity {
  id: string;
  event_type: string;
  recipient_email: string;
  subject_line?: string;
  status: string;
  created_at: string;
}

export interface EmailStats {
  total_sent: number;
  total_delivered: number;
  total_opened: number;
  total_clicked: number;
  total_bounced: number;
  open_rate: number;
  click_rate: number;
  bounce_rate: number;
}

export interface EmailConfig {
  setting_key: string;
  setting_value: string;
  description?: string;
}

// Hook for fetching email statistics
export const useEmailStats = () => {
  return useQuery({
    queryKey: ['email-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_statistics')
        .select('*')
        .order('stat_date', { ascending: false })
        .limit(2);

      if (error) throw error;
      
      const current = data?.[0] || {
        total_sent: 0,
        total_delivered: 0,
        total_opened: 0,
        total_clicked: 0,
        total_bounced: 0,
        open_rate: 0,
        click_rate: 0,
        bounce_rate: 0,
      };

      const previous = data?.[1] || current;

      return {
        current: current as EmailStats,
        previous: previous as EmailStats,
      };
    },
  });
};

// Hook for fetching email templates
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

// Hook for fetching email activity
export const useEmailActivity = () => {
  return useQuery({
    queryKey: ['email-activity'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_activity_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as EmailActivity[];
    },
  });
};

// Hook for fetching email configuration
export const useEmailConfig = () => {
  return useQuery({
    queryKey: ['email-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_configuration')
        .select('*');

      if (error) throw error;
      return data as EmailConfig[];
    },
  });
};

// Hook for updating email template
export const useUpdateEmailTemplate = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EmailTemplate> & { id: string }) => {
      const { data, error } = await supabase
        .from('email_templates')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      toast({
        title: "Template updated",
        description: "Email template has been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating template",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

// Hook for sending test email
export const useSendTestEmail = () => {
  return useMutation({
    mutationFn: async ({ templateId, testEmail }: { templateId: string; testEmail: string }) => {
      const { data, error } = await supabase.functions.invoke('send-test-email', {
        body: { templateId, testEmail }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Test email sent",
        description: "Test email has been sent successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error sending test email",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

// Hook for updating email configuration
export const useUpdateEmailConfig = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ setting_key, setting_value }: { setting_key: string; setting_value: string }) => {
      const { data, error } = await supabase
        .from('email_configuration')
        .update({ setting_value })
        .eq('setting_key', setting_key)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-config'] });
      toast({
        title: "Configuration updated",
        description: "Email configuration has been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating configuration",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};