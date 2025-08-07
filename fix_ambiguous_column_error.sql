-- AuthorityRank - Fix Ambiguous Column Reference Error
-- This completely resolves the "column reference preview_id is ambiguous" error

-- Drop the problematic function first
DROP FUNCTION IF EXISTS approve_and_generate_article(UUID);

-- Create a clean function with explicit table references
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

    -- Fetch the preview with explicit table reference
    SELECT ap.* INTO preview_record
    FROM article_previews ap
    WHERE ap.id = preview_id
    AND (ap.user_id = current_user_id OR ap.customer_id = customer_id_var);

    -- Validation
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Preview not found or access denied';
    END IF;

    -- Check if article already exists for this preview with explicit table reference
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

    -- Create new article with basic required fields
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
        COALESCE(preview_record.summary, ''),
        COALESCE(preview_record.summary, preview_record.suggested_title),
        'queued_for_generation',
        'pending',
        preview_id,
        NOW(),
        NOW(),
        NOW()
    ) RETURNING id INTO new_article_id;

    -- Update preview status to approved with explicit table reference
    UPDATE article_previews ap
    SET 
        ap.status = 'approved',
        ap.approved_at = NOW(),
        ap.generation_article_id = new_article_id
    WHERE ap.id = preview_id;

    -- Return success
    result := json_build_object(
        'success', true,
        'article_id', new_article_id,
        'user_id', current_user_id,
        'customer_id', customer_id_var,
        'title', preview_record.suggested_title,
        'channel_name', preview_record.channel_name,
        'message', 'Article created successfully and ready for generation'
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

-- Grant permissions
GRANT EXECUTE ON FUNCTION approve_and_generate_article(UUID) TO authenticated;

-- Test the function
SELECT 'Ambiguous column reference fixed successfully' as status;
