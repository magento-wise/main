-- Check the status of all article previews
SELECT 
  status, 
  COUNT(*) as count 
FROM article_previews 
GROUP BY status 
ORDER BY count DESC;

-- Check approved previews without generation_article_id
SELECT 
  id,
  video_title,
  status,
  generation_article_id,
  approved_at,
  created_at
FROM article_previews 
WHERE status = 'approved' 
  AND generation_article_id IS NULL
ORDER BY created_at DESC;

-- Check if there are any articles linked to these approved previews
SELECT 
  ap.id as preview_id,
  ap.video_title,
  ap.status as preview_status,
  ap.generation_article_id,
  a.id as article_id,
  a.workflow_stage,
  a.status as article_status
FROM article_previews ap
LEFT JOIN articles a ON ap.id = a.preview_id
WHERE ap.status = 'approved'
ORDER BY ap.created_at DESC; 