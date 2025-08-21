-- Add status column to article_previews table
-- This script adds the missing status column needed for the New Suggestions feature

-- 1. Add status column to article_previews table
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';

-- 2. Create an index for better performance on status queries
CREATE INDEX IF NOT EXISTS idx_article_previews_status ON article_previews(status);

-- 3. Create an index for user_id + status combination
CREATE INDEX IF NOT EXISTS idx_article_previews_user_status ON article_previews(user_id, status);

-- 4. Update existing records to have a default status
UPDATE article_previews 
SET status = 'pending' 
WHERE status IS NULL;

-- 5. Add a check constraint to ensure valid status values
ALTER TABLE article_previews 
ADD CONSTRAINT check_article_preview_status 
CHECK (status IN ('pending', 'approved', 'rejected'));

-- 6. Verify the changes
SELECT 
  'VERIFICATION' as check_type,
  'article_previews status column' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'article_previews' 
      AND column_name = 'status'
    )
    THEN '✅ Status column exists'
    ELSE '❌ Status column missing'
  END as status;

-- 7. Show sample data
SELECT 
  'SAMPLE DATA' as check_type,
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_count,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_count
FROM article_previews;
