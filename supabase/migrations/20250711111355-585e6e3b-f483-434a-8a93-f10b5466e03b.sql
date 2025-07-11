-- Update check constraints for both tables to include 'awaiting_review'

-- First update article_previews constraint
ALTER TABLE article_previews 
DROP CONSTRAINT IF EXISTS article_previews_status_check;

ALTER TABLE article_previews 
ADD CONSTRAINT article_previews_status_check 
CHECK (status = ANY (ARRAY['processing'::text, 'pending'::text, 'approved'::text, 'publishing'::text, 'published'::text, 'rejected'::text, 'awaiting_review'::text]));

-- Update articles constraint 
ALTER TABLE articles 
DROP CONSTRAINT IF EXISTS articles_status_check;

ALTER TABLE articles 
ADD CONSTRAINT articles_status_check 
CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'queued'::text, 'generating'::text, 'ready'::text, 'published'::text, 'failed'::text, 'awaiting_review'::text]));

-- Now update the statuses to consolidate processing and pending into awaiting_review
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