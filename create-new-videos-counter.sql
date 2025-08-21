-- Counter function for new videos (adapted for youtube_org_videos table)
CREATE OR REPLACE FUNCTION public.count_new_videos_for_user(p_user uuid default auth.uid())
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::int
  FROM public.youtube_org_videos v
  WHERE v.created_by_user_id = COALESCE(p_user, auth.uid())
    AND v.status = 'pending';
$$;

GRANT EXECUTE ON FUNCTION public.count_new_videos_for_user(uuid) TO authenticated;

-- Test the function (optional - remove in production)
-- SELECT public.count_new_videos_for_user('65517b9b-945c-4a94-8f99-e6bc2f57f511');
