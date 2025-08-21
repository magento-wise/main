-- Remove user_api_keys table completely
-- This migration removes the deprecated user_api_keys table and all its dependencies

-- =============================================================================
-- STEP 1: BACKUP ANY REMAINING DATA (SAFETY MEASURE)
-- =============================================================================

-- Create backup of any remaining data
CREATE TABLE IF NOT EXISTS user_api_keys_final_backup AS 
SELECT * FROM user_api_keys WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_api_keys');

-- =============================================================================
-- STEP 2: REMOVE FOREIGN KEY CONSTRAINTS
-- =============================================================================

-- Remove foreign key constraint from api_key_validations if it exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_api_key_validations_user_api_keys'
        AND table_name = 'api_key_validations'
    ) THEN
        ALTER TABLE public.api_key_validations 
        DROP CONSTRAINT fk_api_key_validations_user_api_keys;
    END IF;
END $$;

-- =============================================================================
-- STEP 3: DROP TRIGGERS AND FUNCTIONS
-- =============================================================================

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS update_user_api_keys_updated_at ON public.user_api_keys;

-- Drop function if it exists
DROP FUNCTION IF EXISTS public.update_user_api_keys_updated_at();

-- =============================================================================
-- STEP 4: DROP INDEXES
-- =============================================================================

-- Drop all indexes on user_api_keys table
DROP INDEX IF EXISTS idx_user_api_keys_user_provider;
DROP INDEX IF EXISTS idx_user_api_keys_status;
DROP INDEX IF EXISTS idx_user_api_keys_active;
DROP INDEX IF EXISTS idx_user_api_keys_rotation;

-- =============================================================================
-- STEP 5: DROP RLS POLICIES
-- =============================================================================

-- Drop all RLS policies on user_api_keys
DROP POLICY IF EXISTS "Users can view their own API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "Users can insert their own API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "Users can update their own API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "Users can delete their own API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "Owner can view all API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "Users can manage their own API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "System can manage all API keys" ON public.user_api_keys;

-- =============================================================================
-- STEP 6: DROP THE TABLE
-- =============================================================================

-- Drop the user_api_keys table
DROP TABLE IF EXISTS public.user_api_keys CASCADE;

-- =============================================================================
-- STEP 7: CLEANUP BACKUP TABLES
-- =============================================================================

-- Drop old backup tables that are no longer needed
DROP TABLE IF EXISTS user_api_keys_backup;

-- =============================================================================
-- STEP 8: VERIFICATION
-- =============================================================================

-- Verify the table is gone
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_api_keys') THEN
        RAISE EXCEPTION 'user_api_keys table still exists after drop attempt';
    ELSE
        RAISE NOTICE '✅ user_api_keys table successfully removed';
    END IF;
END $$;

-- =============================================================================
-- STEP 9: LOG THE REMOVAL
-- =============================================================================

-- Insert into system_log to track this change
INSERT INTO system_log (
    action,
    details,
    affected_tables,
    created_at
) VALUES (
    'DROP_TABLE',
    'Removed deprecated user_api_keys table completely',
    ARRAY['user_api_keys'],
    NOW()
);

-- =============================================================================
-- SUCCESS MESSAGE
-- =============================================================================

SELECT '✅ user_api_keys table completely removed from system' as status;
