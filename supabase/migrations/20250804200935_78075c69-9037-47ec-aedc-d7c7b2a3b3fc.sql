-- Create a function to manually trigger article generation and debug issues
CREATE OR REPLACE FUNCTION debug_trigger_article_generation(
  p_article_id uuid,
  p_user_id uuid DEFAULT '65517b9b-945c-4a94-8f99-e6bc2f57f511',
  p_customer_id uuid DEFAULT '543ee13b-2aee-46c0-bfde-c3ec127f6af0'
)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  article_data record;
  preview_data record;
  api_key_data record;
  prompt_data record;
  result jsonb;
BEGIN
  -- Get article data
  SELECT * INTO article_data FROM articles WHERE id = p_article_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Article not found', 'article_id', p_article_id);
  END IF;
  
  -- Get preview data  
  SELECT * INTO preview_data FROM article_previews WHERE id = article_data.preview_id;
  
  -- Get API key data
  SELECT * INTO api_key_data FROM anthropic_api_keys 
  WHERE user_id = p_user_id AND is_active = true LIMIT 1;
  
  -- Get prompt data
  SELECT * INTO prompt_data FROM platform_default_prompts 
  WHERE prompt_type = 'claude_enhancement' AND is_active = true LIMIT 1;
  
  -- Try to call the edge function
  PERFORM net.http_post(
    'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
    jsonb_build_object(
      'user_id', p_user_id,
      'customer_id', p_customer_id, 
      'article_id', p_article_id,
      'trigger', 'manual_debug_2'
    )::text,
    jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY'
    )
  );
  
  -- Return debug info
  RETURN jsonb_build_object(
    'article_id', p_article_id,
    'article_status', article_data.status,
    'article_stage', article_data.workflow_stage,
    'has_preview_data', preview_data.id IS NOT NULL,
    'has_api_key', api_key_data.id IS NOT NULL,
    'has_prompt', prompt_data.id IS NOT NULL,
    'preview_summary_length', COALESCE(LENGTH(preview_data.summary), 0),
    'trigger_sent', true,
    'timestamp', NOW()
  );
END;
$$;

-- Test with one stuck article
SELECT debug_trigger_article_generation('7bc3fbb1-63ae-4ced-ba48-b693b86c3bd7');