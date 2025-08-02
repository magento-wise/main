-- Function to move completed articles to awaiting_final_approval status
-- This will be called periodically to check for articles that have finished generation
-- and move them to the awaiting_final_approval workflow stage

CREATE OR REPLACE FUNCTION move_completed_articles_to_final_approval()
RETURNS TABLE(moved_count INTEGER, article_ids TEXT[])
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    moved_articles TEXT[] := '{}';
    article_record RECORD;
    current_count INTEGER := 0;
BEGIN
    -- Find articles that are in generating_full_article stage but have content
    FOR article_record IN
        SELECT id, title, content
        FROM articles 
        WHERE workflow_stage = 'generating_full_article' 
        AND content IS NOT NULL 
        AND content != ''
        AND LENGTH(content) > 100 -- Ensure meaningful content
    LOOP
        -- Move article to awaiting_final_approval
        UPDATE articles 
        SET 
            workflow_stage = 'awaiting_final_approval',
            updated_at = NOW()
        WHERE id = article_record.id;
        
        -- Add to moved articles array
        moved_articles := moved_articles || article_record.id::TEXT;
        current_count := current_count + 1;
        
        -- Log the move
        INSERT INTO admin_action_logs (
            action_type,
            target_table,
            target_id,
            action_details,
            performed_by
        ) VALUES (
            'workflow_stage_update',
            'articles',
            article_record.id,
            jsonb_build_object(
                'from_stage', 'generating_full_article',
                'to_stage', 'awaiting_final_approval',
                'reason', 'article_generation_completed',
                'content_length', LENGTH(article_record.content)
            ),
            'system'
        );
    END LOOP;
    
    RETURN QUERY SELECT current_count, moved_articles;
END;
$$;