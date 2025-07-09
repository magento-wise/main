-- Create domain ownership tracking table
CREATE TABLE public.domain_ownership (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  domain_url TEXT NOT NULL UNIQUE,
  primary_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create abuse logs table
CREATE TABLE public.abuse_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address INET,
  abuse_type TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}',
  severity TEXT NOT NULL DEFAULT 'medium',
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user fingerprints table
CREATE TABLE public.user_fingerprints (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  fingerprint_hash TEXT NOT NULL,
  ip_address INET,
  user_agent TEXT,
  screen_resolution TEXT,
  timezone TEXT,
  language TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create protection rules table
CREATE TABLE public.protection_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  enforcement TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium',
  parameters JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create system alerts table
CREATE TABLE public.system_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  read BOOLEAN NOT NULL DEFAULT false,
  resolved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS on all tables
ALTER TABLE public.domain_ownership ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abuse_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_fingerprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protection_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for admin access only
CREATE POLICY "Admin can manage domain ownership" ON public.domain_ownership
  FOR ALL USING (EXISTS (
    SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()
  ));

CREATE POLICY "Admin can manage abuse logs" ON public.abuse_logs
  FOR ALL USING (EXISTS (
    SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()
  ));

CREATE POLICY "Admin can manage user fingerprints" ON public.user_fingerprints
  FOR ALL USING (EXISTS (
    SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()
  ));

CREATE POLICY "Admin can manage protection rules" ON public.protection_rules
  FOR ALL USING (EXISTS (
    SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()
  ));

CREATE POLICY "Admin can manage system alerts" ON public.system_alerts
  FOR ALL USING (EXISTS (
    SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()
  ));

-- Create indexes for performance
CREATE INDEX idx_domain_ownership_user_id ON public.domain_ownership(primary_user_id);
CREATE INDEX idx_abuse_logs_user_id ON public.abuse_logs(user_id);
CREATE INDEX idx_abuse_logs_created_at ON public.abuse_logs(created_at);
CREATE INDEX idx_user_fingerprints_user_id ON public.user_fingerprints(user_id);
CREATE INDEX idx_user_fingerprints_hash ON public.user_fingerprints(fingerprint_hash);
CREATE INDEX idx_system_alerts_created_at ON public.system_alerts(created_at);

-- Insert default protection rules
INSERT INTO public.protection_rules (rule_name, description, status, enforcement, priority, parameters) VALUES
('WordPress Domain Uniqueness', 'Each WordPress domain can only be connected to 1 verified user', 'active', 'Block duplicate connections with error message', 'critical', '{"max_connections": 1}'),
('Free Account Article Limit', 'Free accounts limited to 4 articles per user', 'active', 'Hard limit with upgrade prompt', 'high', '{"max_articles": 4}'),
('Email Verification Requirement', 'Email verification required before article credits granted', 'active', 'Block credits until verified', 'medium', '{"require_verification": true}'),
('Multi-Account Detection', 'Monitor IP, fingerprint, and domain patterns for abuse', 'monitoring', 'Flag for manual review', 'medium', '{"ip_threshold": 2, "fingerprint_similarity": 0.85}'),
('Rate Limiting', 'Limit API requests per user per hour', 'active', 'Temporary block with cooldown', 'high', '{"requests_per_hour": 100, "cooldown_minutes": 15}');

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_domain_ownership_updated_at
    BEFORE UPDATE ON public.domain_ownership
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_protection_rules_updated_at
    BEFORE UPDATE ON public.protection_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();