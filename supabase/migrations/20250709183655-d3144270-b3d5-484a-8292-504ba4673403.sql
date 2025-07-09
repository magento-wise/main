-- Add new status values to article_previews table
-- First, let's add the new status options
ALTER TABLE article_previews DROP CONSTRAINT IF EXISTS article_previews_status_check;

-- Add a new check constraint that includes all 5 statuses
ALTER TABLE article_previews ADD CONSTRAINT article_previews_status_check 
CHECK (status IN ('processing', 'pending', 'approved', 'publishing', 'published'));

-- Set default status to 'processing' instead of 'pending'
ALTER TABLE article_previews ALTER COLUMN status SET DEFAULT 'processing';

-- Add some sample data for the new statuses to test
-- Update some existing records to have different statuses for testing
UPDATE article_previews SET status = 'processing' WHERE status = 'pending' AND id IN (
  SELECT id FROM article_previews WHERE status = 'pending' LIMIT 2
);

UPDATE article_previews SET status = 'publishing' WHERE status = 'approved' AND id IN (
  SELECT id FROM article_previews WHERE status = 'approved' LIMIT 1
);

UPDATE article_previews SET status = 'published' WHERE status = 'approved' AND id IN (
  SELECT id FROM article_previews WHERE status = 'approved' LIMIT 1
);