-- Add workflow_stage column to articles table
ALTER TABLE articles ADD COLUMN workflow_stage TEXT;

-- Add index for better query performance
CREATE INDEX idx_articles_workflow_stage ON articles(workflow_stage);

-- Update existing articles to have a default workflow_stage based on their status
UPDATE articles 
SET workflow_stage = CASE 
  WHEN status = 'pending' AND content IS NOT NULL THEN 'awaiting_final_approval'
  WHEN status = 'pending' AND content IS NULL THEN 'queued_for_generation'
  WHEN status = 'approved' THEN 'approved'
  WHEN status = 'published' THEN 'published'
  WHEN status = 'rejected' THEN 'rejected'
  ELSE 'unknown'
END;