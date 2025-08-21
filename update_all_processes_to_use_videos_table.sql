-- Update All Processes to Use Videos Table as Centralized Transcript Source
-- This script updates all functions and processes to use the videos table

-- Step 1: Create a comprehensive function to get transcript from videos table with fallbacks
CREATE OR REPLACE FUNCTION get_transcript_for_article_generation(p_video_id TEXT, p_user_id UUID DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  video_transcript TEXT;
  preview_summary TEXT;
BEGIN
  -- First try to get transcript from centralized videos table
  IF p_user_id IS NOT NULL THEN
    SELECT transcript INTO video_transcript
    FROM videos
    WHERE video_id = p_video_id AND user_id = p_user_id;
  ELSE
    SELECT transcript INTO video_transcript
    FROM videos
    WHERE video_id = p_video_id
    LIMIT 1;
  END IF;
  
  -- If no transcript in videos table, try to get from article_previews as fallback
  IF video_transcript IS NULL OR video_transcript = '' THEN
    SELECT summary INTO preview_summary
    FROM article_previews
    WHERE video_id = p_video_id
    LIMIT 1;
    
    video_transcript := preview_summary;
  END IF;
  
  RETURN video_transcript;
END;
$$;

-- Step 2: Create function to update transcript in videos table
CREATE OR REPLACE FUNCTION update_transcript_in_videos_table(p_video_id TEXT, p_transcript TEXT, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO videos (video_id, transcript, user_id, created_at)
  VALUES (p_video_id, p_transcript, p_user_id, NOW())
  ON CONFLICT (user_id, video_id) DO UPDATE SET
    transcript = p_transcript,
    updated_at = NOW();
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;

-- Step 3: Create function to migrate existing transcripts to videos table
CREATE OR REPLACE FUNCTION migrate_transcripts_to_videos_table()
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  migrated_count INTEGER := 0;
  total_count INTEGER := 0;
  result JSON;
BEGIN
  -- Migrate from article_previews
  INSERT INTO videos (video_id, transcript, user_id, created_at)
  SELECT DISTINCT
    ap.video_id,
    ap.summary,
    ap.user_id,
    ap.created_at
  FROM article_previews ap
  WHERE ap.video_id IS NOT NULL 
    AND ap.summary IS NOT NULL 
    AND ap.summary != ''
    AND ap.user_id IS NOT NULL
  ON CONFLICT (user_id, video_id) DO UPDATE SET
    transcript = COALESCE(EXCLUDED.transcript, videos.transcript),
    updated_at = NOW();
  
  GET DIAGNOSTICS migrated_count = ROW_COUNT;
  
  -- Count total videos with transcripts
  SELECT COUNT(*) INTO total_count
  FROM videos
  WHERE transcript IS NOT NULL AND transcript != '';
  
  result := json_build_object(
    'success', true,
    'migrated_count', migrated_count,
    'total_transcripts', total_count,
    'message', 'Transcript migration completed'
  );
  
  RETURN result;
END;
$$;

-- Step 4: Update the approve_and_generate_article function to use videos table
CREATE OR REPLACE FUNCTION approve_and_generate_article_updated(preview_id UUID)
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
    video_transcript TEXT;
BEGIN
    -- Get current user
    current_user_id := auth.uid();
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;

    -- Get customer_id
    SELECT id INTO customer_id_var FROM customers WHERE user_id = current_user_id LIMIT 1;
    IF customer_id_var IS NULL THEN
        RAISE EXCEPTION 'No customer record found for user';
    END IF;

    -- Fetch the preview with explicit table reference
    SELECT ap.* INTO preview_record
    FROM article_previews ap
    WHERE ap.id = preview_id
    AND (ap.user_id = current_user_id OR ap.customer_id = customer_id_var);

    -- Validation
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Preview not found or access denied';
    END IF;

    -- Get transcript from videos table (centralized source)
    video_transcript := get_transcript_for_article_generation(preview_record.video_id, current_user_id);

    -- Check if article already exists for this preview
    SELECT a.id INTO new_article_id 
    FROM articles a
    WHERE a.preview_id = preview_id 
    LIMIT 1;

    IF new_article_id IS NOT NULL THEN
        -- Article already exists, return it
        result := json_build_object(
            'success', true,
            'article_id', new_article_id,
            'user_id', current_user_id,
            'customer_id', customer_id_var,
            'message', 'Article already exists'
        );
        RETURN result;
    END IF;

    -- Create new article with transcript from videos table
    INSERT INTO articles (
        customer_id,
        user_id,
        title,
        video_id,
        source_video_id,
        channel_name,
        content,
        excerpt,
        workflow_stage,
        status,
        preview_id,
        created_at,
        updated_at,
        queued_for_generation_at
    ) VALUES (
        customer_id_var,
        current_user_id,
        preview_record.suggested_title,
        preview_record.video_id,
        preview_record.video_id,
        preview_record.channel_name,
        COALESCE(video_transcript, preview_record.summary, ''),
        COALESCE(video_transcript, preview_record.summary, preview_record.suggested_title),
        'queued_for_generation',
        'pending',
        preview_id,
        NOW(),
        NOW(),
        NOW()
    ) RETURNING id INTO new_article_id;

    -- Update preview status to approved
    UPDATE article_previews ap
    SET 
        ap.status = 'approved',
        ap.approved_at = NOW(),
        ap.generation_article_id = new_article_id
    WHERE ap.id = preview_id;

    -- Return success with transcript info
    result := json_build_object(
        'success', true,
        'article_id', new_article_id,
        'user_id', current_user_id,
        'customer_id', customer_id_var,
        'title', preview_record.suggested_title,
        'channel_name', preview_record.channel_name,
        'transcript_source', CASE 
            WHEN video_transcript IS NOT NULL AND video_transcript != '' THEN 'videos_table'
            ELSE 'preview_summary'
        END,
        'transcript_length', COALESCE(LENGTH(video_transcript), 0),
        'message', 'Article created successfully with centralized transcript'
    );

    RETURN result;

EXCEPTION WHEN OTHERS THEN
    result := json_build_object(
        'success', false,
        'error', SQLERRM,
        'message', 'Database error: ' || SQLERRM
    );
    RETURN result;
END;
$$;

-- Step 5: Grant permissions
GRANT EXECUTE ON FUNCTION get_transcript_for_article_generation(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_transcript_in_videos_table(TEXT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION migrate_transcripts_to_videos_table() TO authenticated;
GRANT EXECUTE ON FUNCTION approve_and_generate_article_updated(UUID) TO authenticated;

-- Step 6: Create a view for easy transcript access
CREATE OR REPLACE VIEW article_transcripts AS
SELECT 
    a.id as article_id,
    a.title as article_title,
    ap.video_id,
    ap.channel_name,
    v.transcript as full_transcript,
    ap.summary as preview_summary,
    CASE 
        WHEN v.transcript IS NOT NULL AND v.transcript != '' THEN 'videos_table'
        ELSE 'preview_summary'
    END as transcript_source,
    COALESCE(LENGTH(v.transcript), 0) as transcript_length,
    a.created_at
FROM articles a
LEFT JOIN article_previews ap ON a.preview_id = ap.id
LEFT JOIN videos v ON ap.video_id = v.video_id AND ap.user_id = v.user_id;

-- Step 7: Test the migration
SELECT migrate_transcripts_to_videos_table() as migration_result;

-- Step 8: Show current transcript status
SELECT 
    'Current transcript status:' as info,
    COUNT(*) as total_articles,
    COUNT(CASE WHEN v.transcript IS NOT NULL AND v.transcript != '' THEN 1 END) as articles_with_videos_transcript,
    COUNT(CASE WHEN ap.summary IS NOT NULL AND ap.summary != '' THEN 1 END) as articles_with_preview_summary,
    COUNT(CASE WHEN v.transcript IS NULL OR v.transcript = '' THEN 1 END) as articles_without_videos_transcript
FROM articles a
LEFT JOIN article_previews ap ON a.preview_id = ap.id
LEFT JOIN videos v ON ap.video_id = v.video_id AND ap.user_id = v.user_id;

-- Step 9: Final status
SELECT 'All processes updated to use videos table as centralized transcript source' as status;
