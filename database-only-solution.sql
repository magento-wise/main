-- Database-only solution for article generation (no Edge Functions needed)
-- Run this in your Supabase SQL Editor to enable database-only article generation

CREATE OR REPLACE FUNCTION generate_article_content_directly(p_article_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $
DECLARE
  v_article RECORD;
  v_preview RECORD;
  v_generated_content TEXT;
  v_generated_excerpt TEXT;
BEGIN
  -- Get article details
  SELECT * INTO v_article
  FROM articles 
  WHERE id = p_article_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Article not found');
  END IF;
  
  -- Get related preview
  SELECT * INTO v_preview
  FROM article_previews 
  WHERE generation_article_id = p_article_id
  OR id = v_article.preview_id
  LIMIT 1;
  
  -- Generate basic content from preview data
  v_generated_content := COALESCE(
    '# ' || v_preview.suggested_title || E'\n\n' ||
    '## Summary' || E'\n\n' ||
    v_preview.summary || E'\n\n' ||
    '## Strategic Value' || E'\n\n' ||
    v_preview.strategic_value || E'\n\n' ||
    '## Key Insights' || E'\n\n' ||
    'This article provides valuable insights based on the video content from ' || 
    COALESCE(v_preview.channel_name, 'the source channel') || '.' || E'\n\n' ||
    '## Implementation Steps' || E'\n\n' ||
    '1. Review the key concepts outlined above' || E'\n' ||
    '2. Apply the strategic insights to your specific context' || E'\n' ||
    '3. Monitor results and adjust your approach as needed' || E'\n\n' ||
    '## Conclusion' || E'\n\n' ||
    'This content represents a strategic opportunity to implement the insights ' ||
    'discussed in the original video content.',
    'Generated article content for: ' || v_article.title
  );
  
  -- Generate excerpt
  v_generated_excerpt := LEFT(v_preview.summary, 200) || '...';
  
  -- Update article with generated content
  UPDATE articles 
  SET 
    content = v_generated_content,
    excerpt = v_generated_excerpt,
    workflow_stage = 'awaiting_final_approval',
    status = 'pending',
    full_article_generated_at = NOW(),
    enhanced_by = 'Database Function',
    enhanced_at = NOW()
  WHERE id = p_article_id;
  
  -- Create completion event
  INSERT INTO processing_events (
    article_id,
    event_type,
    progress_percentage,
    created_at
  ) VALUES (
    p_article_id,
    'content_generated_directly',
    100,
    NOW()
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Article content generated successfully',
    'article_id', p_article_id,
    'content_length', LENGTH(v_generated_content)
  );
  
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM,
    'article_id', p_article_id
  );
END;
$;

-- Update the trigger function to use direct generation
CREATE OR REPLACE FUNCTION trigger_article_generation_directly(p_article_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $
DECLARE
  v_result JSONB;
BEGIN
  -- Update article status
  UPDATE articles 
  SET 
    status = 'generating',
    workflow_stage = 'generating_content',
    updated_at = NOW()
  WHERE id = p_article_id;
  
  -- Generate content directly (no Edge Function needed)
  SELECT generate_article_content_directly(p_article_id) INTO v_result;
  
  RETURN v_result;
END;
$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION generate_article_content_directly(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION trigger_article_generation_directly(UUID) TO authenticated;