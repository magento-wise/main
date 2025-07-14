-- Force trigger banner generation for articles currently awaiting banner approval
-- First set to different stage, then back to awaiting_banner_approval to trigger the function

-- Step 1: Temporarily change workflow stage
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'awaiting_banner_approval' 
  AND final_approval_at IS NOT NULL 
  AND featured_image_url IS NULL;

-- Step 2: Set back to awaiting_banner_approval to trigger the banner generation
UPDATE articles 
SET workflow_stage = 'awaiting_banner_approval'
WHERE workflow_stage = 'awaiting_final_approval' 
  AND final_approval_at IS NOT NULL 
  AND featured_image_url IS NULL;