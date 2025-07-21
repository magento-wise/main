-- Add rejected_from_stage column to articles table
-- This will track which stage the article was rejected from

ALTER TABLE articles 
ADD COLUMN rejected_from_stage TEXT;

-- Add index for better performance when querying rejected articles
CREATE INDEX idx_articles_rejected_status ON articles (status, rejected_at) 
WHERE status = 'rejected';

-- Add index for rejected_from_stage queries
CREATE INDEX idx_articles_rejected_from_stage ON articles (rejected_from_stage) 
WHERE rejected_from_stage IS NOT NULL;

-- Update existing rejected articles to have a default rejected_from_stage
UPDATE articles 
SET rejected_from_stage = workflow_stage 
WHERE status = 'rejected' AND rejected_from_stage IS NULL;