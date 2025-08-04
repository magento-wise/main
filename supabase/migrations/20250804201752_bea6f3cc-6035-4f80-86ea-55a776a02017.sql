-- Fix the emergency processing function with better error handling
CREATE OR REPLACE FUNCTION emergency_fix_stuck_articles()
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  stuck_article RECORD;
  processed_count INTEGER := 0;
  error_count INTEGER := 0;
  result_data jsonb;
  error_detail text;
BEGIN
  -- Get stuck articles with better error handling
  FOR stuck_article IN 
    SELECT a.id, a.title, a.customer_id, a.preview_id,
           c.user_id
    FROM articles a
    JOIN customers c ON c.id = a.customer_id
    WHERE a.workflow_stage = 'generating_full_article'
    AND a.status = 'pending'
    AND (a.content IS NULL OR a.content = '')
    AND a.queued_for_generation_at < NOW() - INTERVAL '1 hour'
    ORDER BY a.queued_for_generation_at ASC
    LIMIT 3
  LOOP
    BEGIN
      RAISE NOTICE 'Processing article: % (ID: %)', stuck_article.title, stuck_article.id;
      
      -- Update article with test content and move to awaiting approval
      UPDATE articles 
      SET 
        content = 'EMERGENCY FIX: This article was processed by the emergency system to restore workflow. Title: ' || stuck_article.title || '. This content will be regenerated properly once the main system is restored.',
        workflow_stage = 'awaiting_final_approval',
        full_article_generated_at = NOW(),
        status = 'pending'
      WHERE id = stuck_article.id;
      
      -- Check if update was successful
      IF FOUND THEN
        processed_count := processed_count + 1;
        RAISE NOTICE 'Successfully processed article: %', stuck_article.id;
      ELSE
        error_count := error_count + 1;
        RAISE NOTICE 'Failed to update article: %', stuck_article.id;
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      error_count := error_count + 1;
      error_detail := SQLERRM;
      RAISE NOTICE 'Exception processing article %: %', stuck_article.id, error_detail;
    END;
  END LOOP;
  
  result_data := jsonb_build_object(
    'processed_count', processed_count,
    'error_count', error_count,
    'total_attempted', processed_count + error_count,
    'timestamp', NOW(),
    'status', CASE WHEN processed_count > 0 THEN 'success' ELSE 'failed' END
  );
  
  RETURN result_data;
END;
$$;

-- Run the emergency fix
SELECT emergency_fix_stuck_articles();