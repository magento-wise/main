-- Create email templates table
CREATE TABLE public.email_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_name TEXT NOT NULL,
  template_type TEXT NOT NULL, -- 'welcome', 'password_reset', 'article_notification', 'newsletter'
  subject_line TEXT NOT NULL,
  body_content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'draft', 'inactive'
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create email activity log table
CREATE TABLE public.email_activity_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL, -- 'sent', 'delivered', 'opened', 'clicked', 'bounced'
  recipient_email TEXT NOT NULL,
  template_id UUID REFERENCES public.email_templates(id),
  subject_line TEXT,
  status TEXT NOT NULL DEFAULT 'sent', -- 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'failed'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create email statistics table
CREATE TABLE public.email_statistics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  stat_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_sent INTEGER DEFAULT 0,
  total_delivered INTEGER DEFAULT 0,
  total_opened INTEGER DEFAULT 0,
  total_clicked INTEGER DEFAULT 0,
  total_bounced INTEGER DEFAULT 0,
  open_rate DECIMAL(5,2) DEFAULT 0,
  click_rate DECIMAL(5,2) DEFAULT 0,
  bounce_rate DECIMAL(5,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(stat_date)
);

-- Create email configuration table
CREATE TABLE public.email_configuration (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_configuration ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for admin access
CREATE POLICY "Admin can manage email templates" 
ON public.email_templates 
FOR ALL 
USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Admin can view email activity log" 
ON public.email_activity_log 
FOR SELECT 
USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Admin can manage email statistics" 
ON public.email_statistics 
FOR ALL 
USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Admin can manage email configuration" 
ON public.email_configuration 
FOR ALL 
USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

-- Insert default email templates
INSERT INTO public.email_templates (template_name, template_type, subject_line, body_content, status) VALUES
('Welcome Email', 'welcome', 'Welcome to AuthorityRank!', 'Welcome to AuthorityRank! We''re excited to have you on board.', 'active'),
('Password Reset', 'password_reset', 'Reset Your Password - AuthorityRank', 'You have requested to reset your password. Click the link below to proceed.', 'active'),
('Article Notification', 'article_notification', 'New Article Ready for Review', 'A new article has been generated and is ready for your review.', 'active'),
('Weekly Newsletter', 'newsletter', 'Your Weekly AuthorityRank Update', 'Here''s your weekly summary of content and insights.', 'draft');

-- Insert default email configuration
INSERT INTO public.email_configuration (setting_key, setting_value, description) VALUES
('sender_email', 'support@authorityrank.app', 'Default sender email address'),
('smtp_service', 'resend', 'Email service provider'),
('edge_function_status', 'deployed', 'Status of send-auth-email function');

-- Insert some sample statistics
INSERT INTO public.email_statistics (stat_date, total_sent, total_delivered, total_opened, total_clicked, total_bounced, open_rate, click_rate, bounce_rate) VALUES
(CURRENT_DATE, 12543, 12281, 8371, 3102, 262, 68.2, 24.7, 2.1),
(CURRENT_DATE - INTERVAL '1 day', 11234, 10987, 7456, 2789, 247, 67.8, 24.8, 2.2);

-- Create triggers for updating timestamps
CREATE OR REPLACE FUNCTION public.update_email_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_email_templates_updated_at
    BEFORE UPDATE ON public.email_templates
    FOR EACH ROW
    EXECUTE FUNCTION public.update_email_templates_updated_at();

CREATE OR REPLACE FUNCTION public.update_email_statistics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_email_statistics_updated_at
    BEFORE UPDATE ON public.email_statistics
    FOR EACH ROW
    EXECUTE FUNCTION public.update_email_statistics_updated_at();

CREATE OR REPLACE FUNCTION public.update_email_configuration_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_email_configuration_updated_at
    BEFORE UPDATE ON public.email_configuration
    FOR EACH ROW
    EXECUTE FUNCTION public.update_email_configuration_updated_at();