-- Add new quota-awareness fields to platform_api_keys table
-- These fields enhance the existing functionality without breaking anything

ALTER TABLE public.platform_api_keys 
ADD COLUMN IF NOT EXISTS quota_exceeded boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS last_error text,
ADD COLUMN IF NOT EXISTS last_checked_at timestamp with time zone;