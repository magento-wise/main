-- Check if auto-approval trigger is active
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'article_previews'
AND trigger_name LIKE '%approved%';

-- Check if the move_approved_preview_to_generation function exists
SELECT 
    routine_name,
    routine_type,
    routine_definition
FROM information_schema.routines 
WHERE routine_name = 'move_approved_preview_to_generation'; 