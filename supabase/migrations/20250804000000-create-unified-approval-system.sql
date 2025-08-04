-- ============================================================================
-- UNIFIED APPROVAL SYSTEM - DATABASE MIGRATION
-- ============================================================================
-- This migration creates the database infrastructure for the unified approval system
-- to prevent race conditions and ensure atomic operations.

-- 1. Create approval_locks table for database-level locking
CREATE TABLE IF NOT EXISTS approval_locks (
    preview_id UUID PRIMARY KEY,
    locked_by TEXT NOT NULL, -- Session ID or user ID
    locked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '5 minutes'),
    operation_type TEXT DEFAULT 'approval',
    metadata JSONB DEFAULT '{}'
);

-- Create index for cleanup operations
CREATE INDEX IF NOT EXISTS idx_approval_locks_expires_at ON approval_locks(expires_at);

-- 2. Create approval_audit table for comprehensive logging
CREATE TABLE IF NOT EXISTS approval_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    preview_id UUID NOT NULL,
    action TEXT NOT NULL, -- 'started', 'completed', 'failed', 'duplicate_prevented'
    source TEXT, -- Where the approval came from
    user_id UUID REFERENCES auth.users(id),
    session_id TEXT,
    success BOOLEAN,
    error_message TEXT,
    processing_time_ms INTEGER,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for audit queries
CREATE INDEX IF NOT EXISTS idx_approval_audit_preview_id ON approval_audit(preview_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_created_at ON approval_audit(created_at);
CREATE INDEX IF NOT EXISTS idx_approval_audit_action ON approval_audit(action);
CREATE INDEX IF NOT EXISTS idx_approval_audit_success ON approval_audit(success);

-- Enable RLS on new tables
ALTER TABLE approval_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_audit ENABLE ROW LEVEL SECURITY;

-- RLS policies for approval_locks
CREATE POLICY "Users can view locks for their previews" ON approval_locks
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM article_previews ap 
            WHERE ap.id = approval_locks.preview_id 
            AND ap.user_id = auth.uid()
        )
    );

CREATE POLICY "System can manage all locks" ON approval_locks
    FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS policies for approval_audit
CREATE POLICY "Users can view audit for their previews" ON approval_audit
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM article_previews ap 
            WHERE ap.id = approval_audit.preview_id 
            AND ap.user_id = auth.uid()
        )
    );

CREATE POLICY "System can manage all audit records" ON approval_audit
    FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- 3. Create unified approval function with database locking
CREATE OR REPLACE FUNCTION public.approve_preview_unified(
    p_preview_id UUID,
    p_source TEXT DEFAULT 'unknown',
    p_session_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $
DECLARE
    v_preview_record RECORD;
    v_new_article_id UUID;
    v_lock_acquired BOOLEAN := FALSE;
    v_start_time TIMESTAMP WITH TIME ZONE := NOW();
    v_processing_time INTEGER;
    v_current_user_id UUID;
    v_session_id TEXT;
    v_result JSONB;
BEGIN
    -- Get current user and session info
    v_current_user_id := auth.uid();
    v_session_id := COALESCE(p_session_id, 'session_' || gen_random_uuid()::text);
    
    -- Log approval attempt start
    INSERT INTO approval_audit (
        preview_id, action, source, user_id, session_id, 
        success, metadata, created_at
    ) VALUES (
        p_preview_id, 'started', p_source, v_current_user_id, v_session_id,
        NULL, jsonb_build_object('start_time', v_start_time), NOW()
    );

    -- PHASE 1: Acquire database lock to prevent race conditions
    BEGIN
        -- Clean up expired locks first
        DELETE FROM approval_locks WHERE expires_at < NOW();
        
        -- Try to acquire lock
        INSERT INTO approval_locks (preview_id, locked_by, operation_type, metadata)
        VALUES (
            p_preview_id, 
            v_session_id, 
            'approval',
            jsonb_build_object(
                'user_id', v_current_user_id,
                'source', p_source,
                'started_at', v_start_time
            )
        );
        
        v_lock_acquired := TRUE;
        RAISE NOTICE 'Lock acquired for preview %', p_preview_id;
        
    EXCEPTION 
        WHEN unique_violation THEN
            -- Lock already exists - check if it's expired
            SELECT locked_by, expires_at INTO v_session_id, v_start_time
            FROM approval_locks 
            WHERE preview_id = p_preview_id;
            
            IF v_start_time < NOW() THEN
                -- Lock expired, force release and retry
                DELETE FROM approval_locks WHERE preview_id = p_preview_id;
                
                INSERT INTO approval_locks (preview_id, locked_by, operation_type, metadata)
                VALUES (
                    p_preview_id, 
                    v_session_id, 
                    'approval',
                    jsonb_build_object(
                        'user_id', v_current_user_id,
                        'source', p_source,
                        'started_at', NOW(),
                        'forced_unlock', TRUE
                    )
                );
                
                v_lock_acquired := TRUE;
                RAISE NOTICE 'Expired lock released and reacquired for preview %', p_preview_id;
            ELSE
                -- Active lock exists
                v_processing_time := EXTRACT(EPOCH FROM (NOW() - v_start_time)) * 1000;
                
                INSERT INTO approval_audit (
                    preview_id, action, source, user_id, session_id,
                    success, error_message, processing_time_ms, created_at
                ) VALUES (
                    p_preview_id, 'duplicate_prevented', p_source, v_current_user_id, v_session_id,
                    FALSE, 'Preview is already being processed by another session', v_processing_time, NOW()
                );
                
                RETURN jsonb_build_object(
                    'success', FALSE,
                    'error', 'DUPLICATE_PROCESSING',
                    'message', 'Preview is already being processed',
                    'locked_by', v_session_id
                );
            END IF;
    END;

    -- PHASE 2: Validate preview state
    SELECT * INTO v_preview_record
    FROM article_previews 
    WHERE id = p_preview_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Preview with id % not found', p_preview_id;
    END IF;
    
    -- Check if already approved
    IF v_preview_record.status = 'approved' AND v_preview_record.generation_article_id IS NOT NULL THEN
        v_processing_time := EXTRACT(EPOCH FROM (NOW() - v_start_time)) * 1000;
        
        INSERT INTO approval_audit (
            preview_id, action, source, user_id, session_id,
            success, processing_time_ms, metadata, created_at
        ) VALUES (
            p_preview_id, 'already_approved', p_source, v_current_user_id, v_session_id,
            TRUE, v_processing_time, 
            jsonb_build_object('existing_article_id', v_preview_record.generation_article_id), NOW()
        );
        
        v_result := jsonb_build_object(
            'success', TRUE,
            'preview_id', p_preview_id,
            'article_id', v_preview_record.generation_article_id,
            'message', 'Preview was already approved',
            'processing_time_ms', v_processing_time
        );
        
        -- Release lock and return
        DELETE FROM approval_locks WHERE preview_id = p_preview_id;
        RETURN v_result;
    END IF;
    
    IF v_preview_record.status != 'pending' THEN
        RAISE EXCEPTION 'Preview is not in pending status (current: %)', v_preview_record.status;
    END IF;

    -- PHASE 3: Atomic approval operation
    -- Update preview status
    UPDATE article_previews 
    SET 
        status = 'approved',
        approved_at = NOW(),
        updated_at = NOW()
    WHERE id = p_preview_id;

    -- Create article record
    INSERT INTO articles (
        customer_id,
        preview_id,
        title,
        video_id,
        workflow_stage,
        status,
        queued_for_generation_at,
        created_at
    ) VALUES (
        v_preview_record.customer_id,
        p_preview_id,
        v_preview_record.suggested_title,
        v_preview_record.video_id,
        'queued_for_generation',
        'generating',
        NOW(),
        NOW()
    ) RETURNING id INTO v_new_article_id;

    -- Link article back to preview
    UPDATE article_previews 
    SET 
        generation_article_id = v_new_article_id,
        moved_to_generation_at = NOW(),
        updated_at = NOW()
    WHERE id = p_preview_id;

    -- Calculate processing time
    v_processing_time := EXTRACT(EPOCH FROM (NOW() - v_start_time)) * 1000;

    -- Log successful completion
    INSERT INTO approval_audit (
        preview_id, action, source, user_id, session_id,
        success, processing_time_ms, metadata, created_at
    ) VALUES (
        p_preview_id, 'completed', p_source, v_current_user_id, v_session_id,
        TRUE, v_processing_time,
        jsonb_build_object(
            'article_id', v_new_article_id,
            'preview_title', v_preview_record.suggested_title
        ), NOW()
    );

    v_result := jsonb_build_object(
        'success', TRUE,
        'preview_id', p_preview_id,
        'article_id', v_new_article_id,
        'message', 'Preview approved successfully',
        'processing_time_ms', v_processing_time
    );

    -- Release lock
    DELETE FROM approval_locks WHERE preview_id = p_preview_id;
    
    RETURN v_result;

EXCEPTION 
    WHEN OTHERS THEN
        -- Calculate processing time for error case
        v_processing_time := EXTRACT(EPOCH FROM (NOW() - v_start_time)) * 1000;
        
        -- Log failure
        INSERT INTO approval_audit (
            preview_id, action, source, user_id, session_id,
            success, error_message, processing_time_ms, created_at
        ) VALUES (
            p_preview_id, 'failed', p_source, v_current_user_id, v_session_id,
            FALSE, SQLERRM, v_processing_time, NOW()
        );
        
        -- Release lock if acquired
        IF v_lock_acquired THEN
            DELETE FROM approval_locks WHERE preview_id = p_preview_id;
        END IF;
        
        -- Re-raise the exception
        RAISE EXCEPTION 'Unified approval failed for preview %: % (SQLSTATE: %)', 
            p_preview_id, SQLERRM, SQLSTATE;
END;
$;

-- 4. Create cleanup function for expired locks
CREATE OR REPLACE FUNCTION public.cleanup_expired_approval_locks()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM approval_locks WHERE expires_at < NOW();
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    IF v_deleted_count > 0 THEN
        RAISE NOTICE 'Cleaned up % expired approval locks', v_deleted_count;
    END IF;
    
    RETURN v_deleted_count;
END;
$;

-- 5. Create function to get approval statistics
CREATE OR REPLACE FUNCTION public.get_approval_statistics(
    p_user_id UUID DEFAULT NULL,
    p_hours_back INTEGER DEFAULT 24
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $
DECLARE
    v_stats JSONB;
    v_since TIMESTAMP WITH TIME ZONE;
BEGIN
    v_since := NOW() - (p_hours_back || ' hours')::INTERVAL;
    
    SELECT jsonb_build_object(
        'total_attempts', COUNT(*),
        'successful', COUNT(*) FILTER (WHERE success = TRUE),
        'failed', COUNT(*) FILTER (WHERE success = FALSE),
        'duplicates_prevented', COUNT(*) FILTER (WHERE action = 'duplicate_prevented'),
        'already_approved', COUNT(*) FILTER (WHERE action = 'already_approved'),
        'avg_processing_time_ms', COALESCE(AVG(processing_time_ms) FILTER (WHERE success = TRUE), 0),
        'success_rate', CASE 
            WHEN COUNT(*) > 0 THEN 
                ROUND((COUNT(*) FILTER (WHERE success = TRUE)::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
            ELSE 0 
        END,
        'currently_locked', (SELECT COUNT(*) FROM approval_locks WHERE expires_at > NOW()),
        'time_period_hours', p_hours_back
    ) INTO v_stats
    FROM approval_audit
    WHERE created_at >= v_since
        AND (p_user_id IS NULL OR user_id = p_user_id);
    
    RETURN v_stats;
END;
$;

-- 6. Create function to force release stuck locks (emergency use)
CREATE OR REPLACE FUNCTION public.force_release_approval_lock(p_preview_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $
DECLARE
    v_was_locked BOOLEAN := FALSE;
BEGIN
    -- Check if lock exists
    SELECT TRUE INTO v_was_locked
    FROM approval_locks 
    WHERE preview_id = p_preview_id;
    
    -- Delete the lock
    DELETE FROM approval_locks WHERE preview_id = p_preview_id;
    
    -- Log the force release
    IF v_was_locked THEN
        INSERT INTO approval_audit (
            preview_id, action, source, user_id, session_id,
            success, metadata, created_at
        ) VALUES (
            p_preview_id, 'force_unlock', 'system', auth.uid(), 'force_release',
            TRUE, jsonb_build_object('forced_at', NOW()), NOW()
        );
        
        RAISE NOTICE 'Force released approval lock for preview %', p_preview_id;
    END IF;
    
    RETURN COALESCE(v_was_locked, FALSE);
END;
$;

-- 7. Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.approve_preview_unified(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_approval_locks() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_approval_statistics(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.force_release_approval_lock(UUID) TO authenticated;

-- 8. Create automatic cleanup job (if pg_cron is available)
-- This will run every 5 minutes to clean up expired locks
-- Note: Uncomment if pg_cron extension is available
/*
SELECT cron.schedule(
    'cleanup-approval-locks',
    '*/5 * * * *', -- Every 5 minutes
    'SELECT public.cleanup_expired_approval_locks();'
);
*/

-- 9. Insert initial system configuration
INSERT INTO approval_audit (
    preview_id, action, source, user_id, session_id,
    success, metadata, created_at
) VALUES (
    gen_random_uuid(), 'system_initialized', 'migration', NULL, 'migration',
    TRUE, jsonb_build_object(
        'migration_version', '20250804000000',
        'unified_approval_system', TRUE,
        'features', jsonb_build_array(
            'database_locking',
            'audit_logging', 
            'race_condition_prevention',
            'automatic_cleanup',
            'statistics_tracking'
        )
    ), NOW()
);

-- 10. Create view for easy monitoring
CREATE OR REPLACE VIEW approval_system_health AS
SELECT 
    'Database Locks' as component,
    COUNT(*) as active_count,
    CASE WHEN COUNT(*) = 0 THEN 'healthy' ELSE 'has_locks' END as status
FROM approval_locks WHERE expires_at > NOW()

UNION ALL

SELECT 
    'Recent Approvals (1h)' as component,
    COUNT(*) as active_count,
    CASE 
        WHEN COUNT(*) = 0 THEN 'no_activity'
        WHEN COUNT(*) FILTER (WHERE success = FALSE) = 0 THEN 'healthy'
        ELSE 'has_failures'
    END as status
FROM approval_audit 
WHERE created_at >= NOW() - INTERVAL '1 hour'
    AND action IN ('completed', 'failed');

COMMENT ON TABLE approval_locks IS 'Database-level locks to prevent race conditions in approval processing';
COMMENT ON TABLE approval_audit IS 'Comprehensive audit log for all approval operations';
COMMENT ON FUNCTION public.approve_preview_unified IS 'Unified approval function with database locking and audit logging';
COMMENT ON VIEW approval_system_health IS 'Real-time health monitoring for the approval system';

-- Migration complete
SELECT 
    '🎉 UNIFIED APPROVAL SYSTEM INSTALLED' as message,
    'Database locking and audit logging enabled' as status,
    'Use approve_preview_unified() function for all approvals' as instruction,
    NOW() as installed_at;