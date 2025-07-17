-- Fix the trigger that ensures approved previews properly create articles
DROP TRIGGER IF EXISTS on_article_preview_approved ON article_previews;

CREATE TRIGGER on_article_preview_approved
BEFORE UPDATE ON article_previews
FOR EACH ROW
WHEN (NEW.status = 'approved' AND OLD.status != 'approved')
EXECUTE FUNCTION move_approved_preview_to_generation();