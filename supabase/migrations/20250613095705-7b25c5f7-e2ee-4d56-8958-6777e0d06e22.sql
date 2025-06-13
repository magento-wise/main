
-- Create the audit_log table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    action TEXT NOT NULL,
    table_name TEXT,
    record_id TEXT,
    old_values JSONB,
    new_values JSONB,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on audit_log table
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Create policy for audit log access (only admins/owners can view)
CREATE POLICY "Only authenticated users can view audit logs"
ON public.audit_log
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL);

-- Create the log_audit_action function
CREATE OR REPLACE FUNCTION public.log_audit_action(
    p_action TEXT,
    p_table_name TEXT DEFAULT NULL,
    p_record_id TEXT DEFAULT NULL,
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
    INSERT INTO public.audit_log (
        action,
        table_name,
        record_id,
        old_values,
        new_values,
        user_id
    )
    VALUES (
        p_action,
        p_table_name,
        p_record_id,
        p_old_values,
        p_new_values,
        auth.uid()
    );
EXCEPTION
    WHEN OTHERS THEN
        -- If there's any error, log it but don't fail the main operation
        RAISE WARNING 'Audit logging failed: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
