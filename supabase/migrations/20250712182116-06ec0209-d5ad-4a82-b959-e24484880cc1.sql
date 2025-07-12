-- Add some test articles in awaiting_review stage with content
UPDATE articles 
SET workflow_stage = 'awaiting_review', 
    status = 'awaiting_review',
    content = 'This is a sample full article content that has been generated and is now awaiting review. The article discusses various beauty tips and techniques, including makeup application methods, skincare routines, and product recommendations. This content would normally be much longer with detailed information, tips, and insights for readers interested in beauty and cosmetics.',
    full_article_generated_at = now()
WHERE id IN (
  SELECT id FROM articles 
  WHERE workflow_stage IN ('queued_for_generation', 'generating_full_article')
  LIMIT 3
);