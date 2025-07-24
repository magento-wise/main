-- SECURITY FIXES - Phase 2: Fix remaining database functions with mutable search paths

-- 8. Fix generate_ticket_number function
CREATE OR REPLACE FUNCTION public.generate_ticket_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN 'SN-' || EXTRACT(YEAR FROM NOW()) || '-' || LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
END;
$function$;

-- 9. Fix set_ticket_number function  
CREATE OR REPLACE FUNCTION public.set_ticket_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NEW.ticket_number IS NULL THEN
    NEW.ticket_number := public.generate_ticket_number();
    -- Ensure uniqueness
    WHILE EXISTS (SELECT 1 FROM public.support_tickets WHERE ticket_number = NEW.ticket_number) LOOP
      NEW.ticket_number := public.generate_ticket_number();
    END LOOP;
  END IF;
  RETURN NEW;
END;
$function$;

-- 10. Fix update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

-- 11. Fix get_article_featured_image function
CREATE OR REPLACE FUNCTION public.get_article_featured_image(article_uuid uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  banner_url_result TEXT;
BEGIN
  SELECT ab.banner_url INTO banner_url_result
  FROM public.article_banners ab
  WHERE ab.id = (
    SELECT a.banner_id 
    FROM public.articles a 
    WHERE a.id = article_uuid
  )
  AND ab.generation_status = 'completed';
  
  RETURN banner_url_result;
END;
$function$;

-- 12. Fix set_featured_banner function
CREATE OR REPLACE FUNCTION public.set_featured_banner(article_uuid uuid, banner_uuid uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  banner_exists BOOLEAN;
BEGIN
  -- Check if banner exists and belongs to the article
  SELECT EXISTS (
    SELECT 1 FROM public.article_banners 
    WHERE id = banner_uuid 
    AND article_id = article_uuid
    AND generation_status = 'completed'
  ) INTO banner_exists;
  
  IF NOT banner_exists THEN
    RETURN FALSE;
  END IF;
  
  -- Unmark all other banners for this article
  UPDATE public.article_banners 
  SET is_featured = FALSE 
  WHERE article_id = article_uuid;
  
  -- Mark the selected banner as featured
  UPDATE public.article_banners 
  SET is_featured = TRUE 
  WHERE id = banner_uuid;
  
  -- Update the article reference and featured_image_url
  UPDATE public.articles 
  SET 
    banner_id = banner_uuid,
    featured_image_url = (
      SELECT banner_url 
      FROM public.article_banners 
      WHERE id = banner_uuid
    )
  WHERE id = article_uuid;
  
  RETURN TRUE;
END;
$function$;

-- 13. Fix get_video_info_for_banner function
CREATE OR REPLACE FUNCTION public.get_video_info_for_banner(p_banner_id uuid)
RETURNS TABLE(video_id text, video_title text, video_url text, article_title text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    v.video_id,
    v.title as video_title,
    v.url as video_url,
    a.title as article_title
  FROM public.article_banners ab
  LEFT JOIN public.articles a ON ab.article_id = a.id
  LEFT JOIN public.article_previews ap ON ab.preview_id = ap.id
  LEFT JOIN public.videos v ON ap.video_uuid = v.id
  WHERE ab.id = p_banner_id;
END;
$function$;

-- 14. Fix validate_article_preview_consistency function
CREATE OR REPLACE FUNCTION public.validate_article_preview_consistency()
RETURNS TABLE(preview_id uuid, article_id uuid, video_id_match boolean, channel_match boolean, status_issue text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    ap.id as preview_id,
    ap.generation_article_id as article_id,
    (ap.video_id = a.video_id) as video_id_match,
    (ap.channel_name = a.channel_name) as channel_match,
    CASE 
      WHEN ap.status = 'approved' AND a.workflow_stage NOT IN ('queued_for_generation', 'awaiting_final_approval', 'awaiting_banner_approval', 'generating_banner', 'publishing', 'published')
      THEN 'Approved preview but article not in correct workflow stage'
      WHEN ap.status = 'pending' AND ap.generation_article_id IS NOT NULL
      THEN 'Pending preview should not have article link'
      ELSE 'OK'
    END as status_issue
  FROM public.article_previews ap
  LEFT JOIN public.articles a ON ap.generation_article_id = a.id
  WHERE ap.generation_article_id IS NOT NULL;
END;
$function$;

-- Log the continuation of security fixes
INSERT INTO public.audit_log (
  action,
  table_name,
  user_id,
  new_values
) VALUES (
  'security_fixes_phase_2',
  'system_security',
  auth.uid(),
  jsonb_build_object(
    'fixes_applied', jsonb_build_array(
      'hardened_additional_functions',
      'added_search_path_restrictions_batch_2'
    ),
    'timestamp', NOW(),
    'phase', 'function_hardening'
  )
);