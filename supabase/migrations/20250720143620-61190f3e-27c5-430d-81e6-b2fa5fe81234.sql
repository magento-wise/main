-- EMERGENCY: Remove ALL triggers from article_previews and articles tables
-- to eliminate any source of tuple modification conflicts

-- Drop all possible triggers on article_previews
DROP TRIGGER IF EXISTS move_approved_preview_to_generation_trigger ON article_previews;
DROP TRIGGER IF EXISTS ensure_preview_article_link_trigger ON article_previews;
DROP TRIGGER IF EXISTS update_article_previews_updated_at_trigger ON article_previews;
DROP TRIGGER IF EXISTS create_preview_notification_trigger ON article_previews;
DROP TRIGGER IF EXISTS trigger_approval_process ON article_previews;
DROP TRIGGER IF EXISTS preview_status_update_trigger ON article_previews;

-- Drop all possible triggers on articles  
DROP TRIGGER IF EXISTS ensure_preview_article_link_trigger ON articles;
DROP TRIGGER IF EXISTS trigger_article_workflow_progression ON articles;
DROP TRIGGER IF EXISTS trigger_auto_banner_generation ON articles;
DROP TRIGGER IF EXISTS trigger_move_to_publishing_queue ON articles;
DROP TRIGGER IF EXISTS trigger_advance_article_workflow ON articles;
DROP TRIGGER IF EXISTS trigger_article_generation ON articles;
DROP TRIGGER IF EXISTS handle_article_workflow_progression_trigger ON articles;
DROP TRIGGER IF EXISTS update_articles_updated_at_trigger ON articles;

-- Verify no triggers remain
SELECT 
  'REMAINING TRIGGERS:' as status,
  trigger_name,
  event_object_table,
  action_timing,
  event_manipulation
FROM information_schema.triggers 
WHERE event_object_table IN ('article_previews', 'articles')
  AND trigger_schema = 'public';