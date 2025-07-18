-- Drop any existing triggers first to avoid conflicts
DROP TRIGGER IF EXISTS on_article_preview_approved ON article_previews;
DROP TRIGGER IF EXISTS trigger_move_approved_preview_to_generation ON article_previews;

-- Create the trigger that moves approved previews to generation
CREATE TRIGGER on_article_preview_approved
BEFORE UPDATE ON article_previews
FOR EACH ROW
WHEN (NEW.status = 'approved' AND OLD.status != 'approved')
EXECUTE FUNCTION move_approved_preview_to_generation();