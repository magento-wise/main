-- Add security and RBAC support
-- This migration adds user management, roles, permissions, and audit logging

-- Enable RLS on all existing tables
ALTER TABLE sales_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_transcriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE methodology_analyses ENABLE ROW LEVEL SECURITY;

-- Create users table for extended user information
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'salesperson' CHECK (role IN ('admin', 'manager', 'salesperson')),
    department TEXT,
    phone TEXT,
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create organizations table for multi-tenancy
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    domain TEXT UNIQUE,
    settings JSONB DEFAULT '{}',
    subscription_plan TEXT DEFAULT 'basic' CHECK (subscription_plan IN ('basic', 'pro', 'enterprise')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user_organizations junction table
CREATE TABLE IF NOT EXISTS user_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'manager', 'member')),
    permissions JSONB DEFAULT '{}',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, organization_id)
);

-- Add organization_id to existing tables
ALTER TABLE sales_calls ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
ALTER TABLE sales_calls ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);

-- Create permissions table
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    resource TEXT NOT NULL, -- e.g., 'calls', 'reports', 'users'
    action TEXT NOT NULL,   -- e.g., 'read', 'write', 'delete', 'admin'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create role_permissions junction table
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role TEXT NOT NULL,
    permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    UNIQUE(role, permission_id, organization_id)
);

-- Create audit_logs table for security logging
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    organization_id UUID REFERENCES organizations(id),
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create sessions table for session management
CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    session_token TEXT UNIQUE NOT NULL,
    refresh_token TEXT,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default permissions
INSERT INTO permissions (name, description, resource, action) VALUES
-- Call permissions
('calls.read', 'View calls', 'calls', 'read'),
('calls.write', 'Create and edit calls', 'calls', 'write'),
('calls.delete', 'Delete calls', 'calls', 'delete'),
('calls.admin', 'Full call administration', 'calls', 'admin'),

-- Report permissions
('reports.read', 'View reports', 'reports', 'read'),
('reports.write', 'Create and edit reports', 'reports', 'write'),
('reports.admin', 'Full report administration', 'reports', 'admin'),

-- User permissions
('users.read', 'View users', 'users', 'read'),
('users.write', 'Create and edit users', 'users', 'write'),
('users.admin', 'Full user administration', 'users', 'admin'),

-- Analytics permissions
('analytics.read', 'View analytics', 'analytics', 'read'),
('analytics.admin', 'Full analytics administration', 'analytics', 'admin'),

-- System permissions
('system.admin', 'System administration', 'system', 'admin')
ON CONFLICT (name) DO NOTHING;

-- Create function to get user permissions
CREATE OR REPLACE FUNCTION get_user_permissions(user_uuid UUID, org_uuid UUID)
RETURNS TABLE(permission_name TEXT, resource TEXT, action TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT p.name, p.resource, p.action
    FROM permissions p
    JOIN role_permissions rp ON p.id = rp.permission_id
    JOIN user_organizations uo ON rp.role = uo.role AND rp.organization_id = uo.organization_id
    WHERE uo.user_id = user_uuid AND uo.organization_id = org_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to check user permission
CREATE OR REPLACE FUNCTION has_permission(user_uuid UUID, org_uuid UUID, permission_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    has_perm BOOLEAN := FALSE;
BEGIN
    SELECT EXISTS(
        SELECT 1 FROM get_user_permissions(user_uuid, org_uuid) 
        WHERE permission_name = get_user_permissions.permission_name
    ) INTO has_perm;
    
    RETURN has_perm;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to log audit events
CREATE OR REPLACE FUNCTION log_audit_event(
    p_user_id UUID,
    p_organization_id UUID,
    p_action TEXT,
    p_resource_type TEXT,
    p_resource_id UUID DEFAULT NULL,
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL,
    p_ip_address INET DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL,
    p_success BOOLEAN DEFAULT TRUE,
    p_error_message TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    audit_id UUID;
BEGIN
    INSERT INTO audit_logs (
        user_id, organization_id, action, resource_type, resource_id,
        old_values, new_values, ip_address, user_agent, success, error_message
    ) VALUES (
        p_user_id, p_organization_id, p_action, p_resource_type, p_resource_id,
        p_old_values, p_new_values, p_ip_address, p_user_agent, p_success, p_error_message
    ) RETURNING id INTO audit_id;
    
    RETURN audit_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies for sales_calls
CREATE POLICY "Users can view calls from their organization" ON sales_calls
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert calls to their organization" ON sales_calls
    FOR INSERT WITH CHECK (
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid()
        )
        AND created_by = auth.uid()
    );

CREATE POLICY "Users can update their own calls or if they have admin permissions" ON sales_calls
    FOR UPDATE USING (
        created_by = auth.uid() 
        OR has_permission(auth.uid(), organization_id, 'calls.admin')
    );

CREATE POLICY "Only admins can delete calls" ON sales_calls
    FOR DELETE USING (
        has_permission(auth.uid(), organization_id, 'calls.admin')
    );

-- RLS Policies for call_transcriptions
CREATE POLICY "Users can view transcriptions from their organization" ON call_transcriptions
    FOR SELECT USING (
        call_id IN (
            SELECT id FROM sales_calls 
            WHERE organization_id IN (
                SELECT organization_id FROM user_organizations 
                WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "System can insert transcriptions" ON call_transcriptions
    FOR INSERT WITH CHECK (true); -- System service inserts

-- RLS Policies for call_analyses
CREATE POLICY "Users can view analyses from their organization" ON call_analyses
    FOR SELECT USING (
        call_id IN (
            SELECT id FROM sales_calls 
            WHERE organization_id IN (
                SELECT organization_id FROM user_organizations 
                WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "System can insert analyses" ON call_analyses
    FOR INSERT WITH CHECK (true); -- System service inserts

-- RLS Policies for call_recommendations
CREATE POLICY "Users can view recommendations from their organization" ON call_recommendations
    FOR SELECT USING (
        call_id IN (
            SELECT id FROM sales_calls 
            WHERE organization_id IN (
                SELECT organization_id FROM user_organizations 
                WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "System can insert recommendations" ON call_recommendations
    FOR INSERT WITH CHECK (true); -- System service inserts

-- RLS Policies for methodology_analyses
CREATE POLICY "Users can view methodology analyses from their organization" ON methodology_analyses
    FOR SELECT USING (
        call_id IN (
            SELECT id FROM sales_calls 
            WHERE organization_id IN (
                SELECT organization_id FROM user_organizations 
                WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "System can insert methodology analyses" ON methodology_analyses
    FOR INSERT WITH CHECK (true); -- System service inserts

-- RLS Policies for users table
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE USING (id = auth.uid());

CREATE POLICY "Admins can view all users in their organization" ON users
    FOR SELECT USING (
        id IN (
            SELECT uo1.user_id FROM user_organizations uo1
            WHERE uo1.organization_id IN (
                SELECT uo2.organization_id FROM user_organizations uo2
                WHERE uo2.user_id = auth.uid() 
                AND uo2.role IN ('owner', 'admin')
            )
        )
    );

-- RLS Policies for organizations
CREATE POLICY "Users can view their organizations" ON organizations
    FOR SELECT USING (
        id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid()
        )
    );

-- RLS Policies for audit_logs
CREATE POLICY "Users can view audit logs from their organization" ON audit_logs
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM user_organizations 
            WHERE user_id = auth.uid() 
            AND role IN ('owner', 'admin')
        )
    );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_user_organizations_user_id ON user_organizations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_organizations_organization_id ON user_organizations(organization_id);
CREATE INDEX IF NOT EXISTS idx_sales_calls_organization_id ON sales_calls(organization_id);
CREATE INDEX IF NOT EXISTS idx_sales_calls_created_by ON sales_calls(created_by);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id ON audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_session_token ON user_sessions(session_token);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for audit logging on sales_calls
CREATE OR REPLACE FUNCTION audit_sales_calls()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM log_audit_event(
            NEW.created_by,
            NEW.organization_id,
            'CREATE',
            'sales_call',
            NEW.id,
            NULL,
            to_jsonb(NEW)
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        PERFORM log_audit_event(
            auth.uid(),
            NEW.organization_id,
            'UPDATE',
            'sales_call',
            NEW.id,
            to_jsonb(OLD),
            to_jsonb(NEW)
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM log_audit_event(
            auth.uid(),
            OLD.organization_id,
            'DELETE',
            'sales_call',
            OLD.id,
            to_jsonb(OLD),
            NULL
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER audit_sales_calls_trigger
    AFTER INSERT OR UPDATE OR DELETE ON sales_calls
    FOR EACH ROW EXECUTE FUNCTION audit_sales_calls();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;