-- Reset Naval Ravikant article preview back to pending status for testing
UPDATE article_previews 
SET 
  status = 'pending',
  approved_at = NULL,
  moved_to_generation_at = NULL,
  generation_article_id = NULL,
  updated_at = NOW()
WHERE id = 'd64552b1-5e4d-44dc-ba4a-4596c8177428';