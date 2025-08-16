-- Manual test to trigger article generation
-- This will help us see if the AI generation is working

-- 1. First, let's see what previews we have
SELECT 
  id,
  suggested_title,
  status,
  customer_id,
  video_id
FROM article_previews 
WHERE status = 'pending'
LIMIT 1;

-- 2. Manually create an article and trigger generation
-- Replace 'YOUR_PREVIEW_ID' with an actual preview ID from step 1
DO $$
DECLARE
  v_preview_id UUID;
  v_article_id UUID;
  v_preview RECORD;
BEGIN
  -- Get a pending preview
  SELECT * INTO v_preview
  FROM article_previews 
  WHERE status = 'pending'
  LIMIT 1;
  
  IF FOUND THEN
    v_preview_id := v_preview.id;
    
    RAISE NOTICE 'Testing with preview: % - %', v_preview_id, v_preview.suggested_title;
    
    -- Create article manually
    INSERT INTO articles (
      customer_id,
      title,
      video_id,
      content,
      status,
      workflow_stage,
      created_at
    ) VALUES (
      v_preview.customer_id,
      v_preview.suggested_title,
      v_preview.video_id,
      v_preview.summary,
      'pending',
      'awaiting_final_approval',
      NOW()
    ) RETURNING id INTO v_article_id;
    
    -- Update preview
    UPDATE article_previews
    SET status = 'approved',
        approved_at = NOW(),
        generation_article_id = v_article_id
    WHERE id = v_preview_id;
    
    RAISE NOTICE 'Article created with ID: %', v_article_id;
    
    -- Trigger AI generation manually
    PERFORM net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('request.header.apikey', true)
      ),
      body := jsonb_build_object(
        'article_id', v_article_id,
        'preview_id', v_preview_id,
        'user_id', v_preview.customer_id
      )
    );
    
    RAISE NOTICE 'AI generation triggered for article: %', v_article_id;
    
  ELSE
    RAISE NOTICE 'No pending previews found';
  END IF;
END $$;

-- 3. Check if the article was created
SELECT 
  id,
  title,
  workflow_stage,
  status,
  content,
  created_at
FROM articles 
WHERE created_at > NOW() - INTERVAL '5 minutes'
ORDER BY created_at DESC;
