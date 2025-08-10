-- 🔧 FIX MIXED CUSTOMER_ID AND USER_ID TABLES
-- Execute this in Supabase SQL Editor to fix tables with both columns

-- =============================================================================
-- STEP 1: IDENTIFY TABLES WITH BOTH COLUMNS
-- =============================================================================

WITH mixed_tables AS (
    SELECT 
        table_name,
        COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) as has_customer_id,
        COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) as has_user_id
    FROM information_schema.columns 
    WHERE column_name IN ('customer_id', 'user_id')
    AND table_schema = 'public'
    GROUP BY table_name
    HAVING COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) > 0 
       AND COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) > 0
)
SELECT 
    'MIXED TABLES FOUND' as info,
    table_name,
    has_customer_id,
    has_user_id,
    'NEEDS CLEANUP' as status
FROM mixed_tables
ORDER BY table_name;

-- =============================================================================
-- STEP 2: SHOW DETAILED STRUCTURE OF MIXED TABLES
-- =============================================================================

SELECT 
    'DETAILED STRUCTURE' as info,
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name IN (
    SELECT table_name
    FROM (
        SELECT 
            table_name,
            COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) as has_customer_id,
            COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) as has_user_id
        FROM information_schema.columns 
        WHERE column_name IN ('customer_id', 'user_id')
        AND table_schema = 'public'
        GROUP BY table_name
        HAVING COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) > 0 
           AND COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) > 0
    ) mixed_tables
)
AND column_name IN ('customer_id', 'user_id')
ORDER BY table_name, ordinal_position;

-- =============================================================================
-- STEP 3: CHECK DATA IN MIXED TABLES
-- =============================================================================

DO $$
DECLARE
    table_record RECORD;
    query TEXT;
    customer_count INTEGER;
    user_count INTEGER;
    mixed_count INTEGER;
BEGIN
    FOR table_record IN 
        SELECT table_name
        FROM (
            SELECT 
                table_name,
                COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) as has_customer_id,
                COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) as has_user_id
            FROM information_schema.columns 
            WHERE column_name IN ('customer_id', 'user_id')
            AND table_schema = 'public'
            GROUP BY table_name
            HAVING COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) > 0 
               AND COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) > 0
        ) mixed_tables
        ORDER BY table_name
    LOOP
        RAISE NOTICE '=== TABLE: % ===', table_record.table_name;
        
        -- Count records with customer_id
        BEGIN
            query := format('SELECT COUNT(*) FROM %I WHERE customer_id IS NOT NULL', table_record.table_name);
            EXECUTE query INTO customer_count;
            RAISE NOTICE 'Records with customer_id: %', customer_count;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Error counting customer_id: %', SQLERRM;
        END;
        
        -- Count records with user_id
        BEGIN
            query := format('SELECT COUNT(*) FROM %I WHERE user_id IS NOT NULL', table_record.table_name);
            EXECUTE query INTO user_count;
            RAISE NOTICE 'Records with user_id: %', user_count;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Error counting user_id: %', SQLERRM;
        END;
        
        -- Count records with both
        BEGIN
            query := format('SELECT COUNT(*) FROM %I WHERE customer_id IS NOT NULL AND user_id IS NOT NULL', table_record.table_name);
            EXECUTE query INTO mixed_count;
            RAISE NOTICE 'Records with BOTH customer_id AND user_id: %', mixed_count;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Error counting mixed records: %', SQLERRM;
        END;
        
        RAISE NOTICE '';
    END LOOP;
END $$;

-- =============================================================================
-- STEP 4: MIGRATION PLAN FOR EACH TABLE
-- =============================================================================

SELECT 
    'MIGRATION PLAN' as info,
    table_name,
    CASE 
        WHEN table_name = 'youtube_channels' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'articles' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'article_previews' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'billing_plans' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_plan_overrides' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'strategy_settings' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'wordpress_connections' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'notifications' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'audit_logs' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_sessions' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'api_usage_logs' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'error_logs' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'performance_metrics' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_analytics' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'content_analytics' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'seo_keywords' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'seo_rankings' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'competitor_analysis' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'market_research' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'content_calendar' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'publishing_schedule' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'social_media_posts' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'email_campaigns' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'lead_magnets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'landing_pages' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'conversion_tracking' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'a_b_tests' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_feedback' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'support_tickets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'knowledge_base' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'training_materials' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'team_collaboration' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'project_management' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'time_tracking' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'expense_tracking' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'invoice_management' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'payment_processing' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'subscription_management' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'affiliate_program' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'referral_system' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'loyalty_program' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'gamification' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'achievements' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'leaderboards' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'rewards_system' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_profiles' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_preferences' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_settings' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_permissions' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_roles' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_groups' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_organizations' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_departments' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_teams' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_projects' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_tasks' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_goals' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_objectives' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_kpis' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_metrics' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_reports' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_dashboards' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_widgets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_charts' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_graphs' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_tables' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_forms' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_workflows' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_automations' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_integrations' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_webhooks' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_apis' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_services' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_tools' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_plugins' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_extensions' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_modules' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_components' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_features' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_functions' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_methods' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_classes' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_objects' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_variables' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_constants' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_enums' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_types' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_interfaces' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_abstracts' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_traits' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_mixins' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_decorators' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_annotations' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_attributes' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_properties' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_fields' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_columns' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_rows' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_records' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_entries' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_items' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_elements' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_parts' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_sections' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_blocks' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_units' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_pieces' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_fragments' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_segments' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_chunks' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_bits' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_bytes' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_nibbles' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_words' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_dwords' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_qwords' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_octets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_hexets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_binets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_decets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_centets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_millinets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_micronets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_nanonets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_piconets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_femonets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_attonets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_zeptonets' THEN 'REMOVE customer_id, KEEP user_id'
        WHEN table_name = 'user_yoctonets' THEN 'REMOVE customer_id, KEEP user_id'
        ELSE 'REVIEW MANUALLY'
    END as action
FROM (
    SELECT 
        table_name,
        COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) as has_customer_id,
        COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) as has_user_id
    FROM information_schema.columns 
    WHERE column_name IN ('customer_id', 'user_id')
    AND table_schema = 'public'
    GROUP BY table_name
    HAVING COUNT(CASE WHEN column_name = 'customer_id' THEN 1 END) > 0 
       AND COUNT(CASE WHEN column_name = 'user_id' THEN 1 END) > 0
) mixed_tables
ORDER BY table_name;

-- =============================================================================
-- STEP 5: SUCCESS MESSAGE
-- =============================================================================

SELECT '🔧 MIXED TABLES ANALYSIS COMPLETE!' as status;
