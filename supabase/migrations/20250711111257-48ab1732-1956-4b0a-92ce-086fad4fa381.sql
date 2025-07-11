-- Consolidate "Processing Queue" stage with "Awaiting Review" 
-- Update any articles that are currently in processing status to awaiting_review status

-- Update article_previews table to consolidate processing statuses
UPDATE article_previews 
SET status = 'awaiting_review'
WHERE status IN ('processing', 'pending');

-- Update articles table to consolidate processing statuses  
UPDATE articles
SET status = 'awaiting_review',
    workflow_stage = 'awaiting_review'
WHERE status IN ('processing', 'pending') 
   OR workflow_stage IN ('processing_queue', 'processing');

-- Update content_queue table to consolidate processing statuses
UPDATE content_queue
SET status = 'awaiting_review'
WHERE status IN ('processing', 'pending');

-- Add a comment to document this consolidation
COMMENT ON COLUMN articles.workflow_stage IS 'Current workflow stage: awaiting_review, full_generation, banner_approval, final_approval, publishing_queue, published. Processing queue was consolidated with awaiting_review.';