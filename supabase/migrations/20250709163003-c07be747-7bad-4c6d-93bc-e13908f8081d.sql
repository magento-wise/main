-- Add new status values to article_previews table
-- First, let's add the new status values by modifying the table
ALTER TABLE article_previews DROP CONSTRAINT IF EXISTS article_previews_status_check;

-- Add check constraint with new status values
ALTER TABLE article_previews ADD CONSTRAINT article_previews_status_check 
CHECK (status IN ('pending', 'approved', 'rejected', 'pending_preview', 'approved_preview', 'awaiting_full_article_review', 'ready_to_publish', 'editing_required'));

-- Update existing articles table to support new status values
ALTER TABLE articles DROP CONSTRAINT IF EXISTS articles_status_check;

-- Add check constraint with new status values for articles
ALTER TABLE articles ADD CONSTRAINT articles_status_check 
CHECK (status IN ('pending', 'published', 'draft', 'awaiting_full_article_review', 'ready_to_publish', 'editing_required'));

-- Create index on status for better performance
CREATE INDEX IF NOT EXISTS idx_article_previews_status ON article_previews(status);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);

-- Update existing 'pending' status records to 'pending_preview' for clarity
UPDATE article_previews SET status = 'pending_preview' WHERE status = 'pending';

-- Update existing 'approved' status records to 'approved_preview' for clarity  
UPDATE article_previews SET status = 'approved_preview' WHERE status = 'approved';