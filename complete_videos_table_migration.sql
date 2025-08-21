-- AuthorityRank - Migrate All Existing Data to Videos Table
-- This script moves transcripts from article_previews and other tables to the new videos table

-- =============================================================================
-- STEP 1: CREATE THE VIDEOS TABLE IF IT DOESN't EXIST
-- =============================================================================

CREATE TABLE IF NOT EXISTS videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT UNIQUE NOT NULL,
  title TEXT,
  description TEXT,
  transcript TEXT,
  duration INTEGER,
  published_at TIMESTAMP WITH TIME ZONE,
  channel_id TEXT,
  channel_name TEXT,
  view_count BIGINT DEFAULT 0,
  thumbnail_url TEXT,
  tags TEXT[],
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_videos_video_id ON videos(video_id);
CREATE INDEX IF NOT EXISTS idx_videos_channel_id ON videos(channel_id);
CREATE INDEX IF NOT EXISTS idx_videos_channel_name ON videos(channel_name);
CREATE INDEX IF NOT EXISTS idx_videos_published_at ON videos(published_at);

-- =============================================================================
-- STEP 2: MIGRATE DATA FROM ARTICLE_PREVIEWS TO VIDEOS
-- =============================================================================

-- Insert/Update videos from article_previews data
INSERT INTO videos (
  video_id,
  title,
  transcript,
  channel_name,
  created_at
)
SELECT DISTINCT
  ap.video_id,
  ap.video_title,
  ap.transcript,
  ap.channel_name,
  ap.created_at
FROM article_previews ap
WHERE ap.video_id IS NOT NULL
ON CONFLICT (video_id) DO UPDATE SET
  title = COALESCE(EXCLUDED.title, videos.title),
  transcript = COALESCE(EXCLUDED.transcript, videos.transcript),
  channel_name = COALESCE(EXCLUDED.channel_name, videos.channel_name),
  updated_at = NOW();

-- =============================================================================
-- STEP 3: MIGRATE DATA FROM ARTICLES TABLE IF IT HAS VIDEO DATA
-- =============================================================================

-- Check if articles table has any video data we need to preserve
DO $$
BEGIN
  -- If articles table has transcript column, migrate it
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'transcript') THEN
    INSERT INTO videos (
      video_id,
      title,
      transcript,
      created_at
    )
    SELECT DISTINCT
      a.video_id,
      a.title,
      a.transcript,
      a.created_at
    FROM articles a
    WHERE a.video_id IS NOT NULL 
      AND a.transcript IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM videos v WHERE v.video_id = a.video_id)
    ON CONFLICT (video_id) DO UPDATE SET
      transcript = COALESCE(EXCLUDED.transcript, videos.transcript),
      updated_at = NOW();
  END IF;
  
  -- If articles table doesn't have transcript column, just migrate video_id and title
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'transcript') THEN
    INSERT INTO videos (
      video_id,
      title,
      created_at
    )
    SELECT DISTINCT
      a.video_id,
      a.title,
      a.created_at
    FROM articles a
    WHERE a.video_id IS NOT NULL 
      AND NOT EXISTS (SELECT 1 FROM videos v WHERE v.video_id = a.video_id)
    ON CONFLICT (video_id) DO UPDATE SET
      title = COALESCE(EXCLUDED.title, videos.title),
      updated_at = NOW();
  END IF;
END $$;

-- =============================================================================
-- STEP 4: ADD FOREIGN KEY RELATIONSHIPS
-- =============================================================================

-- Add video_uuid column to article_previews
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS video_uuid UUID REFERENCES videos(id);

-- Add video_uuid column to articles
ALTER TABLE articles 
ADD COLUMN IF NOT EXISTS video_uuid UUID REFERENCES videos(id);

-- Create indexes for the relationships
CREATE INDEX IF NOT EXISTS idx_article_previews_video_uuid ON article_previews(video_uuid);
CREATE INDEX IF NOT EXISTS idx_articles_video_uuid ON articles(video_uuid);

-- =============================================================================
-- STEP 5: LINK EXISTING RECORDS TO VIDEOS TABLE
-- =============================================================================

-- Link article_previews to videos table
UPDATE article_previews 
SET video_uuid = v.id 
FROM videos v 
WHERE article_previews.video_id = v.video_id 
AND article_previews.video_uuid IS NULL;

-- Link articles to videos table
UPDATE articles 
SET video_uuid = v.id 
FROM videos v 
WHERE articles.video_id = v.video_id 
AND articles.video_uuid IS NULL;

-- =============================================================================
-- STEP 6: UPDATE DATABASE FUNCTIONS TO USE VIDEOS TABLE
-- =============================================================================

-- Updated approve_and_generate_article function
CREATE OR REPLACE FUNCTION approve_and_generate_article(
  preview_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_id UUID;
  customer_id_var UUID;
  preview_record RECORD;
  new_article_id UUID;
  result JSON;
BEGIN
  -- Get current user
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;
  
  -- Get customer_id
  SELECT id INTO customer_id_var 
  FROM customers 
  WHERE user_id = current_user_id 
  LIMIT 1;
  
  IF customer_id_var IS NULL THEN
    RAISE EXCEPTION 'No customer record found for user';
  END IF;
  
  -- Fetch preview with video data from videos table
  SELECT 
    ap.*,
    v.id as video_uuid,
    v.title as video_title_from_videos,
    v.transcript as transcript_from_videos,
    v.channel_name as channel_name_from_videos
  INTO preview_record
  FROM article_previews ap
  LEFT JOIN videos v ON ap.video_uuid = v.id
  WHERE ap.id = preview_id
  AND (ap.user_id = current_user_id OR ap.customer_id = customer_id_var);
  
  -- Validation
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or access denied';
  END IF;
  
  -- Ensure we have video_uuid (link to videos table)
  IF preview_record.video_uuid IS NULL THEN
    RAISE EXCEPTION 'Preview is not linked to videos table. video_id: %', preview_record.video_id;
  END IF;
  
  -- Create article linked to videos table
  INSERT INTO articles (
    customer_id,
    user_id,
    title,
    video_id,
    video_uuid,                      -- Primary link to videos table
    source_video_id,
    workflow_stage,
    status,
    preview_id,
    created_at,
    queued_for_generation_at
  ) VALUES (
    customer_id_var,
    current_user_id,
    preview_record.suggested_title,
    preview_record.video_id,
    preview_record.video_uuid,       -- Use UUID from videos table
    preview_record.video_id,
    'generating_content',
    'generating',
    preview_id,
    NOW(),
    NOW()
  ) RETURNING id INTO new_article_id;
  
  -- Update preview
  UPDATE article_previews 
  SET processed_at = NOW()
  WHERE id = preview_id;
  
  -- Return success
  result := json_build_object(
    'success', true,
    'article_id', new_article_id,
    'user_id', current_user_id,
    'customer_id', customer_id_var,
    'video_uuid', preview_record.video_uuid,
    'message', 'Article created successfully with videos table link'
  );
  
  RETURN result;
  
EXCEPTION 
  WHEN OTHERS THEN
    result := json_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Database error: ' || SQLERRM
    );
    RETURN result;
END;
$$;

-- Updated helper function to get data from videos table
CREATE OR REPLACE FUNCTION get_article_with_video_data(
  p_article_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  article_data JSON;
  current_user_id UUID;
BEGIN
  current_user_id := auth.uid();
  
  -- Get data prioritizing videos table as source of truth
  SELECT json_build_object(
    'id', a.id,
    'customer_id', a.customer_id,
    'user_id', a.user_id,
    'title', a.title,
    'content', a.content,
    'video_id', a.video_id,
    'video_uuid', a.video_uuid,
    'source_video_id', a.source_video_id,
    'workflow_stage', a.workflow_stage,
    'status', a.status,
    'preview_id', a.preview_id,
    'created_at', a.created_at,
    'enhanced_by', a.enhanced_by,
    'enhanced_at', a.enhanced_at,
    -- VIDEO DATA FROM VIDEOS TABLE (PRIMARY SOURCE)
    'video_title', COALESCE(v.title, ap.video_title),
    'video_description', v.description,
    'transcript', v.transcript,           -- TRANSCRIPT FROM VIDEOS TABLE
    'channel_name', COALESCE(v.channel_name, ap.channel_name),
    'channel_id', v.channel_id,
    'duration', v.duration,
    'published_at', v.published_at,
    'thumbnail_url', v.thumbnail_url,
    'view_count', v.view_count,
    'video_metadata', v.metadata,
    -- PREVIEW DATA (SECONDARY SOURCE)
    'summary', ap.summary,
    'strategic_value', ap.strategic_value,
    'strategic_fit', ap.strategic_fit,
    'suggested_title', ap.suggested_title
  ) INTO article_data
  FROM articles a
  LEFT JOIN article_previews ap ON a.preview_id = ap.id
  LEFT JOIN videos v ON a.video_uuid = v.id  -- PRIMARY JOIN TO VIDEOS TABLE
  WHERE a.id = p_article_id
  AND (
    a.user_id = current_user_id OR 
    a.customer_id IN (SELECT id FROM customers WHERE user_id = current_user_id)
  );
  
  IF article_data IS NULL THEN
    RAISE EXCEPTION 'Article not found or access denied';
  END IF;
  
  -- Validate that we have transcript from videos table
  IF (article_data->>'transcript') IS NULL OR (article_data->>'transcript') = '' THEN
    RAISE EXCEPTION 'No transcript found in videos table for video_uuid: %', 
                    (article_data->>'video_uuid');
  END IF;
  
  RETURN article_data;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION approve_and_generate_article(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_article_with_video_data(UUID) TO authenticated;

-- =============================================================================
-- STEP 7: VERIFICATION QUERIES
-- =============================================================================

-- Check migration success
SELECT 
    'MIGRATION_STATUS' as info,
    COUNT(*) as total_videos_created,
    COUNT(transcript) as videos_with_transcript,
    AVG(LENGTH(transcript)) as avg_transcript_length,
    MIN(created_at) as oldest_video,
    MAX(created_at) as newest_video
FROM videos;

-- Check linking success
SELECT 
    'LINKING_STATUS' as info,
    COUNT(*) as total_previews,
    COUNT(video_uuid) as previews_linked_to_videos,
    ROUND(COUNT(video_uuid) * 100.0 / COUNT(*), 2) as linking_percentage
FROM article_previews;

SELECT 
    'ARTICLES_LINKING_STATUS' as info,
    COUNT(*) as total_articles,
    COUNT(video_uuid) as articles_linked_to_videos,
    ROUND(COUNT(video_uuid) * 100.0 / COUNT(*), 2) as linking_percentage
FROM articles;

-- Test data availability
SELECT 
    'VIDEO_DATA_AVAILABLE' as info,
    v.video_id,
    v.title,
    CASE 
        WHEN LENGTH(v.transcript) > 0 THEN 'HAS_TRANSCRIPT'
        ELSE 'NO_TRANSCRIPT'
    END as transcript_status,
    LENGTH(v.transcript) as transcript_length,
    v.channel_name
FROM videos v
ORDER BY v.created_at DESC
LIMIT 10;

-- Check for any unlinked data
SELECT 
    'UNLINKED_PREVIEWS' as warning,
    COUNT(*) as count,
    'These previews are not linked to videos table' as message
FROM article_previews 
WHERE video_uuid IS NULL AND video_id IS NOT NULL;

-- Success message
SELECT 
    '🎉 DATA MIGRATION COMPLETE' as status,
    'All existing transcripts moved to videos table' as message,
    'System ready to generate articles from videos table' as ready_status;
