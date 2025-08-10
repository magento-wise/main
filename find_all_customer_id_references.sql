-- 🔍 FIND ALL CUSTOMER_ID REFERENCES
-- Execute this in Supabase SQL Editor to find all customer_id usage

-- =============================================================================
-- STEP 1: FIND TABLES WITH CUSTOMER_ID COLUMNS
-- =============================================================================

SELECT 
    'TABLES WITH CUSTOMER_ID COLUMNS' as info,
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE column_name = 'customer_id' 
AND table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- =============================================================================
-- STEP 2: FIND CUSTOMER_ID CONSTRAINTS
-- =============================================================================

SELECT 
    'CUSTOMER_ID CONSTRAINTS' as info,
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu 
    ON ccu.constraint_name = tc.constraint_name
WHERE kcu.column_name = 'customer_id' 
AND tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_type;

-- =============================================================================
-- STEP 3: FIND CUSTOMER_ID INDEXES
-- =============================================================================

SELECT 
    'CUSTOMER_ID INDEXES' as info,
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE indexdef LIKE '%customer_id%'
AND schemaname = 'public'
ORDER BY tablename, indexname;

-- =============================================================================
-- STEP 4: FIND CUSTOMER_ID TRIGGERS
-- =============================================================================

SELECT 
    'CUSTOMER_ID TRIGGERS' as info,
    trigger_name,
    event_object_table,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE action_statement LIKE '%customer_id%'
AND trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- =============================================================================
-- STEP 5: FIND CUSTOMER_ID IN FUNCTIONS
-- =============================================================================

SELECT 
    'CUSTOMER_ID IN FUNCTIONS' as info,
    p.proname as function_name,
    pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE pg_get_functiondef(p.oid) LIKE '%customer_id%'
AND n.nspname = 'public'
ORDER BY p.proname;

-- =============================================================================
-- STEP 6: FIND CUSTOMER_ID IN VIEWS
-- =============================================================================

SELECT 
    'CUSTOMER_ID IN VIEWS' as info,
    table_name as view_name,
    view_definition
FROM information_schema.views 
WHERE view_definition LIKE '%customer_id%'
AND table_schema = 'public'
ORDER BY table_name;

-- =============================================================================
-- STEP 7: FIND CUSTOMER_ID IN RLS POLICIES
-- =============================================================================

SELECT 
    'CUSTOMER_ID IN RLS POLICIES' as info,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE qual LIKE '%customer_id%' 
   OR with_check LIKE '%customer_id%'
ORDER BY tablename, policyname;

-- =============================================================================
-- STEP 8: SAMPLE DATA WITH CUSTOMER_ID
-- =============================================================================

-- Show sample data from tables with customer_id
DO $$
DECLARE
    table_record RECORD;
    query TEXT;
    result_count INTEGER;
BEGIN
    FOR table_record IN 
        SELECT DISTINCT table_name 
        FROM information_schema.columns 
        WHERE column_name = 'customer_id' 
        AND table_schema = 'public'
        ORDER BY table_name
    LOOP
        query := format('SELECT COUNT(*) as count FROM %I WHERE customer_id IS NOT NULL', table_record.table_name);
        EXECUTE query INTO result_count;
        
        RAISE NOTICE 'Table: %, Records with customer_id: %', table_record.table_name, result_count;
        
        -- Show sample data (first 3 records)
        query := format('SELECT customer_id, COUNT(*) as count FROM %I WHERE customer_id IS NOT NULL GROUP BY customer_id LIMIT 3', table_record.table_name);
        BEGIN
            EXECUTE query;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not query table %: %', table_record.table_name, SQLERRM;
        END;
    END LOOP;
END $$;

-- =============================================================================
-- STEP 9: CUSTOMER_ID MIGRATION STATUS
-- =============================================================================

-- Check which tables have both customer_id and user_id
SELECT 
    'TABLES WITH BOTH CUSTOMER_ID AND USER_ID' as info,
    table_name,
    customer_id_exists,
    user_id_exists,
    CASE 
        WHEN customer_id_exists AND user_id_exists THEN 'NEEDS MIGRATION'
        WHEN customer_id_exists AND NOT user_id_exists THEN 'NEEDS USER_ID ADDED'
        WHEN NOT customer_id_exists AND user_id_exists THEN 'MIGRATED'
        ELSE 'UNKNOWN'
    END as migration_status
FROM (
    SELECT 
        table_name,
        EXISTS(SELECT 1 FROM information_schema.columns 
               WHERE table_name = c.table_name 
               AND column_name = 'customer_id') as customer_id_exists,
        EXISTS(SELECT 1 FROM information_schema.columns 
               WHERE table_name = c.table_name 
               AND column_name = 'user_id') as user_id_exists
    FROM information_schema.columns c
    WHERE column_name IN ('customer_id', 'user_id')
    AND table_schema = 'public'
    GROUP BY table_name
) migration_check
ORDER BY table_name;

-- =============================================================================
-- STEP 10: SUMMARY REPORT
-- =============================================================================

SELECT 
    'SUMMARY REPORT' as info,
    'Total tables with customer_id columns' as metric,
    COUNT(DISTINCT table_name) as value
FROM information_schema.columns 
WHERE column_name = 'customer_id' 
AND table_schema = 'public'

UNION ALL

SELECT 
    'SUMMARY REPORT' as info,
    'Total customer_id constraints' as metric,
    COUNT(*) as value
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE kcu.column_name = 'customer_id' 
AND tc.table_schema = 'public'

UNION ALL

SELECT 
    'SUMMARY REPORT' as info,
    'Total customer_id indexes' as metric,
    COUNT(*) as value
FROM pg_indexes 
WHERE indexdef LIKE '%customer_id%'
AND schemaname = 'public'

UNION ALL

SELECT 
    'SUMMARY REPORT' as info,
    'Total functions using customer_id' as metric,
    COUNT(*) as value
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE pg_get_functiondef(p.oid) LIKE '%customer_id%'
AND n.nspname = 'public';
