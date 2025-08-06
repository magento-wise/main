-- Create missing get_processing_events_by_user_id function
CREATE OR REPLACE FUNCTION public.get_processing_events_by_user_id(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  article_id UUID,
  user_id UUID,
  customer_id UUID,
  event_type TEXT,
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pe.id,
    pe.article_id,
    pe.user_id,
    pe.customer_id,
    pe.event_type,
    pe.status,
    pe.created_at,
    pe.updated_at
  FROM processing_events pe
  WHERE pe.user_id = p_user_id
  ORDER BY pe.created_at DESC;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_processing_events_by_user_id(UUID) TO authenticated;

-- Verify the function exists
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_name = 'get_processing_events_by_user_id'
AND routine_schema = 'public'; 