-- Update all articles from 'awaiting_banner_approval' to 'awaiting_final_approval'
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'awaiting_banner_approval';

-- Let's also check if there are any other references to the old stage name that need updating
-- This will help ensure consistency across the system