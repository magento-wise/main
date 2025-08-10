-- Add RLS Toggle System for Testing
-- This allows us to completely disable RLS across all tables for debugging

-- Create a global settings table for RLS toggle
CREATE TABLE IF NOT EXISTS global_rls_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT UNIQUE NOT NULL,
    setting_value JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert the RLS toggle setting
INSERT INTO global_rls_settings (setting_key, setting_value) 
VALUES ('rls_enabled', 'true')
ON CONFLICT (setting_key) DO NOTHING;

-- Create a function to check if RLS should be enabled
CREATE OR REPLACE FUNCTION is_rls_enabled()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    rls_setting JSONB;
BEGIN
    -- Check if RLS is enabled in global settings
    SELECT setting_value INTO rls_setting
    FROM global_rls_settings 
    WHERE setting_key = 'rls_enabled';
    
    -- Default to true if setting not found
    RETURN COALESCE((rls_setting->>'enabled')::BOOLEAN, true);
END;
$$;

-- Create a function to toggle RLS globally
CREATE OR REPLACE FUNCTION toggle_rls_globally(enable_rls BOOLEAN)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    table_record RECORD;
    result_text TEXT := '';
BEGIN
    -- Update the global setting
    INSERT INTO global_rls_settings (setting_key, setting_value, updated_at)
    VALUES ('rls_enabled', jsonb_build_object('enabled', enable_rls), NOW())
    ON CONFLICT (setting_key) 
    DO UPDATE SET 
        setting_value = jsonb_build_object('enabled', enable_rls),
        updated_at = NOW();
    
    -- Get all tables that have RLS enabled
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename NOT LIKE 'pg_%'
        AND tablename NOT LIKE 'information_schema%'
    LOOP
        BEGIN
            IF enable_rls THEN
                -- Enable RLS on table
                EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
                result_text := result_text || 'Enabled RLS on ' || table_record.tablename || '; ';
            ELSE
                -- Disable RLS on table
                EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
                result_text := result_text || 'Disabled RLS on ' || table_record.tablename || '; ';
            END IF;
        EXCEPTION WHEN OTHERS THEN
            result_text := result_text || 'Error with ' || table_record.tablename || ': ' || SQLERRM || '; ';
        END;
    END LOOP;
    
    RETURN result_text;
END;
$$;

-- Create a function to get RLS status for all tables
CREATE OR REPLACE FUNCTION get_rls_status()
RETURNS TABLE(
    table_name TEXT,
    rls_enabled BOOLEAN,
    policy_count INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.tablename::TEXT,
        t.rowsecurity::BOOLEAN,
        COALESCE(p.policy_count, 0)::INTEGER
    FROM pg_tables t
    LEFT JOIN (
        SELECT 
            schemaname,
            tablename,
            COUNT(*) as policy_count
        FROM pg_policies 
        WHERE schemaname = 'public'
        GROUP BY schemaname, tablename
    ) p ON t.schemaname = p.schemaname AND t.tablename = p.tablename
    WHERE t.schemaname = 'public'
    AND t.tablename NOT LIKE 'pg_%'
    AND t.tablename NOT LIKE 'information_schema%'
    ORDER BY t.tablename;
END;
$$;

-- Grant permissions to authenticated users
GRANT SELECT ON global_rls_settings TO authenticated;
GRANT EXECUTE ON FUNCTION is_rls_enabled() TO authenticated;
GRANT EXECUTE ON FUNCTION get_rls_status() TO authenticated;

-- Grant full permissions to service role
GRANT ALL ON global_rls_settings TO service_role;
GRANT EXECUTE ON FUNCTION toggle_rls_globally(BOOLEAN) TO service_role;
GRANT EXECUTE ON FUNCTION is_rls_enabled() TO service_role;
GRANT EXECUTE ON FUNCTION get_rls_status() TO service_role;

-- Create a trigger to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_global_rls_settings_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_global_rls_settings_updated_at
    BEFORE UPDATE ON global_rls_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_global_rls_settings_updated_at();

-- Insert initial status
INSERT INTO global_rls_settings (setting_key, setting_value) 
VALUES ('rls_status', jsonb_build_object(
    'last_toggle', NOW(),
    'toggled_by', 'system',
    'reason', 'initial_setup'
))
ON CONFLICT (setting_key) DO NOTHING;
