-- Fix conflicting triggers on article_previews table
-- Remove the BEFORE trigger that conflicts with the AFTER trigger

-- Drop the conflicting BEFORE UPDATE trigger
DROP TRIGGER IF EXISTS trigger_move_approved_preview ON article_previews;

-- Keep only the AFTER UPDATE trigger for safer workflow processing
-- The AFTER trigger 'on_article_preview_approved' will remain active

-- Verify the remaining trigger is working correctly
-- This ensures the approval workflow happens after the main UPDATE completes
COMMENT ON TRIGGER on_article_preview_approved ON article_previews IS 
'Handles article preview approval workflow after UPDATE completes - safer than BEFORE triggers';

-- Also check if we have any similar conflicts on articles table
-- Let's see what triggers exist there
SELECT 
    t.tgname as trigger_name,
    c.relname as table_name,
    p.proname as function_name,
    CASE t.tgtype & cast(2 as int2)
        WHEN 0 THEN 'AFTER'
        ELSE 'BEFORE'
    END as action_timing,
    CASE t.tgtype & cast(28 as int2)
        WHEN 16 THEN 'UPDATE'
        WHEN 8 THEN 'DELETE'
        WHEN 4 THEN 'INSERT'
        WHEN 20 THEN 'INSERT, UPDATE'
        WHEN 28 THEN 'INSERT, UPDATE, DELETE'
        WHEN 24 THEN 'UPDATE, DELETE'
        WHEN 12 THEN 'INSERT, DELETE'
    END as trigger_events
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'articles'
AND NOT t.tgisinternal
ORDER BY action_timing;