-- Trigger banner generation for articles currently awaiting banner approval
-- This will call the updated trigger function for each article
UPDATE articles 
SET workflow_stage = 'awaiting_banner_approval',
    updated_at = now()
WHERE workflow_stage = 'awaiting_banner_approval' 
  AND final_approval_at IS NOT NULL 
  AND featured_image_url IS NULL;