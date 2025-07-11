-- Create the trigger that calls the function when article_previews status changes
CREATE TRIGGER trigger_move_approved_preview_to_generation
  BEFORE UPDATE ON public.article_previews
  FOR EACH ROW
  EXECUTE FUNCTION public.move_approved_preview_to_generation();