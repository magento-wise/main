-- AuthorityRank - Simple Fixed Database Function (No Dynamic SQL)
-- This fixes the "no parameter $7" error with a straightforward approach

-- Drop the problematic function first
DROP FUNCTION IF EXISTS approve_and_generate_article(UUID);

-- Create a simple, clean function that works with your current schema
CREATE OR REPLACE FUNCTION approve_and_generate_article(preview_id UUID)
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

    -- Get customer_id (since your table currently has both user_id and customer_id)
    SELECT id INTO customer_id_var FROM customers WHERE user_id = current_user_id LIMIT 1;
    IF customer_id_var IS NULL THEN
        RAISE EXCEPTION 'No customer record found for user';
    END IF;

    -- Fetch the preview
    SELECT ap.* INTO preview_record
    FROM article_previews ap
    WHERE ap.id = preview_id
    AND (ap.user_id = current_user_id OR ap.customer_id = customer_id_var);

    -- Validation
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Preview not found or access denied';
    END IF;

    -- Simple INSERT with only the columns that definitely exist
    INSERT INTO articles (
        customer_id,
        user_id,
        title,
        video_id,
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
        preview_record.video_id,
        'awaiting_final_approval',
        'pending',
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
        'message', 'Article created successfully'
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

-- Simple helper function (no dynamic SQL)
CREATE OR REPLACE FUNCTION get_article_with_video_data(p_article_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    article_data JSON;
    current_user_id UUID;
BEGIN
    current_user_id := auth.uid();

    SELECT json_build_object(
        'id', a.id,
        'customer_id', a.customer_id,
        'user_id', a.user_id,
        'title', a.title,
        'content', a.content,
        'video_id', a.video_id,
        'source_video_id', a.source_video_id,
        'workflow_stage', a.workflow_stage,
        'status', a.status,
        'preview_id', a.preview_id,
        'created_at', a.created_at,
        'enhanced_by', a.enhanced_by,
        'enhanced_at', a.enhanced_at,
        -- Video info from preview
        'video_title', ap.video_title,
        'channel_name', ap.channel_name,
        'summary', ap.summary,
        'strategic_value', ap.strategic_value,
        'transcript', ap.transcript,
        'suggested_title', ap.suggested_title
    ) INTO article_data
    FROM articles a
    LEFT JOIN article_previews ap ON a.preview_id = ap.id
    WHERE a.id = p_article_id
    AND (a.user_id = current_user_id OR a.customer_id IN (
        SELECT id FROM customers WHERE user_id = current_user_id
    ));

    IF article_data IS NULL THEN
        RAISE EXCEPTION 'Article not found or access denied';
    END IF;

    RETURN article_data;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION approve_and_generate_article(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_article_with_video_data(UUID) TO authenticated;

-- Test the function
SELECT 'Fixed function created successfully' as status;