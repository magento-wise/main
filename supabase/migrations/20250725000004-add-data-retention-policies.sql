-- Add data retention and GDPR compliance tables
-- This migration adds support for data retention policies, GDPR requests, and compliance tracking

-- Create data retention policies table
CREATE TABLE IF NOT EXISTS data_retention_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    data_type TEXT NOT NULL, -- 'sales_calls', 'audit_logs', 'user_sessions', etc.
    retention_days INTEGER NOT NULL DEFAULT 365,
    anonymize_after_days INTEGER, -- Optional: anonymize before deletion
    hard_delete_after_days INTEGER, -- Optional: hard delete after this period
    is_active BOOLEAN DEFAULT true,
    auto_cleanup_enabled BOOLEAN DEFAULT true,
    last_cleanup_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(organization_id, data_type)
);

-- Create data retention jobs table for tracking cleanup operations
CREATE TABLE IF NOT EXISTS data_retention_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    policy_id UUID REFERENCES data_retention_policies(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL CHECK (job_type IN ('cleanup', 'anonymize', 'hard_delete')),
    data_type TEXT NOT NULL,
    records_processed INTEGER DEFAULT 0,
    records_deleted INTEGER DEFAULT 0,
    records_anonymized INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create GDPR requests table
CREATE TABLE IF NOT EXISTS gdpr_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    request_type TEXT NOT NULL CHECK (request_type IN ('export', 'deletion', 'rectification')),
    reason TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    requested_at TIMESTAMPTZ DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    processed_by UUID REFERENCES users(id),
    deletion_results JSONB, -- For tracking what was deleted
    export_data JSONB, -- For storing exported data
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create data anonymization log table
CREATE TABLE IF NOT EXISTS data_anonymization_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    anonymized_fields JSONB NOT NULL, -- Which fields were anonymized
    original_values_hash TEXT, -- Hash of original values for verification
    anonymized_at TIMESTAMPTZ DEFAULT NOW(),
    anonymized_by UUID REFERENCES users(id)
);

-- Create compliance settings table
CREATE TABLE IF NOT EXISTS compliance_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    gdpr_enabled BOOLEAN DEFAULT true,
    ccpa_enabled BOOLEAN DEFAULT false,
    data_processing_lawful_basis TEXT DEFAULT 'legitimate_interest',
    consent_required BOOLEAN DEFAULT false,
    retention_notice_days INTEGER DEFAULT 30, -- Days before deletion to notify
    auto_anonymize_enabled BOOLEAN DEFAULT true,
    data_export_format TEXT DEFAULT 'json' CHECK (data_export_format IN ('json', 'csv', 'xml')),
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(organization_id)
);

-- Insert default retention policies for new organizations
CREATE OR REPLACE FUNCTION create_default_retention_policies()
RETURNS TRIGGER AS $$
BEGIN
    -- Default policies for new organization
    INSERT INTO data_retention_policies (organization_id, data_type, retention_days, anonymize_after_days, hard_delete_after_days) VALUES
    (NEW.id, 'sales_calls', 1095, 730, 1825), -- 3 years retention, anonymize after 2 years, hard delete after 5 years
    (NEW.id, 'audit_logs', 2555, NULL, 2555), -- 7 years retention for audit logs (compliance requirement)
    (NEW.id, 'user_sessions', 30, NULL, 30), -- 30 days for sessions
    (NEW.id, 'call_transcriptions', 1095, 365, 1825), -- Same as calls but anonymize after 1 year
    (NEW.id, 'call_analyses', 1095, 730, 1825), -- Same as calls
    (NEW.id, 'methodology_analyses', 1095, 730, 1825), -- Same as calls
    (NEW.id, 'call_recommendations', 1095, 730, 1825); -- Same as calls

    -- Default compliance settings
    INSERT INTO compliance_settings (organization_id) VALUES (NEW.id);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for default policies
CREATE TRIGGER create_default_retention_policies_trigger
    AFTER INSERT ON organizations
    FOR EACH ROW EXECUTE FUNCTION create_default_retention_policies();

-- Create function to check if data should be retained
CREATE OR REPLACE FUNCTION should_retain_data(
    p_organization_id UUID,
    p_data_type TEXT,
    p_created_at TIMESTAMPTZ
)
RETURNS BOOLEAN AS $$
DECLARE
    policy_retention_days INTEGER;
    cutoff_date TIMESTAMPTZ;
BEGIN
    -- Get retention policy
    SELECT retention_days INTO policy_retention_days
    FROM data_retention_policies
    WHERE organization_id = p_organization_id
    AND data_type = p_data_type
    AND is_active = true;

    -- If no policy found, retain by default
    IF policy_retention_days IS NULL THEN
        RETURN true;
    END IF;

    -- Calculate cutoff date
    cutoff_date := NOW() - (policy_retention_days || ' days')::INTERVAL;

    -- Return whether data should be retained
    RETURN p_created_at > cutoff_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to anonymize phone numbers
CREATE OR REPLACE FUNCTION anonymize_phone_number(phone_number TEXT)
RETURNS TEXT AS $$
BEGIN
    IF phone_number IS NULL OR LENGTH(phone_number) < 4 THEN
        RETURN '***';
    END IF;

    -- Keep country code and first digit, anonymize the rest
    RETURN SUBSTRING(phone_number FROM 1 FOR 4) || REPEAT('*', LENGTH(phone_number) - 4);
END;
$$ LANGUAGE plpgsql;

-- Create function to anonymize email addresses
CREATE OR REPLACE FUNCTION anonymize_email(email TEXT)
RETURNS TEXT AS $$
DECLARE
    local_part TEXT;
    domain_part TEXT;
    at_position INTEGER;
BEGIN
    IF email IS NULL OR email = '' THEN
        RETURN 'anonymous@example.com';
    END IF;

    at_position := POSITION('@' IN email);
    
    IF at_position = 0 THEN
        RETURN 'anonymous@example.com';
    END IF;

    local_part := SUBSTRING(email FROM 1 FOR at_position - 1);
    domain_part := SUBSTRING(email FROM at_position);

    -- Keep first character of local part, anonymize the rest
    IF LENGTH(local_part) > 1 THEN
        local_part := SUBSTRING(local_part FROM 1 FOR 1) || REPEAT('*', LENGTH(local_part) - 1);
    ELSE
        local_part := '*';
    END IF;

    RETURN local_part || domain_part;
END;
$$ LANGUAGE plpgsql;

-- Create function to log anonymization
CREATE OR REPLACE FUNCTION log_anonymization(
    p_organization_id UUID,
    p_table_name TEXT,
    p_record_id UUID,
    p_anonymized_fields JSONB,
    p_original_values_hash TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    log_id UUID;
BEGIN
    INSERT INTO data_anonymization_log (
        organization_id,
        table_name,
        record_id,
        anonymized_fields,
        original_values_hash,
        anonymized_by
    ) VALUES (
        p_organization_id,
        p_table_name,
        p_record_id,
        p_anonymized_fields,
        p_original_values_hash,
        auth.uid()
    ) RETURNING id INTO log_id;

    RETURN log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to handle GDPR deletion request
CREATE OR REPLACE FUNCTION process_gdpr_deletion(
    p_user_id UUID,
    p_organization_id UUID,
    p_reason TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    request_id UUID;
BEGIN
    -- Create GDPR request
    INSERT INTO gdpr_requests (
        user_id,
        organization_id,
        request_type,
        reason,
        status,
        processed_by
    ) VALUES (
        p_user_id,
        p_organization_id,
        'deletion',
        p_reason,
        'processing',
        auth.uid()
    ) RETURNING id INTO request_id;

    -- The actual deletion will be handled by the Edge Function
    -- This just creates the request record

    RETURN request_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create scheduled job function (to be called by cron or external scheduler)
CREATE OR REPLACE FUNCTION run_scheduled_data_retention()
RETURNS TEXT AS $$
DECLARE
    policy_record RECORD;
    job_count INTEGER := 0;
BEGIN
    -- Process all active retention policies that need cleanup
    FOR policy_record IN 
        SELECT * FROM data_retention_policies 
        WHERE is_active = true 
        AND auto_cleanup_enabled = true
        AND (last_cleanup_at IS NULL OR last_cleanup_at < NOW() - INTERVAL '1 day')
    LOOP
        -- Create a cleanup job
        INSERT INTO data_retention_jobs (
            organization_id,
            policy_id,
            job_type,
            data_type,
            status
        ) VALUES (
            policy_record.organization_id,
            policy_record.id,
            'cleanup',
            policy_record.data_type,
            'pending'
        );

        -- Update last cleanup time
        UPDATE data_retention_policies 
        SET last_cleanup_at = NOW()
        WHERE id = policy_record.id;

        job_count := job_count + 1;
    END LOOP;

    RETURN 'Created ' || job_count || ' retention cleanup jobs';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS on new tables
ALTER TABLE data_retention_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_retention_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE gdpr_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_anonymization_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for data_retention_policies
CREATE POLICY "Users can view retention policies from their organization" ON data_retention_policies
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Admins can manage retention policies" ON data_retention_policies
    FOR ALL USING (
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid() 
            AND role IN ('owner', 'admin')
        )
    );

-- RLS Policies for data_retention_jobs
CREATE POLICY "Users can view retention jobs from their organization" ON data_retention_jobs
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid()
        )
    );

-- RLS Policies for gdpr_requests
CREATE POLICY "Users can view their own GDPR requests" ON gdpr_requests
    FOR SELECT USING (
        user_id = auth.uid() OR
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid() 
            AND role IN ('owner', 'admin')
        )
    );

CREATE POLICY "Users can create their own GDPR requests" ON gdpr_requests
    FOR INSERT WITH CHECK (user_id = auth.uid());

-- RLS Policies for compliance_settings
CREATE POLICY "Admins can manage compliance settings" ON compliance_settings
    FOR ALL USING (
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid() 
            AND role IN ('owner', 'admin')
        )
    );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_data_retention_policies_org_type ON data_retention_policies(organization_id, data_type);
CREATE INDEX IF NOT EXISTS idx_data_retention_jobs_org_status ON data_retention_jobs(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_gdpr_requests_user_org ON gdpr_requests(user_id, organization_id);
CREATE INDEX IF NOT EXISTS idx_gdpr_requests_status ON gdpr_requests(status);
CREATE INDEX IF NOT EXISTS idx_data_anonymization_log_org ON data_anonymization_log(organization_id);
CREATE INDEX IF NOT EXISTS idx_data_anonymization_log_table_record ON data_anonymization_log(table_name, record_id);

-- Create triggers for updated_at timestamps
CREATE TRIGGER update_data_retention_policies_updated_at BEFORE UPDATE ON data_retention_policies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_compliance_settings_updated_at BEFORE UPDATE ON compliance_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;