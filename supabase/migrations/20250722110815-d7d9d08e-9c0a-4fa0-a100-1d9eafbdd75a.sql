-- CRITICAL SECURITY FIX: Secure the rotation_api_keys view
-- This view currently exposes ALL API keys without proper access control!

-- Drop the existing insecure view
DROP VIEW IF EXISTS public.rotation_api_keys;

-- Create a SECURE version that only allows owner access
CREATE OR REPLACE VIEW public.rotation_api_keys
WITH (security_invoker=true) AS
SELECT 
  uak.id,
  'user'::text AS source_type,
  uak.user_id,
  uak.api_provider AS provider,
  uak.api_name,
  uak.api_key,
  uak.is_active,
  COALESCE(uak.status, 'active'::text) AS status,
  COALESCE(uak.daily_usage, 0) AS daily_usage,
  COALESCE(uak.monthly_usage, 0) AS monthly_usage,
  COALESCE(uak.daily_limit, 10000) AS daily_limit,
  COALESCE(uak.monthly_limit, 1000000) AS monthly_limit,
  COALESCE(uak.error_count, 0) AS error_count,
  uak.last_error,
  uak.last_used_at,
  uak.quota_reset_at,
  uak.response_time_ms,
  COALESCE(uak.metadata, '{}'::jsonb) AS metadata,
  uak.created_at,
  uak.updated_at
FROM user_api_keys uak
WHERE uak.is_active = true
  AND EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )

UNION ALL

SELECT 
  eak.id,
  'external'::text AS source_type,
  NULL::uuid AS user_id,
  eak.provider::text AS provider,
  NULL::text AS api_name,
  eak.api_key,
  CASE WHEN eak.status = 'active'::api_key_status THEN true ELSE false END AS is_active,
  eak.status::text AS status,
  eak.daily_usage,
  eak.monthly_usage,
  COALESCE(eak.daily_limit, 10000) AS daily_limit,
  COALESCE(eak.monthly_limit, 1000000) AS monthly_limit,
  eak.error_count,
  NULL::text AS last_error,
  eak.last_used_at,
  eak.quota_reset_at,
  NULL::integer AS response_time_ms,
  COALESCE(eak.metadata, '{}'::jsonb) AS metadata,
  eak.created_at,
  eak.updated_at
FROM external_api_keys eak
WHERE eak.status = 'active'::api_key_status
  AND EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )

UNION ALL

SELECT 
  yak.id,
  'youtube'::text AS source_type,
  NULL::uuid AS user_id,
  'youtube'::text AS provider,
  NULL::text AS api_name,
  yak.api_key,
  yak.is_active,
  CASE WHEN yak.is_active THEN 'active'::text ELSE 'inactive'::text END AS status,
  yak.daily_quota_used AS daily_usage,
  0 AS monthly_usage,
  yak.daily_quota_limit AS daily_limit,
  1000000 AS monthly_limit,
  yak.error_count,
  NULL::text AS last_error,
  yak.last_used_at,
  NULL::timestamp with time zone AS quota_reset_at,
  NULL::integer AS response_time_ms,
  '{}'::jsonb AS metadata,
  yak.created_at,
  yak.updated_at
FROM youtube_api_keys yak
WHERE yak.is_active = true
  AND EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  );

-- Enable RLS on the view
ALTER VIEW public.rotation_api_keys SET (security_invoker=true);

-- Create RLS policy for the view to ensure only owner can access
CREATE POLICY "Only owner can access API key rotation view" ON public.rotation_api_keys
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);