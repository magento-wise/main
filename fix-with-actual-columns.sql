-- Fix articles using whatever columns actually exist
-- Run this in Supabase SQL Editor

-- Step 1: Add user_id column if it doesn't exist
ALTER TABLE processing_events 
ADD COLUMN IF NOT EXISTS user_id UUID;

-- Step 2: Populate user_id from articles table
UPDATE processing_events 
SET user_id = a.user_id
FROM articles a
WHERE processing_events.article_id = a.id
  AND processing_events.user_id IS NULL;

-- Step 3: Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 4: Create processing events (handle both user_id and customer_id scenarios)
DO $$
BEGIN
  -- Check if user_id column exists and is NOT NULL
  IF EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'user_id'
      AND table_schema = 'public'
  ) THEN
    -- Use user_id
    INSERT INTO processing_events (
      article_id,
      user_id,
      event_type,
      progress_percentage,
      created_at
    )
    SELECT 
      a.id as article_id,
      a.user_id,
      'actual_columns_fix' as event_type,
      30 as progress_percentage,
      NOW() as created_at
    FROM articles a
    WHERE a.status = 'generating' 
      AND a.workflow_stage = 'generating_content'
      AND a.full_article_generated_at IS NULL
      AND a.id NOT IN (
        SELECT DISTINCT article_id 
        FROM processing_events 
        WHERE event_type = 'actual_columns_fix'
      );
  ELSE
    -- Use customer_id (fallback)
    INSERT INTO processing_events (
      article_id,
      customer_id,
      event_type,
      progress_percentage,
      created_at
    )
    SELECT 
      a.id as article_id,
      c.id as customer_id,
      'actual_columns_fix' as event_type,
      30 as progress_percentage,
      NOW() as created_at
    FROM articles a
    JOIN customers c ON a.user_id = c.user_id
    WHERE a.status = 'generating' 
      AND a.workflow_stage = 'generating_content'
      AND a.full_article_generated_at IS NULL
      AND a.id NOT IN (
        SELECT DISTINCT article_id 
        FROM processing_events 
        WHERE event_type = 'actual_columns_fix'
      );
  END IF;
END $$;

-- Step 5: Show results
SELECT 
  'Articles Updated' as step,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Processing Events Created' as step,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'actual_columns_fix';

-- Step 6: Show fixed articles
SELECT 
  'Fixed Articles' as step,
  id,
  title,
  status,
  workflow_stage
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
ORDER BY created_at DESC
LIMIT 10; 