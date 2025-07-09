-- First, map existing statuses to new 5-stage system
UPDATE article_previews SET status = 'processing' WHERE status = 'processed';

-- Now add the new constraint that includes all 5 statuses
ALTER TABLE article_previews DROP CONSTRAINT IF EXISTS article_previews_status_check;
ALTER TABLE article_previews ADD CONSTRAINT article_previews_status_check 
CHECK (status IN ('processing', 'pending', 'approved', 'publishing', 'published', 'rejected'));

-- Set default status to 'processing' for new records
ALTER TABLE article_previews ALTER COLUMN status SET DEFAULT 'processing';

-- Add some sample data for testing the new statuses
-- Move some approved items to publishing and published for demo
UPDATE article_previews SET status = 'publishing' WHERE status = 'approved' AND id IN (
  SELECT id FROM article_previews WHERE status = 'approved' LIMIT 3
);

UPDATE article_previews SET status = 'published' WHERE status = 'approved' AND id IN (
  SELECT id FROM article_previews WHERE status = 'approved' LIMIT 2
);