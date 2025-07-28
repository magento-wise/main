-- Create RPC function to get channel article statistics
CREATE OR REPLACE FUNCTION get_channel_article_stats(channel_id_param TEXT)
RETURNS TABLE (
  total BIGINT,
  published BIGINT,
  awaiting BIGINT,
  drafts BIGINT,
  last_created TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE status = 'published') AS published,
    COUNT(*) FILTER (WHERE status IN ('awaiting_approval', 'awaiting_final_approval')) AS awaiting,
    COUNT(*) FILTER (WHERE status = 'draft') AS drafts,
    MAX(created_at) AS last_created
  FROM articles 
  WHERE channel_id = channel_id_param;
END;
$$;