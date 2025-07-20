-- Remove ALL triggers that could interfere with article_previews or articles tables
-- to eliminate any source of concurrent modification conflicts

-- Remove any triggers on article_previews
DROP TRIGGER IF EXISTS move_approved_preview_to_generation_trigger ON article_previews;
DROP TRIGGER IF EXISTS ensure_preview_article_link_trigger ON article_previews; 
DROP TRIGGER IF EXISTS update_article_previews_updated_at_trigger ON article_previews;
DROP TRIGGER IF EXISTS create_preview_notification_trigger ON article_previews;

-- Remove any triggers on articles that might conflict
DROP TRIGGER IF EXISTS ensure_preview_article_link_trigger ON articles;
DROP TRIGGER IF EXISTS trigger_article_workflow_progression ON articles;
DROP TRIGGER IF EXISTS trigger_auto_banner_generation ON articles;
DROP TRIGGER IF EXISTS trigger_move_to_publishing_queue ON articles;
DROP TRIGGER IF EXISTS trigger_advance_article_workflow ON articles;
DROP TRIGGER IF EXISTS trigger_article_generation ON articles;

-- Re-enable only the essential timestamp trigger for article_previews
CREATE OR REPLACE FUNCTION update_article_previews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_article_previews_updated_at_trigger
    BEFORE UPDATE ON article_previews
    FOR EACH ROW
    EXECUTE FUNCTION update_article_previews_updated_at();